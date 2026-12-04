import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACTIVE_GOOGLE_SHEET_URL,
  extractSheetGid,
  extractSpreadsheetId,
  mergeGuestsWithImported,
  parseCsvToGuests,
} from '../data/initialGuests';
import { Guest } from '../types/guest';

interface GoogleSheetsSyncCardProps {
  guests: Guest[];
  onApplyGuests: (nextGuests: Guest[], summary: string) => void;
}

export function GoogleSheetsSyncCard({
  guests,
  onApplyGuests,
}: GoogleSheetsSyncCardProps) {
  const [sheetUrl, setSheetUrl] = useState(ACTIVE_GOOGLE_SHEET_URL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSyncFromUrl = async (mode: 'merge' | 'replace') => {
    setError('');
    setStatusMsg('');
    const spreadsheetId = extractSpreadsheetId(sheetUrl);
    const gid = extractSheetGid(sheetUrl);

    if (!spreadsheetId) {
      setError('Por favor ingresa un enlace válido de Google Sheets.');
      return;
    }

    setLoading(true);
    try {
      let csvText = '';
      try {
        const res = await fetch(
          `/api/sheets/public-csv?spreadsheetId=${encodeURIComponent(spreadsheetId)}&gid=${encodeURIComponent(gid)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.csv) csvText = data.csv;
        }
      } catch {
        // Fallback to direct Google Sheets export URL on static hosting
      }

      if (!csvText) {
        const directUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv${gid ? `&gid=${gid}` : ''}`;
        const directRes = await fetch(directUrl);
        if (!directRes.ok) {
          throw new Error(
            'No se pudo descargar la hoja. Asegúrate de que tenga permiso de lectura para cualquier persona con el enlace.'
          );
        }
        csvText = await directRes.text();
      }

      const imported = parseCsvToGuests(csvText);
      if (imported.length === 0) {
        throw new Error(
          'No se encontraron filas de invitados válidas en la hoja.'
        );
      }

      if (mode === 'replace') {
        onApplyGuests(
          imported,
          `Se cargaron ${imported.length} invitados directamente desde Google Sheets.`
        );
        setStatusMsg(
          `Lista reemplazada con ${imported.length} invitados de Google Sheets.`
        );
      } else {
        const merged = mergeGuestsWithImported(guests, imported);
        onApplyGuests(
          merged.guests,
          `Sincronización completada: ${merged.matchedPhones} teléfonos actualizados y ${merged.addedGuests} invitados nuevos agregados.`
        );
        setStatusMsg(
          `Sincronizados ${imported.length} registros (${merged.matchedPhones} teléfonos actualizados, ${merged.addedGuests} nuevos).`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error al sincronizar con Google Sheets.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-[#DFD2EC] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDFBF3] text-[#156942]">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#2B1B38]">
              Sincronización con Google Sheets (Lista 2026)
            </h3>
            <p className="mt-0.5 text-xs text-[#524063]">
              Sincroniza nombres, cupos y números de teléfono directamente desde
              tu hoja de cálculo de Google Sheets.
            </p>
          </div>
        </div>
        <a
          href={ACTIVE_GOOGLE_SHEET_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Abrir hoja en Google Sheets
        </a>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="url"
          value={sheetUrl}
          onChange={(e) => setSheetUrl(e.target.value)}
          placeholder="Enlace de Google Sheets..."
          className="min-h-[40px] flex-1 rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3.5 py-2 text-xs text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSyncFromUrl('merge')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#177348] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Combinar con lista actual
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSyncFromUrl('replace')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DFD2EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9] disabled:opacity-60 cursor-pointer"
          >
            Reemplazar todo
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-[#B42348]">
          {error}
        </p>
      )}
      {statusMsg && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#156942]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {statusMsg}
        </p>
      )}
    </div>
  );
}
