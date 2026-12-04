import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { PARTY_DECORATIONS } from '../data/decorations';
import {
  buildWhatsAppConfirmationMessage,
  buildWhatsAppUrl,
  formatPhoneDisplay,
  getGuestTotal,
  normalizePhone,
  normalizeText,
  phoneMatchesQuery,
  WHATSAPP_DISPLAY,
} from '../data/initialGuests';
import { ConfirmationStatus, Guest } from '../types/guest';

interface RsvpSectionProps {
  guests: Guest[];
  onConfirmGuest: (updatedGuest: Guest, isNew: boolean) => void;
}

interface StepperProps {
  label: string;
  hint: string;
  value: number;
  onChange: (next: number) => void;
  containerClass: string;
  accentClass: string;
}

function CountStepper({
  label,
  hint,
  value,
  onChange,
  containerClass,
  accentClass,
}: StepperProps) {
  return (
    <div
      className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${containerClass}`}
    >
      <div>
        <div className="text-sm font-semibold text-[#2B1B38]">{label}</div>
        <div className="text-xs text-[#59446B]">{hint}</div>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          aria-label={`Disminuir ${label}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFD2EC] bg-white/90 text-[#4B3261] transition-colors hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span
          className={`w-8 text-center font-mono text-lg font-semibold tabular-nums ${accentClass}`}
        >
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          aria-label={`Aumentar ${label}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFD2EC] bg-white/90 text-[#4B3261] transition-colors hover:bg-white cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function RsvpSection({ guests, onConfirmGuest }: RsvpSectionProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRegisteringNew, setIsRegisteringNew] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [adults, setAdults] = useState(1);
  const [boys, setBoys] = useState(0);
  const [girls, setGirls] = useState(0);
  const [greeting, setGreeting] = useState('');
  const [status, setStatus] = useState<ConfirmationStatus>('confirmed');
  const [formError, setFormError] = useState('');
  const [savedReceipt, setSavedReceipt] = useState<Guest | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const [serverMatches, setServerMatches] = useState<Guest[] | null>(null);
  const [serverHasPhones, setServerHasPhones] = useState<boolean | null>(null);
  const [isSearchingServer, setIsSearchingServer] = useState(false);

  const selectedGuest = useMemo(
    () =>
      guests.find((g) => g.id === selectedId) ||
      serverMatches?.find((g) => g.id === selectedId) ||
      null,
    [guests, serverMatches, selectedId],
  );

  const localHasPhones = useMemo(
    () => guests.some((g) => normalizePhone(g.phone).length >= 7),
    [guests],
  );

  useEffect(() => {
    let active = true;
    fetch('/api/guests/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { initialized?: boolean; hasPhones?: boolean } | null) => {
        if (!active || !data) return;
        if (data.initialized) {
          setServerHasPhones(Boolean(data.hasPhones));
        }
      })
      .catch(() => {
        // Ignore if server API unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    const normQuery = normalizeText(trimmed);
    const digitsQuery = normalizePhone(trimmed);
    if (normQuery.length < 3 && digitsQuery.length < 4) {
      setServerMatches(null);
      setIsSearchingServer(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearchingServer(true);
      try {
        const res = await fetch(`/api/guests/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          initialized?: boolean;
          hasPhones?: boolean;
          matches?: Guest[];
        };
        if (cancelled) return;
        if (data.initialized && Array.isArray(data.matches)) {
          setServerHasPhones(Boolean(data.hasPhones));
          setServerMatches(data.matches);
        } else {
          setServerMatches(null);
        }
      } catch {
        if (!cancelled) setServerMatches(null);
      } finally {
        if (!cancelled) setIsSearchingServer(false);
      }
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const localMatches = useMemo(() => {
    const trimmed = query.trim();
    const normQuery = normalizeText(trimmed);
    const digitsQuery = normalizePhone(trimmed);
    if (normQuery.length < 3 && digitsQuery.length < 4) return [];

    const tokens = normQuery.split(/\s+/).filter((t) => t.length > 0);

    return guests
      .filter((g) => {
        const normName = normalizeText(g.name);
        const nameMatch =
          normQuery.length >= 3 &&
          (normName.includes(normQuery) ||
            (tokens.length > 1 && tokens.every((tok) => normName.includes(tok))));
        const phoneMatch = digitsQuery.length >= 4 && phoneMatchesQuery(g.phone, digitsQuery);
        return nameMatch || phoneMatch;
      })
      .slice(0, 8);
  }, [guests, query]);

  const matches = serverMatches !== null ? serverMatches : localMatches;
  const anyPhonesLoaded = serverHasPhones !== null ? serverHasPhones || localHasPhones : localHasPhones;
  const lettersInQuery = normalizeText(query).replace(/[^a-z]/g, '');
  const digitsInQuery = normalizePhone(query);
  const queryReady = lettersInQuery.length >= 3 || digitsInQuery.length >= 4;
  const isPhoneStyleQuery = digitsInQuery.length >= 4 && lettersInQuery.length === 0;

  const handleSelectGuest = (guest: Guest) => {
    setSelectedId(guest.id);
    setIsRegisteringNew(false);
    setFormError('');
    setName(guest.name);
    setPhone(guest.phone || (normalizePhone(query).length >= 7 ? formatPhoneDisplay(query) : ''));
    setAdults(guest.adults);
    setBoys(guest.boys);
    setGirls(guest.girls);
    setGreeting(
      guest.notes && !normalizeText(guest.notes).includes('confirmo') ? guest.notes : '',
    );
    setStatus(guest.status === 'declined' ? 'declined' : 'confirmed');

    if (guest.status === 'confirmed') {
      setSavedReceipt(guest);
    } else {
      setSavedReceipt(null);
    }
  };

  const handleStartNewGuest = () => {
    const digits = normalizePhone(query);
    setSelectedId(null);
    setIsRegisteringNew(true);
    setSavedReceipt(null);
    setFormError('');
    setName(digits.length >= 6 ? '' : query.trim());
    setPhone(digits.length >= 6 ? formatPhoneDisplay(digits) : '');
    setAdults(1);
    setBoys(0);
    setGirls(0);
    setGreeting('');
    setStatus('confirmed');
  };

  const handleResetLookup = () => {
    setSelectedId(null);
    setIsRegisteringNew(false);
    setSavedReceipt(null);
    setFormError('');
    setCopiedMessage(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = name.trim();
    const cleanPhoneDigits = normalizePhone(phone);

    if (!cleanName) {
      setFormError('Por favor escribe tu nombre o el de tu familia.');
      return;
    }

    if (cleanPhoneDigits.length < 8) {
      setFormError('Ingresa un número de teléfono válido de 8 dígitos (ejemplo: 7687-4760).');
      return;
    }

    if (status === 'confirmed' && adults + boys + girls === 0) {
      setFormError('Indica al menos 1 adulto o niño que asistirá a la fiesta.');
      return;
    }

    const formattedPhone = formatPhoneDisplay(cleanPhoneDigits);
    const finalAdults = status === 'declined' ? 0 : isRegisteringNew ? adults : (selectedGuest ? selectedGuest.adults : adults);
    const finalBoys = status === 'declined' ? 0 : isRegisteringNew ? boys : (selectedGuest ? selectedGuest.boys : boys);
    const finalGirls = status === 'declined' ? 0 : isRegisteringNew ? girls : (selectedGuest ? selectedGuest.girls : girls);

    const updatedGuest: Guest = selectedGuest
      ? {
          ...selectedGuest,
          name: cleanName,
          phone: formattedPhone,
          adults: finalAdults,
          boys: finalBoys,
          girls: finalGirls,
          unspecifiedKids: 0,
          status,
          notes: greeting.trim() || selectedGuest.notes,
          confirmedAt: new Date().toISOString(),
        }
      : {
          id: `guest-rsvp-${Date.now()}`,
          group: 'WEB',
          orderNumber: '',
          name: cleanName,
          phone: formattedPhone,
          adults: finalAdults,
          boys: finalBoys,
          girls: finalGirls,
          unspecifiedKids: 0,
          status,
          notes: greeting.trim(),
          confirmedAt: new Date().toISOString(),
        };

    onConfirmGuest(updatedGuest, !selectedGuest);
    setSelectedId(updatedGuest.id);
    setIsRegisteringNew(false);
    setSavedReceipt(updatedGuest);
    setCopiedMessage(false);
  };

  const handleCopyMessage = async () => {
    if (!savedReceipt) return;
    try {
      await navigator.clipboard.writeText(buildWhatsAppConfirmationMessage(savedReceipt));
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      setCopiedMessage(false);
    }
  };

  const previewTotal = status === 'declined' ? 0 : adults + boys + girls;
  const previewKids = status === 'declined' ? 0 : boys + girls;
  const hasActiveForm = Boolean(selectedGuest || isRegisteringNew);

  return (
    <section
      id="confirmar"
      className="relative overflow-hidden border-t border-white/15 bg-gradient-to-b from-[#70438B] to-[#5E3577] py-14 md:py-20"
    >
      {/* Decorative clouds and balloons flanking the RSVP section */}
      <img
        src={PARTY_DECORATIONS.cloudLeft}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute -left-14 top-10 z-0 w-36 select-none opacity-45 sm:w-44 md:-left-8 md:w-52"
      />
      <img
        src={PARTY_DECORATIONS.cloudRight}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute -right-14 bottom-8 z-0 w-36 select-none opacity-45 sm:w-44 md:-right-8 md:w-52"
      />
      <img
        src={PARTY_DECORATIONS.balloonGreen}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none hidden xl:block absolute right-4 top-10 z-0 w-16 select-none opacity-85 drop-shadow-md"
      />
      <img
        src={PARTY_DECORATIONS.balloonRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none hidden xl:block absolute left-4 bottom-10 z-0 w-16 select-none opacity-85 drop-shadow-md"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left column: Pastel instructions on rich plum backdrop */}
          <div className="mx-auto w-full max-w-2xl text-center text-white lg:col-span-5 lg:max-w-none">
            <p className="text-xs font-semibold tracking-wide text-[#FCE878]">
              Confirmación de asistencia
            </p>
            <h2
              className="mx-auto mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Confirma con tu teléfono o nombre
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-[#EFE3FA]">
              Busca tu invitación para confirmar cuántos adultos, niños y niñas asistirán. Así preparamos con cariño la comida, piñata y dulceros para todos.
            </p>

            <ol className="mt-6 space-y-3 border-t border-white/20 pt-6 text-sm">
              <li className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-4 text-center text-[#FBF6FF]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F49AC1] font-mono text-xs font-bold text-[#2B1B38]">
                  1
                </span>
                <span>
                  Escribe tu <strong className="font-semibold text-white">número de teléfono</strong> o tu <strong className="font-semibold text-white">nombre</strong> para encontrar tu invitación.
                </span>
              </li>
              <li className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-4 text-center text-[#FBF6FF]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#8CD3F5] font-mono text-xs font-bold text-[#14374D]">
                  2
                </span>
                <span>
                  Indica cuántos <strong className="font-semibold text-white">adultos, niños y niñas</strong> nos acompañarán.
                </span>
              </li>
              <li className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-4 text-center text-[#FBF6FF]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FCE878] font-mono text-xs font-bold text-[#523900]">
                  3
                </span>
                <span>
                  Guarda tu registro y envía el mensaje directo a nuestro <strong className="font-semibold text-white">WhatsApp {WHATSAPP_DISPLAY}</strong>.
                </span>
              </li>
            </ol>
          </div>

          {/* Right column: Soft pastel-rose/cream interactive RSVP card */}
          <div className="mx-auto w-full max-w-2xl lg:col-span-7 lg:max-w-none">
            <div className="relative overflow-hidden rounded-[2rem] border-2 border-[#F49AC1]/70 bg-gradient-to-br from-[#FFF9FD] via-[#FDF4FA] to-[#F4ECFC] p-5 shadow-xl sm:p-8">
              <img
                src={PARTY_DECORATIONS.starsBlueOrange}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute left-3.5 top-3.5 h-auto w-8 select-none opacity-85 sm:left-5 sm:top-4 sm:w-10"
              />
              <img
                src={PARTY_DECORATIONS.starsLilacGreen}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute right-3.5 top-3.5 h-auto w-8 select-none opacity-85 sm:right-5 sm:top-4 sm:w-10"
              />

              <div className="relative z-10">
                <label
                  htmlFor="rsvp-lookup"
                  className="block px-8 text-center text-sm font-semibold text-[#2B1B38]"
                >
                  Buscar por número de teléfono o nombre
                </label>
                <div className="relative mt-2">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B4F93]"
                    aria-hidden="true"
                  />
                  <input
                    id="rsvp-lookup"
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (savedReceipt) setSavedReceipt(null);
                    }}
                    placeholder="Ej: +503 7288 1230, 72881230 o tu nombre..."
                    className="min-h-[46px] w-full rounded-xl border border-[#DFC7ED] bg-white py-2.5 pl-10 pr-10 text-center text-sm text-[#2B1B38] placeholder:text-[#8A789D] focus:border-[#D64086] focus:outline-none"
                  />
                  {query.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSelectedId(null);
                        setSavedReceipt(null);
                      }}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#7B4F93] hover:bg-[#F3EBF9] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Live matching results */}
                {query.trim().length > 0 && !hasActiveForm && (
                  <div className="mt-3 space-y-2 text-center">
                    {!queryReady ? (
                      <div className="rounded-2xl border border-[#E5D2F2] bg-[#F6EDFC] px-4 py-3 text-xs font-medium text-[#5B3570]">
                        Escribe al menos 3 letras de tu nombre o 4 dígitos de tu teléfono para buscar tu invitación.
                      </div>
                    ) : isSearchingServer && matches.length === 0 ? (
                      <div className="rounded-2xl border border-[#E5D2F2] bg-[#F6EDFC] px-4 py-3 text-xs font-medium text-[#5B3570]">
                        Buscando en la lista de invitados...
                      </div>
                    ) : matches.length > 0 ? (
                      <div className="divide-y divide-[#EFE0F7] overflow-hidden rounded-2xl border border-[#E2CCE9] bg-white text-left">
                        {matches.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleSelectGuest(g)}
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#FDF2F8] cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-[#2B1B38]">
                                {g.name}
                              </div>
                              <div className="mt-0.5 text-xs text-[#6B587E]">
                                Invitado de {g.group}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 text-xs font-semibold ${
                                g.status === 'confirmed'
                                  ? 'text-[#1E7E52]'
                                  : g.status === 'declined'
                                    ? 'text-[#9F3A56]'
                                    : 'text-[#D64086]'
                              }`}
                            >
                              {g.status === 'confirmed'
                                ? 'Ya confirmó'
                                : g.status === 'declined'
                                  ? 'No asiste'
                                  : 'Seleccionar'}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : isPhoneStyleQuery && !anyPhonesLoaded ? (
                      <div className="rounded-2xl border border-[#F5D67B] bg-[#FFF8DC] p-4 text-sm text-[#5C4300]">
                        Aún no se han importado los números de teléfono de la hoja 2026. Por ahora busca escribiendo tu <strong className="font-semibold">nombre</strong> o usa el botón de abajo para registrarte.
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-[#E5D2F2] bg-[#F6EDFC] p-4 text-sm text-[#4B3261]">
                        No encontramos tu nombre o teléfono en la lista para &ldquo;{query}&rdquo;.
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleStartNewGuest}
                      className="inline-flex min-h-[40px] items-center justify-center gap-2 text-sm font-semibold text-[#7B4F93] hover:text-[#D64086] cursor-pointer"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Registrarme como nuevo invitado con este teléfono o nombre
                    </button>
                  </div>
                )}

                {query.trim().length === 0 && !hasActiveForm && (
                  <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#D8BEEB] bg-[#F5ECFB] px-4 py-4 text-center">
                    <p className="text-sm text-[#4B3261]">
                      Escribe arriba tu teléfono o nombre, o regístrate directamente si aún no estás en la lista.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartNewGuest}
                      className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#DFC7ED] bg-white px-4 py-2 text-xs font-semibold text-[#4B3261] hover:bg-[#FFF0F6] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Registro directo
                    </button>
                  </div>
                )}
              </div>

              {/* Confirmation Form */}
              {hasActiveForm && !savedReceipt && (
                <form onSubmit={handleSubmit} className="mt-6 border-t border-[#E8D7F2] pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#D64086]">
                        {selectedGuest ? `Invitado de ${selectedGuest.group}` : 'Nuevo registro'}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#2B1B38]">
                        {selectedGuest ? selectedGuest.name : 'Completa tus datos'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetLookup}
                      className="text-xs font-semibold text-[#6B587E] underline underline-offset-4 hover:text-[#2B1B38] cursor-pointer"
                    >
                      Cambiar invitado
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="text-center">
                      <label htmlFor="rsvp-name" className="block text-xs font-semibold text-[#4B3261]">
                        Tu nombre completo / Encargado
                      </label>
                      <input
                        id="rsvp-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Escribe tu nombre y apellido completo"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFC7ED] bg-white px-3.5 py-2 text-center text-sm text-[#2B1B38] focus:border-[#D64086] focus:outline-none"
                      />
                      <p className="mt-1.5 text-[11px] leading-snug text-[#6B587E]">
                        {selectedGuest && name.trim() !== selectedGuest.name && name.trim().length > 0 ? (
                          <span className="font-semibold text-[#156942]">
                            Nombre actualizado a &ldquo;{name.trim()}&rdquo;
                          </span>
                        ) : (
                          '¿Nos ayudas confirmando si tu nombre aparece incompleto o con algún apodo? Puedes actualizarlo directamente o compartirnos tu nombre completo para que podamos corregirlo. ¡Muchas gracias! 😊'
                        )}
                      </p>
                    </div>
                    <div className="text-center">
                      <label htmlFor="rsvp-phone" className="block text-xs font-semibold text-[#4B3261]">
                        Tu teléfono de WhatsApp
                      </label>
                      <div className="relative mt-1.5">
                        <Phone
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B4F93]"
                          aria-hidden="true"
                        />
                        <input
                          id="rsvp-phone"
                          type="tel"
                          inputMode="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Ej: 7687-4760"
                          className="min-h-[44px] w-full rounded-xl border border-[#DFC7ED] bg-white py-2 px-9 text-center font-mono text-sm text-[#2B1B38] focus:border-[#D64086] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <span className="block text-xs font-semibold text-[#4B3261]">
                      ¿Nos acompañarán en la fiesta?
                    </span>
                    <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-[#EFE2F8] p-1">
                      <button
                        type="button"
                        onClick={() => setStatus('confirmed')}
                        className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                          status === 'confirmed'
                            ? 'bg-white text-[#156942] shadow-sm'
                            : 'text-[#524063] hover:text-[#2B1B38]'
                        }`}
                      >
                        Sí, asistiremos
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus('declined')}
                        className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                          status === 'declined'
                            ? 'bg-white text-[#9F3A56] shadow-sm'
                            : 'text-[#524063] hover:text-[#2B1B38]'
                        }`}
                      >
                        No podremos asistir
                      </button>
                    </div>
                  </div>

                  {status === 'confirmed' && (
                    <div className="mt-5 space-y-3">
                      {selectedGuest && selectedGuest.unspecifiedKids > 0 && (
                        <div className="rounded-xl border border-[#FCE878] bg-[#FFF8DC] px-4 py-3 text-xs text-[#6B4E00]">
                          En tu invitación hay{' '}
                          <strong className="font-semibold">
                            {selectedGuest.unspecifiedKids} {selectedGuest.unspecifiedKids === 1 ? 'niño/a' : 'niños/as'}
                          </strong>{' '}
                          sin especificar. Por favor ajústalo abajo entre Niños y Niñas para preparar su recuerdo.
                        </div>
                      )}

                      <CountStepper
                        label="Adultos"
                        hint="Mayores de 12 años"
                        value={adults}
                        onChange={setAdults}
                        containerClass="border-[#DFC7ED] bg-[#F4EBFB]"
                        accentClass="text-[#6B3E8C]"
                      />
                      <CountStepper
                        label="Niños"
                        hint="Para dulceros y sorpresas de niño"
                        value={boys}
                        onChange={setBoys}
                        containerClass="border-[#BCE3FA] bg-[#E8F6FE]"
                        accentClass="text-[#1E6E9E]"
                      />
                      <CountStepper
                        label="Niñas"
                        hint="Para dulceros y sorpresas de niña"
                        value={girls}
                        onChange={setGirls}
                        containerClass="border-[#F7C3DA] bg-[#FFF0F6]"
                        accentClass="text-[#C22D74]"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FCE878] bg-[#FFF9E2] px-4 py-3 text-sm">
                        <span className="font-semibold text-[#5C4300]">Resumen de tu grupo:</span>
                        <span className="font-semibold text-[#2B1B38] tabular-nums">
                          {adults} {adults === 1 ? 'adulto' : 'adultos'} · {boys}{' '}
                          {boys === 1 ? 'niño' : 'niños'} · {girls}{' '}
                          {girls === 1 ? 'niña' : 'niñas'} ·{' '}
                          <span className="text-[#D64086]">
                            {previewTotal} {previewTotal === 1 ? 'persona' : 'personas'}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Optional birthday greeting */}
                  <div className="mt-4">
                    <label
                      htmlFor="rsvp-greeting"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#4B3261]"
                    >
                      <Heart className="h-3.5 w-3.5 text-[#D64086]" aria-hidden="true" />
                      Mensaje o felicitación para Fátima Belén (opcional)
                    </label>
                    <input
                      id="rsvp-greeting"
                      type="text"
                      value={greeting}
                      onChange={(e) => setGreeting(e.target.value)}
                      placeholder="Ej: ¡Feliz cumpleaños princesa, ahí estaremos!"
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#DFC7ED] bg-white px-3.5 py-2 text-sm text-[#2B1B38] placeholder:text-[#8A789D] focus:border-[#D64086] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="mt-4 text-sm font-medium text-[#B42348]">
                      {formError}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E8E5A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#177348] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E8E5A] cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Guardar y confirmar por WhatsApp ({WHATSAPP_DISPLAY})
                    </button>
                  </div>
                </form>
              )}

              {/* Confirmation Receipt */}
              {savedReceipt && (
                <div className="mt-6 border-t border-[#E8D7F2] pt-6">
                  <div className="rounded-2xl border border-[#A5DFC1] bg-[#EDFBF3] p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E8E5A] text-white">
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-bold text-[#145335]">
                          {savedReceipt.status === 'confirmed'
                            ? '¡Asistencia guardada con éxito!'
                            : 'Respuesta registrada'}
                        </h3>
                        <p className="mt-1 text-sm text-[#1D6442]">
                          {savedReceipt.status === 'confirmed'
                            ? `Confirmamos a ${savedReceipt.name} (${savedReceipt.phone}) con ${getGuestTotal(savedReceipt)} ${getGuestTotal(savedReceipt) === 1 ? 'persona' : 'personas'}: ${savedReceipt.adults} ${savedReceipt.adults === 1 ? 'adulto' : 'adultos'}, ${savedReceipt.boys} ${savedReceipt.boys === 1 ? 'niño' : 'niños'} y ${savedReceipt.girls} ${savedReceipt.girls === 1 ? 'niña' : 'niñas'}.`
                            : `Registramos que ${savedReceipt.name} (${savedReceipt.phone}) no podrá asistir.`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-[#CBEBD9] bg-white p-3.5 text-xs leading-relaxed text-[#2B1B38] whitespace-pre-line">
                      {buildWhatsAppConfirmationMessage(savedReceipt)}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <a
                        href={buildWhatsAppUrl(savedReceipt)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#177348] sm:w-auto"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Enviar al WhatsApp {WHATSAPP_DISPLAY}</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopyMessage}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFC7ED] bg-white px-4 py-2.5 text-sm font-medium text-[#4B3261] hover:bg-[#F7F2FB] sm:w-auto cursor-pointer"
                      >
                        {copiedMessage ? (
                          <>
                            <Check className="h-4 w-4 text-[#1E8E5A]" aria-hidden="true" />
                            Mensaje copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" aria-hidden="true" />
                            Copiar texto
                          </>
                        )}
                      </button>

                      {savedReceipt.status !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => setSavedReceipt(null)}
                          className="mx-auto text-xs font-semibold text-[#4B3261] underline underline-offset-4 hover:text-[#2B1B38] sm:ml-auto sm:mr-0 cursor-pointer"
                        >
                          Editar conteo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
