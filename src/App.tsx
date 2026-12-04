import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Calendar,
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
import { GuestManager } from './components/GuestManager';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import { InvitationHero } from './components/InvitationHero';
import { RsvpSection } from './components/RsvpSection';
import { PARTY_DECORATIONS } from './data/decorations';
import {
  buildShareInvitationWhatsAppUrl,
  EVENT_INFO,
  getPublicInviteUrl,
  INITIAL_GUESTS,
  shareInvitationWithPoster,
  WHATSAPP_DISPLAY,
  WHATSAPP_E164,
} from './data/initialGuests';
import { Guest } from './types/guest';

const STORAGE_KEY = 'fatima_belen_3anos_guests_v2';
const ADMIN_SESSION_KEY = 'fatima_belen_admin_unlocked';
const ADMIN_PIN = '4760';

function loadSavedGuests(): Guest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_GUESTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to initial Excel list if localStorage is unavailable
  }
  return INITIAL_GUESTS;
}

function loadAdminSession(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [guests, setGuests] = useState<Guest[]>(loadSavedGuests);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(loadAdminSession);
  const [viewMode, setViewMode] = useState<'invitation' | 'admin'>(() => {
    if (typeof window !== 'undefined') {
      const wantsAdmin =
        window.location.search.includes('admin') || window.location.hash === '#admin';
      if (wantsAdmin && loadAdminSession()) {
        return 'admin';
      }
    }
    return 'invitation';
  });

  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const wantsAdmin =
        window.location.search.includes('admin') || window.location.hash === '#admin';
      return wantsAdmin && !loadAdminSession();
    }
    return false;
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const wantsAdmin =
        window.location.search.includes('admin') || window.location.hash === '#admin';
      return !wantsAdmin;
    }
    return true;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
    } catch {
      // Ignore storage quota issues
    }
  }, [guests]);

  const persistAdminGuests = async (nextGuests: Guest[]) => {
    try {
      await fetch('/api/guests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': ADMIN_PIN,
        },
        body: JSON.stringify({ guests: nextGuests }),
      });
    } catch {
      // Ignore offline/network errors; localStorage already holds the backup
    }
  };

  useEffect(() => {
    if (!isAdminUnlocked) return;
    let active = true;
    fetch('/api/guests', {
      headers: { 'x-admin-pin': ADMIN_PIN },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { initialized?: boolean; guests?: Guest[] | null } | null) => {
        if (!active || !data) return;
        if (data.initialized && Array.isArray(data.guests) && data.guests.length > 0) {
          setGuests(data.guests);
        } else if (
          data.initialized === false &&
          guests.some((g) => g.phone.trim().length > 0)
        ) {
          void persistAdminGuests(guests);
        }
      })
      .catch(() => {
        // Ignore if backend route is unreachable
      });
    return () => {
      active = false;
    };
  }, [isAdminUnlocked, viewMode]);

  const handleConfirmGuest = (updatedGuest: Guest, isNew: boolean) => {
    setGuests((prev) => {
      const next = isNew
        ? [updatedGuest, ...prev]
        : prev.map((g) => (g.id === updatedGuest.id ? updatedGuest : g));

      void fetch('/api/guests/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest: updatedGuest,
          isNew,
          seedGuests: prev,
        }),
      }).catch(() => {
        // Local state/storage remains updated even if offline
      });

      return next;
    });
  };

  const handleUpdateGuest = (updatedGuest: Guest) => {
    setGuests((prev) => {
      const next = prev.map((g) => (g.id === updatedGuest.id ? updatedGuest : g));
      void persistAdminGuests(next);
      return next;
    });
  };

  const handleAddGuest = (newGuest: Guest) => {
    setGuests((prev) => {
      const next = [newGuest, ...prev];
      void persistAdminGuests(next);
      return next;
    });
  };

  const handleDeleteGuest = (guestId: string) => {
    setGuests((prev) => {
      const next = prev.filter((g) => g.id !== guestId);
      void persistAdminGuests(next);
      return next;
    });
  };

  const handleImportGuests = (imported: Guest[]) => {
    setGuests(imported);
    void persistAdminGuests(imported);
  };

  const handleResetGuests = () => {
    setGuests(INITIAL_GUESTS);
    void persistAdminGuests(INITIAL_GUESTS);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setViewMode('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPinInput('');
    setPinError('');
    setAdminLoginOpen(true);
  };

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setIsAdminUnlocked(true);
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } catch {
        // Ignore sessionStorage restrictions
      }
      setAdminLoginOpen(false);
      setViewMode('admin');
      setPinInput('');
      setPinError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPinError('Clave incorrecta. Intenta nuevamente.');
    }
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    setViewMode('invitation');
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

  const cleanInviteUrl = getPublicInviteUrl();

  const handleCopyGuestLink = async () => {
    try {
      await navigator.clipboard.writeText(cleanInviteUrl);
      setCopiedInviteLink(true);
      setTimeout(() => setCopiedInviteLink(false), 2500);
    } catch {
      setCopiedInviteLink(false);
    }
  };

  const handleShareInvitation = async () => {
    const result = await shareInvitationWithPoster(cleanInviteUrl);
    if (result === 'fallback') {
      const link = document.createElement('a');
      link.href = buildShareInvitationWhatsAppUrl(cleanInviteUrl);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(
        `${EVENT_INFO.locationDetail}\nGoogle Maps: ${EVENT_INFO.mapsUrl}`,
      );
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2500);
    } catch {
      setCopiedAddress(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#6B3F85] text-[#2B1B38]">
      {/* Top Bar: cleanly separated between Public Invitation vs. Admin Mode */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-sm ${
          viewMode === 'invitation'
            ? 'border-white/15 bg-[#5B3273]/95 text-white'
            : 'border-[#E5D9F0] bg-white/95 text-[#2B1B38]'
        }`}
      >
        {viewMode === 'invitation' ? (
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
                  Confirmar<span className="hidden min-[380px]:inline"> Asistencia</span>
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
                onClick={() => setViewMode('invitation')}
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
                onClick={handleCopyGuestLink}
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
        {showIntro && viewMode === 'invitation' && (
          <IntroVideoOverlay onComplete={() => setShowIntro(false)} />
        )}
      </AnimatePresence>

      {viewMode === 'invitation' ? (
        <main>
          <InvitationHero
            onStartRsvp={() => scrollToSection('confirmar')}
            onOpenPoster={() => setPosterModalOpen(true)}
            onReplayIntro={() => setShowIntro(true)}
          />

          <RsvpSection guests={guests} onConfirmGuest={handleConfirmGuest} />

          {/* Colorful Party Details & Venue Section */}
          <section
            id="detalles"
            className="relative overflow-hidden border-t border-white/15 bg-gradient-to-b from-[#5E3577] to-[#522B69] py-14 text-white md:py-20"
          >
            {/* Decorative clouds, balloons, and star clusters */}
            <img
              src={PARTY_DECORATIONS.cloudLeft}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute -left-14 bottom-6 z-0 w-36 select-none opacity-45 sm:w-44 md:-left-8 md:w-52"
            />
            <img
              src={PARTY_DECORATIONS.cloudRight}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute -right-14 top-8 z-0 w-36 select-none opacity-45 sm:w-44 md:-right-8 md:w-52"
            />
            <img
              src={PARTY_DECORATIONS.balloonCoral}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none hidden xl:block absolute left-4 top-10 z-0 w-16 select-none opacity-85 drop-shadow-md"
            />
            <img
              src={PARTY_DECORATIONS.balloonYellow}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none hidden xl:block absolute right-4 bottom-10 z-0 w-16 select-none opacity-85 drop-shadow-md"
            />

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="mx-auto w-full max-w-2xl text-center lg:col-span-7 lg:max-w-none">
                  <div className="inline-flex items-center justify-center gap-2.5">
                    <img
                      src={PARTY_DECORATIONS.starsBlueOrange}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-auto w-7 select-none"
                    />
                    <p className="text-xs font-semibold text-[#FCE878]">
                      Detalles de la celebración
                    </p>
                    <img
                      src={PARTY_DECORATIONS.starsLilacGreen}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-auto w-7 select-none"
                    />
                  </div>
                  <h2
                    className="mx-auto mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Te esperamos en Ereguayquín, Usulután
                  </h2>
                  <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[#EFE3FA]">
                    Habrá pastel, piñata, música, juegos y sorpresas para niños y niñas. Tu confirmación nos ayuda a tener todo listo para recibirte con alegría.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col items-center rounded-2xl border border-[#F49AC1]/60 bg-[#FFF0F6] p-4 text-center text-[#2B1B38]">
                      <Calendar className="h-5 w-5 text-[#D64086]" aria-hidden="true" />
                      <div className="mt-3 text-xs font-semibold text-[#7E3459]">Día</div>
                      <div className="mt-0.5 text-sm font-bold">27 de diciembre</div>
                    </div>
                    <div className="flex flex-col items-center rounded-2xl border border-[#8CD3F5]/70 bg-[#E8F6FE] p-4 text-center text-[#17394D]">
                      <Clock className="h-5 w-5 text-[#1E6E9E]" aria-hidden="true" />
                      <div className="mt-3 text-xs font-semibold text-[#2A5E7E]">Hora</div>
                      <div className="mt-0.5 text-sm font-bold">Desde las 2:00 PM</div>
                    </div>
                    <div className="flex flex-col items-center rounded-2xl border border-[#FCE878] bg-[#FFF8DC] p-4 text-center text-[#2B1B38]">
                      <MapPin className="h-5 w-5 text-[#946800]" aria-hidden="true" />
                      <div className="mt-3 text-xs font-semibold text-[#7A590C]">Lugar</div>
                      <div className="mt-0.5 text-sm font-bold">
                        Después de la cancha de fútbol de las Paolas
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={EVENT_INFO.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#FCE878] px-4 py-2 text-xs font-bold text-[#2B1B38] shadow-xs transition-colors hover:bg-[#F7DC52]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Abrir en Google Maps
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      {copiedAddress ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#B3DF67]" aria-hidden="true" />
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
                      onClick={handleShareInvitation}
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
                      onClick={() => setPosterModalOpen(true)}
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
                      <span className="font-medium">Tarjeta oficial · Fátima Belén cumple 3</span>
                      <button
                        type="button"
                        onClick={() => setPosterModalOpen(true)}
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
          />
        </main>
      )}

      <footer
        className={`border-t py-8 ${
          viewMode === 'invitation'
            ? 'border-white/15 bg-[#46235A] text-[#E6D6F2]'
            : 'border-[#E5D9F0] bg-white text-[#6B587E]'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <span
              className={`font-display text-sm font-bold ${
                viewMode === 'invitation' ? 'text-white' : 'text-[#2B1B38]'
              }`}
            >
              Cumpleaños #3 de Fátima Belén
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>27 de diciembre, 2:00 PM · Ereguayquín, Usulután</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href={`https://wa.me/${WHATSAPP_E164}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-semibold hover:underline ${
                viewMode === 'invitation' ? 'text-[#89F0BC]' : 'text-[#1E8E5A]'
              }`}
            >
              WhatsApp: {WHATSAPP_DISPLAY}
            </a>
            <button
              type="button"
              onClick={viewMode === 'admin' ? () => setViewMode('invitation') : handleOpenAdmin}
              className={`inline-flex items-center gap-1.5 text-xs cursor-pointer ${
                viewMode === 'invitation'
                  ? 'text-[#D6BEEA] hover:text-white'
                  : 'text-[#8A789D] hover:text-[#4B3261]'
              }`}
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              {viewMode === 'admin'
                ? 'Volver a invitación'
                : isAdminUnlocked
                  ? 'Panel administrador'
                  : 'Acceso administrador'}
            </button>
          </div>
        </div>
      </footer>

      {/* Admin PIN Modal */}
      {adminLoginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Acceso de administrador"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/75 p-4 backdrop-blur-xs"
          onClick={() => setAdminLoginOpen(false)}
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
                onClick={() => setAdminLoginOpen(false)}
                aria-label="Cerrar ventana"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B587E] hover:bg-[#F3EBF9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-sm text-[#524063]">
              Ingresa la clave para ver la lista completa de invitados, teléfonos, el conteo general y descargar el reporte PDF.
            </p>
            <form onSubmit={handleAdminLoginSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="admin-pin" className="block text-xs font-semibold text-[#4B3261]">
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
                  <p role="alert" className="mt-2 text-xs font-medium text-[#B42348]">
                    {pinError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdminLoginOpen(false)}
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

      {/* Invitation Poster Lightbox Modal */}
      {posterModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tarjeta de invitación de Fátima Belén"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/80 p-4 backdrop-blur-xs"
          onClick={() => setPosterModalOpen(false)}
        >
          <div
            className="relative flex max-h-[92dvh] max-w-lg items-center justify-center overflow-hidden rounded-3xl border border-white/25 bg-[#7B4F93] p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPosterModalOpen(false)}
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
