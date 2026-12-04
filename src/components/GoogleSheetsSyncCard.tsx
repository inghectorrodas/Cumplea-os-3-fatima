import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { FileSpreadsheet, Link2, LogOut, RefreshCw } from 'lucide-react';
import {
  DEFAULT_GOOGLE_SHEET_URL,
  extractSpreadsheetGid,
  extractSpreadsheetId,
  mergeGuestsWithIncoming,
  normalizeText,
  parseGuestsFromCsv,
  parseGuestsFromRows,
} from '../data/initialGuests';
import {
  fetchPublicSheetCsv,
  fetchSheetRows,
  fetchSpreadsheetMetadata,
  getCachedAccessToken,
  initGoogleSheetsAuth,
  signInWithGoogleSheets,
  signOutGoogleSheets,
} from '../services/googleSheets';
import { Guest } from '../types/guest';

interface GoogleSheetsSyncCardProps {
  currentGuests: Guest[];
  onSyncedGuests: (nextGuests: Guest[], summary: string) => void;
}

const ALL_TABS_VALUE = '__ALL_TABS__';

export function GoogleSheetsSyncCard({
  currentGuests,
  onSyncedGuests,
}: GoogleSheetsSyncCardProps) {
  const [sheetInput, setSheetInput] = useState(DEFAULT_GOOGLE_SHEET_URL);
  const [accessToken, setAccessToken] = useState<string | null>(() => getCachedAccessToken());
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getCachedAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [spreadsheetTitle, setSpreadsheetTitle] = useState('');
  const [sheetTabs, setSheetTabs] = useState<string[]>([]);
  const [selectedTab, setSelectedTab] = useState('');
  const [syncMode, setSyncMode] = useState<'replace' | 'merge'>('merge');
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPublicSyncing, setIsPublicSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = initGoogleSheetsAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setAccessToken(null);
        setNeedsAuth(true);
      },
    );
    return () => unsubscribe();
  }, []);

  const loadMetadata = async (tokenToUse: string, rawSheetInput: string) => {
    const spreadsheetId = extractSpreadsheetId(rawSheetInput);
    if (!spreadsheetId) {
      setErrorMsg('Ingresa el enlace o ID de tu hoja de Google Sheets.');
      return;
    }

    setIsLoadingMeta(true);
    setErrorMsg('');
    try {
      const meta = await fetchSpreadsheetMetadata(spreadsheetId, tokenToUse);
      setSpreadsheetTitle(meta.title);
      setSheetTabs(meta.sheetNames);

      // Prefer a tab containing "2026" if available, otherwise all tabs if multiple, or first tab
      const tab2026 = meta.sheetNames.find((t) => normalizeText(t).includes('2026'));
      if (tab2026) {
        setSelectedTab(tab2026);
      } else if (meta.sheetNames.length > 1) {
        setSelectedTab(ALL_TABS_VALUE);
      } else {
        setSelectedTab(meta.sheetNames[0] || '');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo leer la estructura de la hoja de Google Sheets.',
      );
    } finally {
      setIsLoadingMeta(false);
    }
  };

  useEffect(() => {
    if (accessToken && sheetTabs.length === 0) {
      void loadMetadata(accessToken, sheetInput);
    }
  }, [accessToken]);

  const applyImportedGuests = (parsed: Guest[], sourceLabel: string) => {
    let finalGuests: Guest[];
    let summary: string;

    if (syncMode === 'merge') {
      const merged = mergeGuestsWithIncoming(currentGuests, parsed);
      finalGuests = merged.guests;
      const totalWithPhones = finalGuests.filter((g) => g.phone.trim().length > 0).length;
      summary = `Sincronizado desde ${sourceLabel}: ${totalWithPhones} invitados con teléfono en lista (${merged.matchedPhones} teléfonos actualizados, ${merged.addedGuests} nuevos agregados).`;
    } else {
      const localByName = new Map<string, Guest>();
      for (const existing of currentGuests) {
        localByName.set(normalizeText(existing.name), existing);
      }

      finalGuests = parsed.map((sheetGuest) => {
        const localMatch = localByName.get(normalizeText(sheetGuest.name));
        if (localMatch && localMatch.confirmedAt) {
          return {
            ...sheetGuest,
            phone: sheetGuest.phone || localMatch.phone,
            adults: localMatch.adults,
            boys: localMatch.boys,
            girls: localMatch.girls,
            unspecifiedKids: localMatch.unspecifiedKids,
            status: localMatch.status,
            notes: localMatch.notes || sheetGuest.notes,
            confirmedAt: localMatch.confirmedAt,
          };
        }
        if (localMatch && !sheetGuest.phone && localMatch.phone) {
          return { ...sheetGuest, phone: localMatch.phone };
        }
        return sheetGuest;
      });

      const withPhonesCount = finalGuests.filter((g) => g.phone.trim().length > 0).length;
      summary = `Sincronizado desde ${sourceLabel}: ${finalGuests.length} invitados y ${withPhonesCount} teléfonos cargados.`;
    }

    onSyncedGuests(finalGuests, summary);
  };

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const result = await signInWithGoogleSheets();
      if (!result) return;
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await loadMetadata(result.accessToken, sheetInput);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('closed-by-user') || msg.includes('popup')) {
        setErrorMsg(
          'No se completó la ventana de Google. Si estás dentro de la app, abre el enlace en Chrome/Safari o comparte tu hoja como "Cualquier persona con el enlace (Lector)" y usa "Leer enlace público".',
        );
      } else {
        setErrorMsg(msg || 'No se pudo iniciar sesión con Google para leer la hoja.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleSheets();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setSheetTabs([]);
    setSelectedTab('');
    setSpreadsheetTitle('');
  };

  const handleSyncTab = async () => {
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }
    const spreadsheetId = extractSpreadsheetId(sheetInput);
    if (!spreadsheetId || !selectedTab) {
      setErrorMsg('Selecciona una pestaña de la hoja de cálculo para sincronizar.');
      return;
    }

    setIsSyncing(true);
    setErrorMsg('');
    try {
      const tabsToRead = selectedTab === ALL_TABS_VALUE ? sheetTabs : [selectedTab];
      const allParsed: Guest[] = [];

      for (const tabName of tabsToRead) {
        const rows = await fetchSheetRows(spreadsheetId, tabName, accessToken);
        const parsedTab = parseGuestsFromRows(rows, tabName);
        allParsed.push(...parsedTab);
      }

      if (allParsed.length === 0) {
        setErrorMsg(
          `No se encontraron filas de invitados válidas en "${
            selectedTab === ALL_TABS_VALUE ? 'las pestañas' : selectedTab
          }".`,
        );
        return;
      }

      const label = `"${spreadsheetTitle || 'Google Sheets'}" (${
        selectedTab === ALL_TABS_VALUE ? `${tabsToRead.length} pestañas` : selectedTab
      })`;
      applyImportedGuests(allParsed, label);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al importar las filas desde Google Sheets.',
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePublicLinkSync = async () => {
    const spreadsheetId = extractSpreadsheetId(sheetInput);
    const gid = extractSpreadsheetGid(sheetInput);
    if (!spreadsheetId) {
      setErrorMsg('Ingresa el enlace o ID de tu hoja de Google Sheets.');
      return;
    }

    setIsPublicSyncing(true);
    setErrorMsg('');
    try {
      const res = await fetchPublicSheetCsv(spreadsheetId, gid);
      if (!res.ok || !res.csv) {
        setErrorMsg(
          res.message ||
            'La hoja es privada. Inicia sesión con Google o habilita "Cualquier persona con el enlace (Lector)".',
        );
        return;
      }
      const parsed = parseGuestsFromCsv(res.csv);
      if (parsed.length === 0) {
        setErrorMsg('Se abrió la hoja pública, pero no se detectaron filas de invitados válidas.');
        return;
      }
      applyImportedGuests(parsed, 'Google Sheets (enlace público)');
    } catch {
      setErrorMsg('No se pudo leer el enlace público de Google Sheets.');
    } finally {
      setIsPublicSyncing(false);
    }
  };

  const phoneCountNow = currentGuests.filter((g) => g.phone.trim().length > 0).length;

  return (
    <div className="mt-6 rounded-2xl border border-[#DFD2EC] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F6EE] text-[#156942]">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#2B1B38]">
              Conectar Google Sheets 2026 (con teléfonos)
            </h3>
            <p className="mt-0.5 text-xs text-[#524063]">
              Actualmente hay <strong className="text-[#2B1B38]">{phoneCountNow} de {currentGuests.length}</strong> invitados con número de teléfono guardado para búsqueda.
            </p>
          </div>
        </div>

        {user && !needsAuth && (
          <div className="flex items-center gap-3 text-xs text-[#524063]">
            <span>{user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 font-semibold text-[#9F3A56] hover:underline cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Desconectar
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="google-sheet-url" className="block text-xs font-semibold text-[#4B3261]">
            Enlace de Google Sheets
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <input
              id="google-sheet-url"
              type="url"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="min-h-[40px] flex-1 rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-xs text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
            />
            {accessToken && (
              <button
                type="button"
                onClick={() => void loadMetadata(accessToken, sheetInput)}
                disabled={isLoadingMeta}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD2EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B3261] hover:bg-[#FAF7FC] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingMeta ? 'animate-spin' : ''}`} aria-hidden="true" />
                Buscar pestañas
              </button>
            )}
          </div>
        </div>

        {needsAuth ? (
          <div className="flex flex-col gap-3 rounded-xl border border-[#EFE7F6] bg-[#FAF7FC] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-[#524063]">
              Inicia sesión con tu cuenta de Google para leer tu hoja privada, o si ya la compartiste con enlace público usa el botón secundario.
            </span>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Official Google Sign-In button pattern */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoggingIn}
                className="inline-flex min-h-[40px] items-center gap-2.5 rounded-lg border border-[#747775] bg-white px-4 py-2 text-sm font-medium text-[#1F1F1F] shadow-xs transition-colors hover:bg-[#F8F9FA] disabled:opacity-60 cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isLoggingIn ? 'Conectando...' : 'Sign in with Google'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handlePublicLinkSync()}
                disabled={isPublicSyncing}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#BCE5D0] bg-[#EDFBF3] px-3.5 py-2 text-xs font-semibold text-[#145335] hover:bg-[#DDF7E8] disabled:opacity-60 cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isPublicSyncing ? 'Leyendo...' : 'Leer enlace público'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[#DCEEE3] bg-[#F5FBF7] p-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="sheet-tab-select" className="block text-[11px] font-semibold text-[#145335]">
                  Pestaña ({spreadsheetTitle || 'Hoja'})
                </label>
                <select
                  id="sheet-tab-select"
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  disabled={sheetTabs.length === 0 || isLoadingMeta}
                  className="mt-1 min-h-[38px] rounded-xl border border-[#BCE5D0] bg-white px-3 text-xs font-semibold text-[#2B1B38]"
                >
                  {sheetTabs.length === 0 ? (
                    <option value="">Cargando pestañas...</option>
                  ) : (
                    <>
                      {sheetTabs.length > 1 && (
                        <option value={ALL_TABS_VALUE}>
                          Todas las pestañas ({sheetTabs.length})
                        </option>
                      )}
                      {sheetTabs.map((tab) => (
                        <option key={tab} value={tab}>
                          {tab}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="sheet-sync-mode" className="block text-[11px] font-semibold text-[#145335]">
                  Modo de importación
                </label>
                <select
                  id="sheet-sync-mode"
                  value={syncMode}
                  onChange={(e) => setSyncMode(e.target.value as 'merge' | 'replace')}
                  className="mt-1 min-h-[38px] rounded-xl border border-[#BCE5D0] bg-white px-3 text-xs font-semibold text-[#2B1B38]"
                >
                  <option value="merge">Combinar teléfonos con lista actual</option>
                  <option value="replace">Reemplazar lista completa</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSyncTab()}
              disabled={isSyncing || !selectedTab}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#177348] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              {isSyncing ? 'Sincronizando...' : 'Importar teléfonos e invitados'}
            </button>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-[#B42348]">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
