import {
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';
import { GuestManager } from './components/GuestManager';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import { InvitationHero } from './components/InvitationHero';
import { RsvpSection } from './components/RsvpSection';
import { PARTY_DECORATIONS } from './data/decorations';
import {
  buildGoogleCalendarEventUrl,
  buildInviteShareWhatsAppUrl,
  EVENT_INFO,
  getPublicInviteUrl,
  HOST_WHATSAPP_DISPLAY,
  HOST_WHATSAPP_E164,
  INITIAL_GUESTS,
  normalizePhone,
  normalizeSearchText,
  phoneMatchesQuery,
  shareInvitationCardWithPoster,
} from './data/initialGuests';
import {
  checkAndRefreshPageCacheOnce,
  checkAndSyncGuestsFromFirestore,
  clearLocalSyncRevision,
  FirestoreGuestDoc,
  sanitizeGuestId,
  subscribeToMetaRevisionChanges,
  upsertGuestInFirestore,
} from './lib/firebase';
import { Guest } from './types/guest';

const STORAGE_KEY = 'fatima_belen_3anos_guests_v3';
const ADMIN_SESSION_KEY = 'fatima_belen_admin_unlocked';
const ADMIN_PIN = '4760';

function mergeWithInitialConfirmations(stored: Guest[]): Guest[] {
  const initialConfirmedMap = new Map<string, Guest>();
  for (const ig of INITIAL_GUESTS) {
    if (ig.status === 'confirmed' || ig.status === 'declined') {
      initialConfirmedMap.set(ig.id, ig);
    }
  }

  return stored.map((g) => {
    const initConf = initialConfirmedMap.get(g.id);
    if (initConf && g.status === 'pending') {
      return {
        ...g,
        status: initConf.status,
        notes: initConf.notes || g.notes,
      };
    }
    return g;
  });
}

function loadGuestsFromStorage(): Guest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      clearLocalSyncRevision();
      return INITIAL_GUESTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return mergeWithInitialConfirmations(parsed);
    }
  } catch {
    // Fallback to initial guests
  }
  clearLocalSyncRevision();
  return INITIAL_GUESTS;
}

function isSessionAdminUnlocked(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function mergeCloudDocsIntoGuests(
  currentGuests: Guest[],
  cloudDocs: FirestoreGuestDoc[]
): Guest[] {
  if (cloudDocs.length === 0) return currentGuests;

  const deletedIds = new Set<string>();
  const cloudById = new Map<string, FirestoreGuestDoc>();

  for (const doc of cloudDocs) {
    const safeId = sanitizeGuestId(doc.id);
    if (doc.deleted) {
      deletedIds.add(safeId);
      deletedIds.add(doc.id);
    } else {
      cloudById.set(safeId, doc);
      cloudById.set(doc.id, doc);
    }
  }

  const matchedCloudIds = new Set<string>();

  const updatedList = currentGuests
    .filter(
      (g) => !deletedIds.has(g.id) && !deletedIds.has(sanitizeGuestId(g.id))
    )
    .map((g) => {
      const safeId = sanitizeGuestId(g.id);
      let cloudMatch = cloudById.get(g.id) || cloudById.get(safeId);

      // Fallback match by same phone + name if ID differed
      if (!cloudMatch) {
        const gDigits = normalizePhone(g.phone || '');
        const gNormName = normalizeSearchText(g.name);
        for (const doc of cloudDocs) {
          if (doc.deleted) continue;
          const docSafeId = sanitizeGuestId(doc.id);
          if (matchedCloudIds.has(docSafeId)) continue;
          const docDigits = normalizePhone(doc.phone || '');
          const samePhone =
            gDigits.length >= 7 &&
            docDigits.length >= 7 &&
            phoneMatchesQuery(g.phone, docDigits);
          const sameName =
            gNormName.length >= 2 &&
            normalizeSearchText(doc.name) === gNormName;

          if (
            (samePhone && sameName) ||
            (sameName &&
              (doc.status === 'confirmed' || doc.status === 'declined'))
          ) {
            cloudMatch = doc;
            break;
          }
        }
      }

      if (cloudMatch) {
        matchedCloudIds.add(sanitizeGuestId(cloudMatch.id));
        matchedCloudIds.add(cloudMatch.id);
        return {
          ...g,
          group: cloudMatch.group || g.group,
          orderNumber: cloudMatch.orderNumber ?? g.orderNumber,
          name: cloudMatch.name || g.name,
          phone: cloudMatch.phone ?? g.phone,
          adults: cloudMatch.adults,
          boys: cloudMatch.boys,
          girls: cloudMatch.girls,
          unspecifiedKids: cloudMatch.unspecifiedKids,
          status: cloudMatch.status,
          notes: cloudMatch.notes ?? g.notes,
          confirmedAt: cloudMatch.confirmedAt ?? g.confirmedAt,
        };
      }

      return g;
    });

  // Prepend any brand-new cloud guests (e.g. registered via web form on another phone)
  const newFromCloud: Guest[] = [];
  for (const doc of cloudDocs) {
    if (doc.deleted) continue;
    const safeId = sanitizeGuestId(doc.id);
    if (!matchedCloudIds.has(safeId) && !matchedCloudIds.has(doc.id)) {
      matchedCloudIds.add(safeId);
      newFromCloud.push({
        id: doc.id,
        group: doc.group,
        orderNumber: doc.orderNumber,
        name: doc.name,
        phone: doc.phone,
        adults: doc.adults,
        boys: doc.boys,
        girls: doc.girls,
        unspecifiedKids: doc.unspecifiedKids,
        status: doc.status,
        notes: doc.notes,
        confirmedAt: doc.confirmedAt,
      });
    }
  }

  return [...newFromCloud, ...updatedList];
}

export default function App() {
  const [guests, setGuests] = useState<Guest[]>(loadGuestsFromStorage);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(
    isSessionAdminUnlocked
  );
  const [activeTab, setActiveTab] = useState<'invitation' | 'admin'>(() =>
    typeof window !== 'undefined' &&
    (window.location.search.includes('admin') ||
      window.location.hash === '#admin') &&
    isSessionAdminUnlocked()
      ? 'admin'
      : 'invitation'
  );
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.location.search.includes('admin') ||
      window.location.hash === '#admin') &&
    !isSessionAdminUnlocked()
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showIntroOverlay, setShowIntroOverlay] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !(
          window.location.search.includes('admin') ||
          window.location.hash === '#admin'
        )
      : true
  );

  const hasRunInitialSyncRef = useRef(false);
  const lastAutoCheckAtRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
    } catch {
      // Ignore storage quota errors
    }
  }, [guests]);

  const syncGuestsOnlyFromCloud = async (): Promise<{ changed: boolean }> => {
    try {
      const result = await checkAndSyncGuestsFromFirestore();
      if (!result.changed || !result.docs) {
        return { changed: false };
      }

      setGuests((prev) => {
        const merged = mergeCloudDocsIntoGuests(prev, result.docs!);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage errors
        }
        return merged;
      });
      return { changed: true };
    } catch {
      return { changed: false };
    }
  };

  const handleRefreshFromCloud = async (): Promise<{ changed: boolean }> => {
    try {
      lastAutoCheckAtRef.current = Date.now();
      const reloaded = await checkAndRefreshPageCacheOnce();
      if (reloaded) return { changed: true };

      return await syncGuestsOnlyFromCloud();
    } catch {
      return { changed: false };
    }
  };

  // Verificación al cargar/actualizar la página y al volver a la pestaña o desbloquear el celular
  useEffect(() => {
    if (!hasRunInitialSyncRef.current) {
      hasRunInitialSyncRef.current = true;
      handleRefreshFromCloud().catch(() => {});
    }

    const handleResumeCheck = (force = false) => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (!force && now - lastAutoCheckAtRef.current < 30_000) return;
      handleRefreshFromCloud().catch(() => {});
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleResumeCheck(false);
      }
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        handleResumeCheck(true);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const syncGuestsToServer = async (list: Guest[]) => {
    try {
      await fetch('/api/guests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': ADMIN_PIN,
        },
        body: JSON.stringify({ guests: list }),
      });
    } catch {
      // Ignore network errors on static hosting
    }
  };

  useEffect(() => {
    if (activeTab !== 'admin') return;

    syncGuestsOnlyFromCloud().catch(() => {});

    // Escucha ligera de 1 solo documento (/meta): solo descarga /guests si entra una nueva confirmación
    const unsubscribe = subscribeToMetaRevisionChanges(() => {
      syncGuestsOnlyFromCloud().catch(() => {});
    });

    return () => {
      unsubscribe();
    };
  }, [activeTab]);

  const handleConfirmGuest = async (
    updatedGuest: Guest,
    isNew: boolean
  ): Promise<boolean> => {
    const cleanDigits = normalizePhone(updatedGuest.phone || '');
    let resolvedGuestToSync: Guest = updatedGuest;

    if (!isNew) {
      const existingMatch = guests.find(
        (g) =>
          g.id === updatedGuest.id ||
          (cleanDigits.length >= 7 &&
            phoneMatchesQuery(g.phone, cleanDigits) &&
            normalizeSearchText(g.name) ===
              normalizeSearchText(updatedGuest.name))
      );
      if (existingMatch) {
        resolvedGuestToSync = {
          ...existingMatch,
          ...updatedGuest,
          id: existingMatch.id,
        };
      }
    }

    setGuests((prev) => {
      let next: Guest[];
      if (isNew) {
        next = [resolvedGuestToSync, ...prev];
      } else {
        let matched = false;
        next = prev.map((g) => {
          if (g.id === resolvedGuestToSync.id) {
            matched = true;
            return resolvedGuestToSync;
          }
          return g;
        });
        if (!matched) {
          next = [resolvedGuestToSync, ...prev];
        }
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }

      fetch('/api/guests/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest: resolvedGuestToSync,
          isNew,
          seedGuests: prev,
        }),
      }).catch(() => {});

      return next;
    });

    // Esperar a que Firebase Firestore confirme el guardado en la nube
    try {
      await upsertGuestInFirestore(resolvedGuestToSync);
      return true;
    } catch {
      return false;
    }
  };

  const handleUpdateGuest = (updated: Guest) => {
    setGuests((prev) => {
      const next = prev.map((g) => (g.id === updated.id ? updated : g));
      syncGuestsToServer(next);
      return next;
    });
    upsertGuestInFirestore(updated).catch(() => {});
  };

  const handleAddGuest = (newGuest: Guest) => {
    setGuests((prev) => {
      const next = [newGuest, ...prev];
      syncGuestsToServer(next);
      return next;
    });
    upsertGuestInFirestore(newGuest).catch(() => {});
  };

  const handleDeleteGuest = (id: string) => {
    const target = guests.find((g) => g.id === id);
    setGuests((prev) => {
      const next = prev.filter((g) => g.id !== id);
      syncGuestsToServer(next);
      return next;
    });
    if (target) {
      upsertGuestInFirestore(target, true).catch(() => {});
    }
  };

  const handleImportGuests = (imported: Guest[]) => {
    setGuests(imported);
    syncGuestsToServer(imported);
  };

  const handleResetGuests = () => {
    setGuests(INITIAL_GUESTS);
    syncGuestsToServer(INITIAL_GUESTS);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setActiveTab('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPinInput('');
      setPinError('');
      setShowPinModal(true);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setIsAdminUnlocked(true);
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } catch {
        // Ignore
      }
      setShowPinModal(false);
      setActiveTab('admin');
      setPinInput('');
      setPinError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPinError('Clave incorrecta. Intenta nuevamente.');
    }
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    setActiveTab('invitation');
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const publicInviteUrl = getPublicInviteUrl();

  return (
    <div className="min-h-screen bg-[#6B3F85] text-[#2B1B38]">
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-sm ${
          activeTab === 'invitation'
            ? 'border-white/15 bg-[#5B3273]/95 text-white'
            : 'border-[#E5D9F0] bg-white/95 text-[#2B1B38]'
        }`}
      >
        {activeTab === 'invitation' ? (
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:gap-6 sm:px-6 sm:py-3.5 lg:gap-8 lg:px-8">
            <a
              href="#invitacion"
              className="min-w-0 truncate font-display text-base font-bold tracking-tight text-white sm:text-lg"
            >
              Fátima Belén · 3 Años
            </a>

            <nav
              aria-label="Navegación de la invitación"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[#EFE3FA]"
            >
              <a
                href="#invitacion"
                className="hover:text-[#FCE878] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Invitación
              </a>
              <a
                href="#confirmar"
                className="hover:text-[#FCE878] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Confirmar
              </a>
              <a
                href="#detalles"
                className="hover:text-[#FCE878] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Ubicación
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => scrollToSection('confirmar')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D64086] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE3173] whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-2 sm:px-4 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Confirmar
                  <span className="hidden min-[380px]:inline"> Asistencia</span>
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-3.5 lg:gap-8 lg:px-8">
            <span className="font-display text-base font-bold tracking-tight text-[#2B1B38] sm:text-lg whitespace-nowrap shrink-0">
              Fátima Belén · Administrador
            </span>

            <nav
              aria-label="Navegación de administrador"
              className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#524063] sm:gap-6 sm:text-sm"
            >
              <button
                type="button"
                onClick={() => setActiveTab('invitation')}
                className="hover:text-[#7B4F93] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ver invitación pública
              </button>
              <button
                type="button"
                onClick={handleLockAdmin}
                className="hover:text-[#9F3A56] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cerrar administrador
              </button>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(publicInviteUrl);
                    setCopiedInviteLink(true);
                    setTimeout(() => setCopiedInviteLink(false), 2500);
                  } catch {
                    setCopiedInviteLink(false);
                  }
                }}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#7B4F93] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#663E7C] whitespace-nowrap shrink-0 sm:min-h-[40px] sm:px-4 cursor-pointer"
              >
                {copiedInviteLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Enlace copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar enlace de invitación
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      <AnimatePresence>
        {showIntroOverlay && activeTab === 'invitation' && (
          <IntroVideoOverlay onComplete={() => setShowIntroOverlay(false)} />
        )}
      </AnimatePresence>

      {activeTab === 'invitation' ? (
        <main>
          <InvitationHero
            onStartRsvp={() => scrollToSection('confirmar')}
            onOpenPoster={() => setShowPosterModal(true)}
            onReplayIntro={() => setShowIntroOverlay(true)}
          />

          <RsvpSection guests={guests} onConfirmGuest={handleConfirmGuest} />

          <section
            id="detalles"
            className="relative overflow-hidden border-t border-white/15 bg-gradient-to-b from-[#5E3577] to-[#4E2966] py-14 text-white sm:py-16"
          >
            <img
              src={PARTY_DECORATIONS.rainbowKawaii}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-4 right-4 w-20 opacity-90 sm:w-32"
            />
            <img
              src={PARTY_DECORATIONS.starsBlueOrange}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 left-4 w-12 opacity-85 sm:w-16"
            />

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="text-center lg:col-span-7">
                  <span className="inline-flex rounded-full bg-[#FCE878] px-3.5 py-1 text-xs font-bold tracking-wide text-[#3D224F]">
                    Ubicación y Horario
                  </span>
                  <h2 className="font-display mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                    ¿Dónde y cuándo celebramos?
                  </h2>
                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#F1E6FA] sm:text-base">
                    La fiesta de cumpleaños número 3 de{' '}
                    <strong className="font-semibold text-white">
                      {EVENT_INFO.honoree}
                    </strong>{' '}
                    será en{' '}
                    <strong className="font-semibold text-[#FCE878]">
                      Ereguayquín
                    </strong>
                    , después de la cancha de fútbol de las Paolas. Habrá
                    almuerzo, pastel, piñata, dulceros y sorpresas para todos
                    los niños y niñas.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <a
                      href={buildGoogleCalendarEventUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Agendar en calendario: Domingo 27 de diciembre"
                      className="group flex flex-col items-center rounded-2xl border border-[#F49AC1]/60 bg-[#FFEBF4] p-4 text-center text-[#2B1B38] transition-colors hover:bg-[#FFDBEC] cursor-pointer"
                    >
                      <Calendar
                        className="h-5 w-5 text-[#B4236B] transition-transform group-hover:scale-110"
                        aria-hidden="true"
                      />
                      <div className="mt-3 text-xs font-semibold text-[#7E3459]">
                        Día
                      </div>
                      <div className="mt-0.5 text-sm font-bold">
                        Domingo 27 de diciembre
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#B4236B] underline decoration-[#B4236B]/50 underline-offset-2">
                        <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                        Toca para agendar
                      </span>
                    </a>

                    <div className="flex flex-col items-center rounded-2xl border border-[#8CD3F5]/70 bg-[#E8F6FE] p-4 text-center text-[#17394D]">
                      <Clock
                        className="h-5 w-5 text-[#1E6E9E]"
                        aria-hidden="true"
                      />
                      <div className="mt-3 text-xs font-semibold text-[#2A5E7E]">
                        Hora
                      </div>
                      <div className="mt-0.5 text-sm font-bold">
                        Desde las 2:00 PM
                      </div>
                    </div>

                    <a
                      href={EVENT_INFO.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir ubicación del evento en Google Maps: Después de la cancha de fútbol de las Paolas"
                      className="group flex flex-col items-center rounded-2xl border border-[#FCE878] bg-[#FFF8DC] p-4 text-center text-[#2B1B38] transition-colors hover:bg-[#FFF1BA] cursor-pointer"
                    >
                      <MapPin
                        className="h-5 w-5 text-[#946800] transition-transform group-hover:scale-110"
                        aria-hidden="true"
                      />
                      <div className="mt-3 text-xs font-semibold text-[#7A590C]">
                        Lugar
                      </div>
                      <div className="mt-0.5 text-sm font-bold">
                        Después de la cancha de fútbol de las Paolas
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#946800] underline decoration-[#946800]/50 underline-offset-2">
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        Toca para abrir el mapa
                      </span>
                    </a>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={buildGoogleCalendarEventUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D64086] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#BE3173] cursor-pointer"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Agendar en calendario
                    </a>

                    <a
                      href={EVENT_INFO.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#FCE878] px-4 py-2 text-xs font-bold text-[#2B1B38] shadow-xs transition-colors hover:bg-[#F7DC52]"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Abrir en Google Maps
                    </a>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            `${EVENT_INFO.locationDetail}\nGoogle Maps: ${EVENT_INFO.mapsUrl}`
                          );
                          setCopiedAddress(true);
                          setTimeout(() => setCopiedAddress(false), 2500);
                        } catch {
                          setCopiedAddress(false);
                        }
                      }}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      {copiedAddress ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-[#B3DF67]"
                            aria-hidden="true"
                          />
                          Dirección copiada
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copiar dirección
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const result =
                          await shareInvitationCardWithPoster(publicInviteUrl);
                        if (result === 'fallback') {
                          const link = document.createElement('a');
                          link.href =
                            buildInviteShareWhatsAppUrl(publicInviteUrl);
                          link.target = '_blank';
                          link.rel = 'noopener noreferrer';
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }
                      }}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#177348] cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Compartir tarjeta por WhatsApp
                    </button>
                  </div>
                </div>

                <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
                  <div className="overflow-hidden rounded-[2rem] border-2 border-[#FCE878]/75 bg-[#FFF9FD] p-4 text-[#2B1B38] shadow-xl">
                    <button
                      type="button"
                      onClick={() => setShowPosterModal(true)}
                      className="group relative block w-full overflow-hidden rounded-2xl bg-[#7B4F93] cursor-pointer"
                      aria-label="Ampliar tarjeta de invitación"
                    >
                      <img
                        src={EVENT_INFO.posterUrl}
                        alt="Tarjeta de invitación de cumpleaños número 3 de Fátima Belén"
                        referrerPolicy="no-referrer"
                        className="mx-auto max-h-80 w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-3 px-1 text-center text-xs text-[#524063]">
                      <span className="font-medium">
                        Tarjeta oficial · Fátima Belén cumple 3
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPosterModal(true)}
                        className="font-semibold text-[#D64086] hover:underline cursor-pointer"
                      >
                        Ampliar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main className="bg-[#FAF7FC]">
          <GuestManager
            guests={guests}
            onUpdateGuest={handleUpdateGuest}
            onAddGuest={handleAddGuest}
            onDeleteGuest={handleDeleteGuest}
            onImportGuests={handleImportGuests}
            onResetGuests={handleResetGuests}
            onRefreshCloud={handleRefreshFromCloud}
          />
        </main>
      )}

      <footer
        className={`border-t py-8 ${
          activeTab === 'invitation'
            ? 'border-white/15 bg-[#46235A] text-[#E6D6F2]'
            : 'border-[#E5D9F0] bg-white text-[#6B587E]'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <span
              className={`font-display text-sm font-bold ${
                activeTab === 'invitation' ? 'text-white' : 'text-[#2B1B38]'
              }`}
            >
              Cumpleaños #3 de Fátima Belén
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>27 de diciembre, 2:00 PM · Ereguayquín, Usulután</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href={`https://wa.me/${HOST_WHATSAPP_E164}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-semibold hover:underline ${
                activeTab === 'invitation'
                  ? 'text-[#89F0BC]'
                  : 'text-[#1E8E5A]'
              }`}
            >
              WhatsApp: {HOST_WHATSAPP_DISPLAY}
            </a>
            <button
              type="button"
              onClick={
                activeTab === 'admin'
                  ? () => setActiveTab('invitation')
                  : handleOpenAdmin
              }
              className={`inline-flex items-center gap-1.5 text-xs cursor-pointer ${
                activeTab === 'invitation'
                  ? 'text-[#D6BEEA] hover:text-white'
                  : 'text-[#8A789D] hover:text-[#4B3261]'
              }`}
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              {activeTab === 'admin'
                ? 'Volver a invitación'
                : isAdminUnlocked
                  ? 'Panel administrador'
                  : 'Acceso administrador'}
            </button>
          </div>
        </div>
      </footer>

      {showPinModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Acceso de administrador"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/75 p-4 backdrop-blur-xs"
          onClick={() => setShowPinModal(false)}
        >
          <div
            className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-[#E5D9F0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#2B1B38]">
                Acceso administrador
              </h3>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                aria-label="Cerrar ventana"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B587E] hover:bg-[#F3EBF9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-sm text-[#524063]">
              Ingresa la clave para ver la lista completa de invitados,
              teléfonos, el conteo general y descargar los reportes PDF.
            </p>
            <form onSubmit={handlePinSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="admin-pin"
                  className="block text-xs font-semibold text-[#4B3261]"
                >
                  Clave de acceso (PIN)
                </label>
                <input
                  id="admin-pin"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Ingresa el PIN de 4 dígitos"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3.5 py-2 font-mono text-base tracking-widest text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                />
                {pinError && (
                  <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-[#B42348]"
                  >
                    {pinError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[#7B4F93] px-5 py-2 text-xs font-semibold text-white hover:bg-[#663E7C] cursor-pointer"
                >
                  Entrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPosterModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tarjeta de invitación de Fátima Belén"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/80 p-4 backdrop-blur-xs"
          onClick={() => setShowPosterModal(false)}
        >
          <div
            className="relative flex max-h-[92dvh] max-w-lg items-center justify-center overflow-hidden rounded-3xl border border-white/25 bg-[#7B4F93] p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPosterModal(false)}
              aria-label="Cerrar tarjeta"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#2B1B38] shadow-md hover:bg-white cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={EVENT_INFO.posterUrl}
              alt="Invitación ilustrada de cumpleaños de Fátima Belén"
              referrerPolicy="no-referrer"
              className="max-h-[85dvh] max-w-full w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
