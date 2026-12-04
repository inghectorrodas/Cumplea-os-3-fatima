import {
  CalendarX,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  Lock,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PARTY_DECORATIONS } from '../data/decorations';
import {
  buildWhatsAppConfirmMessage,
  buildWhatsAppConfirmUrl,
  formatPhoneDisplay,
  getGuestKidsTotal,
  getGuestTotal,
  HOST_WHATSAPP_DISPLAY,
  normalizePhone,
  normalizeSearchText,
  phoneMatchesQuery,
} from '../data/initialGuests';
import { Guest } from '../types/guest';

interface RsvpSectionProps {
  guests: Guest[];
  onConfirmGuest: (updatedGuest: Guest, isNew: boolean) => void;
}

const CONFIRMED_LOCK_STORAGE_KEY = 'fatima_belen_3anos_confirmed_locks_v1';

// 1 día antes del cumpleaños (26 de diciembre de 2026 a las 00:00 hora El Salvador)
const RSVP_DEADLINE_MS = new Date('2026-12-26T00:00:00-06:00').getTime();

function loadConfirmedLocks(): Record<string, Guest> {
  try {
    const raw = localStorage.getItem(CONFIRMED_LOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveConfirmedLock(guest: Guest): void {
  try {
    const current = loadConfirmedLocks();
    current[`id:${guest.id}`] = guest;
    const normName = normalizeSearchText(guest.name);
    if (normName) {
      current[`name:${normName}`] = guest;
    }
    const parts = (guest.phone || '')
      .split(/[/,;|]+/)
      .map((p) => normalizePhone(p))
      .filter((d) => d.length >= 7);
    for (const digits of parts) {
      current[`phone:${digits}`] = guest;
    }
    localStorage.setItem(CONFIRMED_LOCK_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

interface CountStepperProps {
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
}: CountStepperProps) {
  return (
    <div
      className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${containerClass}`}
    >
      <div>
        <div className="text-sm font-semibold text-[#2B1B38]">{label}</div>
        <div className="text-xs text-[#5E4973]">{hint}</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          aria-label={`Disminuir ${label}`}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D9C2E8] bg-white text-[#2B1B38] transition-colors hover:bg-[#F5ECF9] disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span
          className={`w-7 text-center font-mono text-lg font-bold tabular-nums ${accentClass}`}
        >
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          aria-label={`Aumentar ${label}`}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D9C2E8] bg-white text-[#2B1B38] transition-colors hover:bg-[#F5ECF9] cursor-pointer"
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
  const [willAttend, setWillAttend] = useState<'confirmed' | 'declined'>(
    'confirmed'
  );

  const [formError, setFormError] = useState('');
  const [savedReceipt, setSavedReceipt] = useState<Guest | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [serverMatches, setServerMatches] = useState<Guest[] | null>(null);
  const [confirmedLocks, setConfirmedLocks] = useState<Record<string, Guest>>(
    loadConfirmedLocks
  );

  const isRsvpClosed = useMemo(() => Date.now() >= RSVP_DEADLINE_MS, []);

  // Overlay local confirmation state onto any guest record so confirmed status is NEVER lost
  const resolveConfirmedGuestState = useMemo(() => {
    return (candidate: Guest): Guest => {
      // 1. Check by ID in local guests prop
      const byId = guests.find((g) => g.id === candidate.id);
      if (byId && (byId.status === 'confirmed' || byId.status === 'declined')) {
        return byId;
      }

      // 2. Check by ID in confirmedLocks
      const lockById = confirmedLocks[`id:${candidate.id}`];
      if (
        lockById &&
        (lockById.status === 'confirmed' || lockById.status === 'declined')
      ) {
        return lockById;
      }

      // 3. Check by normalized phone number in local guests or confirmedLocks
      const phoneParts = (candidate.phone || '')
        .split(/[/,;|]+/)
        .map((p) => normalizePhone(p))
        .filter((d) => d.length >= 7);

      for (const digits of phoneParts) {
        const lockByPhone = confirmedLocks[`phone:${digits}`];
        if (
          lockByPhone &&
          (lockByPhone.status === 'confirmed' ||
            lockByPhone.status === 'declined')
        ) {
          return { ...candidate, ...lockByPhone, id: candidate.id };
        }
        const localByPhone = guests.find(
          (g) =>
            (g.status === 'confirmed' || g.status === 'declined') &&
            phoneMatchesQuery(g.phone, digits)
        );
        if (localByPhone) {
          return { ...candidate, ...localByPhone, id: candidate.id };
        }
      }

      // 4. Check by normalized name in confirmedLocks or local guests
      const normName = normalizeSearchText(candidate.name);
      if (normName) {
        const lockByName = confirmedLocks[`name:${normName}`];
        if (
          lockByName &&
          (lockByName.status === 'confirmed' ||
            lockByName.status === 'declined')
        ) {
          return { ...candidate, ...lockByName, id: candidate.id };
        }
        const localByName = guests.find(
          (g) =>
            (g.status === 'confirmed' || g.status === 'declined') &&
            normalizeSearchText(g.name) === normName
        );
        if (localByName) {
          return { ...candidate, ...localByName, id: candidate.id };
        }
      }

      return byId || candidate;
    };
  }, [guests, confirmedLocks]);

  useEffect(() => {
    const trimmed = query.trim();
    const norm = normalizeSearchText(trimmed);
    const digits = normalizePhone(trimmed);

    if (norm.length < 2 && digits.length < 2) {
      setServerMatches(null);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      fetch(`/api/guests/search?q=${encodeURIComponent(trimmed)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data && Array.isArray(data.matches)) {
            setServerMatches(data.matches);
          }
        })
        .catch(() => {
          if (active) setServerMatches(null);
        });
    }, 120);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const localMatches = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const norm = normalizeSearchText(trimmed);
    const digits = normalizePhone(trimmed);

    return guests
      .filter((g) => {
        const nameMatch =
          norm.length >= 2 && normalizeSearchText(g.name).includes(norm);
        const phoneMatch =
          digits.length >= 2 && phoneMatchesQuery(g.phone, digits);
        return nameMatch || phoneMatch;
      })
      .slice(0, 8);
  }, [guests, query]);

  const matches = useMemo(() => {
    const baseList =
      serverMatches !== null && serverMatches.length > 0
        ? serverMatches
        : localMatches;
    return baseList.map((g) => resolveConfirmedGuestState(g));
  }, [serverMatches, localMatches, resolveConfirmedGuestState]);

  const selectedGuest = useMemo(() => {
    if (!selectedId) return null;
    const found =
      guests.find((g) => g.id === selectedId) ||
      serverMatches?.find((g) => g.id === selectedId) ||
      null;
    return found ? resolveConfirmedGuestState(found) : null;
  }, [guests, serverMatches, selectedId, resolveConfirmedGuestState]);

  const handleSelectGuest = (guest: Guest) => {
    const resolved = resolveConfirmedGuestState(guest);
    setSelectedId(resolved.id);
    setIsRegisteringNew(false);
    setFormError('');

    // Si ya confirmó o declinó, bloquear inmediatamente y mostrar comprobante "Completamente confirmado"
    if (resolved.status === 'confirmed' || resolved.status === 'declined') {
      setSavedReceipt(resolved);
      return;
    }

    setSavedReceipt(null);
    setName(resolved.name);

    const queryDigits = normalizePhone(query);
    if (
      queryDigits.length >= 7 &&
      phoneMatchesQuery(resolved.phone, queryDigits)
    ) {
      setPhone(formatPhoneDisplay(queryDigits));
    } else if (resolved.phone.includes('/')) {
      setPhone(resolved.phone.split('/')[0].trim());
    } else {
      setPhone(resolved.phone);
    }

    setAdults(resolved.adults);
    setBoys(resolved.boys + resolved.unspecifiedKids);
    setGirls(resolved.girls);
    setGreeting('');
    setWillAttend('confirmed');
  };

  // Auto-seleccionar cuando el usuario escribe un teléfono de 8 dígitos exacto
  useEffect(() => {
    const digits = normalizePhone(query.trim());
    if (
      digits.length === 8 &&
      matches.length === 1 &&
      phoneMatchesQuery(matches[0].phone, digits) &&
      selectedId !== matches[0].id &&
      !isRegisteringNew
    ) {
      handleSelectGuest(matches[0]);
    }
  }, [query, matches, selectedId, isRegisteringNew]);

  const handleStartNewRegistration = () => {
    setSelectedId(null);
    setIsRegisteringNew(true);
    setSavedReceipt(null);
    setFormError('');

    const trimmed = query.trim();
    const digits = normalizePhone(trimmed);
    const looksLikePhone =
      digits.length >= 7 && /^[\d\s+()-]+$/.test(trimmed);

    setName(looksLikePhone ? '' : trimmed);
    setPhone(looksLikePhone ? formatPhoneDisplay(trimmed) : '');
    setAdults(1);
    setBoys(0);
    setGirls(0);
    setGreeting('');
    setWillAttend('confirmed');
  };

  const handleClearSelection = () => {
    setSelectedId(null);
    setIsRegisteringNew(false);
    setSavedReceipt(null);
    setFormError('');
  };

  // Para invitados en lista que tienen "unspecifiedKids" (niños sin especificar género),
  // permitir únicamente repartir ese cupo fijo entre Niños y Niñas sin alterar el total presupuestado.
  const budgetedKidsTotal = selectedGuest
    ? getGuestKidsTotal(selectedGuest)
    : boys + girls;

  const handleSplitUnspecifiedBoys = (nextBoys: number) => {
    if (!selectedGuest) return;
    const clampedBoys = Math.max(
      selectedGuest.boys,
      Math.min(budgetedKidsTotal - selectedGuest.girls, nextBoys)
    );
    const derivedGirls = Math.max(0, budgetedKidsTotal - clampedBoys);
    setBoys(clampedBoys);
    setGirls(derivedGirls);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (isRsvpClosed) {
      setFormError(
        'El periodo de confirmación cerró un día antes del cumpleaños (26 de diciembre).'
      );
      return;
    }

    const cleanName = name.trim();
    const cleanPhoneDigits = normalizePhone(phone);

    if (!cleanName) {
      setFormError('Por favor escribe tu nombre o el de tu familia.');
      return;
    }
    if (cleanPhoneDigits.length < 7) {
      setFormError(
        'Por favor ingresa tu número de teléfono (al menos 8 dígitos) para registrar tu confirmación.'
      );
      return;
    }

    // Verificar si ese número de teléfono ya pertenece a una invitación confirmada o en lista
    const existingByPhone = guests
      .map((g) => resolveConfirmedGuestState(g))
      .find(
        (g) =>
          g.id !== selectedGuest?.id &&
          phoneMatchesQuery(g.phone, cleanPhoneDigits)
      );

    if (existingByPhone) {
      if (
        existingByPhone.status === 'confirmed' ||
        existingByPhone.status === 'declined'
      ) {
        setSelectedId(existingByPhone.id);
        setIsRegisteringNew(false);
        setSavedReceipt(existingByPhone);
        return;
      }

      // Si estaba intentando registrarse como nuevo pero su teléfono ya está en la lista con presupuesto fijo:
      if (isRegisteringNew) {
        handleSelectGuest(existingByPhone);
        setFormError(
          `Este número de teléfono ya tiene una invitación asignada a "${existingByPhone.name}" con cupos presupuestados fijos. Confirma tu invitación aquí abajo.`
        );
        return;
      }
    }

    // Si es un invitado de la lista y ya estaba confirmado/declinado, mostrar el comprobante bloqueado
    if (
      selectedGuest &&
      (selectedGuest.status === 'confirmed' ||
        selectedGuest.status === 'declined')
    ) {
      setSavedReceipt(selectedGuest);
      return;
    }

    // Respetar estrictamente la cantidad fija presupuestada por invitación
    const finalAdults = selectedGuest ? selectedGuest.adults : adults;
    const finalBoys = selectedGuest
      ? selectedGuest.unspecifiedKids > 0
        ? boys
        : selectedGuest.boys
      : boys;
    const finalGirls = selectedGuest
      ? selectedGuest.unspecifiedKids > 0
        ? girls
        : selectedGuest.girls
      : girls;

    const totalPeople = finalAdults + finalBoys + finalGirls;
    if (willAttend === 'confirmed' && totalPeople <= 0) {
      setFormError('Indica al menos 1 asistente para confirmar.');
      return;
    }

    const formattedInputPhone = formatPhoneDisplay(phone);
    let mergedPhone = formattedInputPhone;
    if (selectedGuest && selectedGuest.phone) {
      if (phoneMatchesQuery(selectedGuest.phone, cleanPhoneDigits)) {
        mergedPhone = selectedGuest.phone;
      } else {
        mergedPhone = `${formattedInputPhone} / ${selectedGuest.phone}`;
      }
    }

    const updatedGuest: Guest = selectedGuest
      ? {
          ...selectedGuest,
          name: cleanName,
          phone: mergedPhone,
          adults: finalAdults,
          boys: finalBoys,
          girls: finalGirls,
          unspecifiedKids: 0,
          status: willAttend,
          notes: greeting.trim() || selectedGuest.notes,
          confirmedAt: new Date().toISOString(),
        }
      : {
          id: `rsvp-${Date.now()}`,
          group: 'REGISTRO WEB',
          orderNumber: `${guests.length + 1}`,
          name: cleanName,
          phone: formattedInputPhone,
          adults: willAttend === 'confirmed' ? adults : 0,
          boys: willAttend === 'confirmed' ? boys : 0,
          girls: willAttend === 'confirmed' ? girls : 0,
          unspecifiedKids: 0,
          status: willAttend,
          notes: greeting.trim() || 'Registrado desde la invitación web',
          confirmedAt: new Date().toISOString(),
        };

    // Guardar bloqueo inmediato por ID, teléfono y nombre
    saveConfirmedLock(updatedGuest);
    setConfirmedLocks(loadConfirmedLocks());

    onConfirmGuest(updatedGuest, !selectedGuest);
    setSelectedId(updatedGuest.id);
    setIsRegisteringNew(false);
    setSavedReceipt(updatedGuest);
  };

  const handleCopyMessage = async () => {
    if (!savedReceipt) return;
    const text = buildWhatsAppConfirmMessage(savedReceipt);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      setCopiedMsg(false);
    }
  };

  const isFormOpen = Boolean(selectedGuest || isRegisteringNew);
  const totalInForm = selectedGuest
    ? getGuestTotal(selectedGuest)
    : adults + boys + girls;

  return (
    <section
      id="confirmar"
      className="relative overflow-hidden border-t border-white/15 bg-gradient-to-b from-[#653B7D] via-[#74488C] to-[#5E3577] py-14 sm:py-20"
    >
      <img
        src={PARTY_DECORATIONS.balloonBlush}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-8 left-2 w-12 opacity-90 sm:left-8 sm:w-20"
      />
      <img
        src={PARTY_DECORATIONS.balloonYellow}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-2 w-12 opacity-90 sm:right-8 sm:w-20"
      />
      <img
        src={PARTY_DECORATIONS.cloudLeft}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 left-2 w-16 opacity-75 sm:w-28"
      />
      <img
        src={PARTY_DECORATIONS.starsLilacGreen}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 right-4 w-14 opacity-85 sm:w-20"
      />

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border-2 border-[#F49AC1]/65 bg-[#FFF9FD] p-6 text-[#2B1B38] shadow-xl sm:p-10">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE3F0] px-3.5 py-1 text-xs font-bold tracking-wide text-[#C22D74]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Confirmación de Asistencia
            </span>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-[#2B1B38] sm:text-3xl">
              Confirma tu lugar en la fiesta
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#4B3261] sm:text-base">
              Busca tu invitación escribiendo tu{' '}
              <strong className="font-semibold text-[#2B1B38]">
                número de teléfono
              </strong>{' '}
              o tu{' '}
              <strong className="font-semibold text-[#2B1B38]">nombre</strong>{' '}
              para confirmar tu asistencia y enviar tu confirmación al WhatsApp{' '}
              <strong className="font-semibold text-[#2B1B38] tabular-nums">
                {HOST_WHATSAPP_DISPLAY}
              </strong>
              .
            </p>
          </div>

          {isRsvpClosed && (
            <div className="mt-6 rounded-2xl border-2 border-[#F5C2D7] bg-[#FFF0F6] p-5 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#D64086] text-white">
                <CalendarX className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display mt-3 text-lg font-bold text-[#2B1B38]">
                Confirmaciones cerradas (1 día antes del cumpleaños)
              </h3>
              <p className="mt-1 text-sm text-[#524063]">
                El registro de confirmaciones se deshabilitó automáticamente el
                26 de diciembre para preparar los platos y las bolsas de regalo
                del cumpleaños #3 de Fátima Belén.
              </p>
            </div>
          )}

          {/* Buscador por teléfono o nombre */}
          <div className="mt-6">
            <label
              htmlFor="guest-search"
              className="block text-center text-xs font-semibold uppercase tracking-wider text-[#5B3570]"
            >
              1. Busca por tu número de teléfono o tu nombre
            </label>
            <div className="relative mt-2">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B4F93]"
                aria-hidden="true"
              />
              <input
                id="guest-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                }}
                placeholder="Escribe tu teléfono (ej. 7886-3942) o tu nombre..."
                className="min-h-[46px] w-full rounded-xl border border-[#DFC7ED] bg-white py-2.5 px-10 text-center text-sm text-[#2B1B38] placeholder:text-[#8A789D] focus:border-[#D64086] focus:outline-none"
              />
            </div>

            {query.trim().length >= 2 && (
              <div className="mt-3 space-y-2">
                {matches.length > 0 ? (
                  <div className="divide-y divide-[#EFE4F7] overflow-hidden rounded-2xl border border-[#DFC7ED] bg-white">
                    {matches.map((g) => {
                      const total = getGuestTotal(g);
                      const isSelected =
                        selectedId === g.id || savedReceipt?.id === g.id;
                      const isConfirmed = g.status === 'confirmed';
                      const isDeclined = g.status === 'declined';

                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGuest(g)}
                          className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#FCE8F2]'
                              : 'hover:bg-[#FAF5FD]'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#2B1B38]">
                                {g.name}
                              </span>
                              {isConfirmed && (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-[#A5DFC1] bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-bold text-[#145335]">
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 text-[#1E8E5A]"
                                    aria-hidden="true"
                                  />
                                  Completamente confirmado
                                </span>
                              )}
                              {isDeclined && (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-[#F5C2D1] bg-[#FCEBF0] px-2.5 py-0.5 text-[11px] font-bold text-[#9F3A56]">
                                  Respuesta registrada · No asistirá
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#6B587E] tabular-nums">
                              <span className="rounded-md bg-[#F4EBFB] px-2 py-0.5 font-semibold text-[#6B3E8C]">
                                {g.adults}{' '}
                                {g.adults === 1 ? 'adulto' : 'adultos'}
                              </span>
                              {g.boys > 0 && (
                                <span className="rounded-md bg-[#E8F6FE] px-2 py-0.5 font-semibold text-[#1E6E9E]">
                                  {g.boys} {g.boys === 1 ? 'niño' : 'niños'}
                                </span>
                              )}
                              {g.girls > 0 && (
                                <span className="rounded-md bg-[#FFF0F6] px-2 py-0.5 font-semibold text-[#C22D74]">
                                  {g.girls} {g.girls === 1 ? 'niña' : 'niñas'}
                                </span>
                              )}
                              {g.unspecifiedKids > 0 && (
                                <span className="rounded-md bg-[#FFF8DC] px-2 py-0.5 font-semibold text-[#8F6500]">
                                  {g.unspecifiedKids}{' '}
                                  {g.unspecifiedKids === 1
                                    ? 'niño/a'
                                    : 'niños/as'}
                                </span>
                              )}
                              <span className="font-semibold text-[#2B1B38]">
                                · Total: {total}{' '}
                                {total === 1 ? 'persona' : 'personas'}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold shrink-0 ${
                              isConfirmed
                                ? 'bg-[#1E8E5A] text-white'
                                : isDeclined
                                  ? 'bg-[#9F3A56] text-white'
                                  : 'bg-[#F3E8FA] text-[#6B3E8C]'
                            }`}
                          >
                            {isConfirmed
                              ? 'Ver confirmación'
                              : isDeclined
                                ? 'Ver respuesta'
                                : 'Seleccionar'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  !isRsvpClosed && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D3F2] bg-[#FAF5FD] px-4 py-3 text-sm">
                      <span className="text-[#4B3261]">
                        ¿No aparece tu teléfono o nombre con{' '}
                        <strong className="font-semibold text-[#2B1B38]">
                          "{query.trim()}"
                        </strong>
                        ?
                      </span>
                      <button
                        type="button"
                        onClick={handleStartNewRegistration}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D64086] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BE3173] cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Registrar otro teléfono y nombre
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

            {!isFormOpen && !savedReceipt && !isRsvpClosed && (
              <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#EFE2F8] bg-[#FAF4FE] px-4 py-3.5 text-center sm:flex-row sm:text-left">
                <p className="text-xs text-[#524063]">
                  Escribe arriba tu número de teléfono para cargar tu invitación
                  con tus cupos reservados, o registra otro número de teléfono
                  con otro nombre si aún no estás en la lista.
                </p>
                <button
                  type="button"
                  onClick={handleStartNewRegistration}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#DFC7ED] bg-white px-4 py-2 text-xs font-semibold text-[#4B3261] hover:bg-[#FFF0F6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Registrar otro teléfono
                </button>
              </div>
            )}
          </div>

          {/* COMPROBANTE BLOQUEADO: COMPLETAMENTE CONFIRMADO / RESPUESTA REGISTRADA */}
          {savedReceipt && (
            <div className="mt-6 border-t border-[#E8D7F2] pt-6">
              <div
                className={`rounded-3xl border-2 p-5 sm:p-6 ${
                  savedReceipt.status === 'confirmed'
                    ? 'border-[#1E8E5A] bg-[#EDFBF3]'
                    : 'border-[#E6A8BC] bg-[#FFF5F8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-2xs ${
                      savedReceipt.status === 'confirmed'
                        ? 'bg-[#1E8E5A] text-white'
                        : 'bg-[#9F3A56] text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {savedReceipt.status === 'confirmed'
                      ? 'Completamente confirmado'
                      : 'Respuesta registrada · No asistirá'}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#524063] ring-1 ring-black/10">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Cupos fijos bloqueados
                  </span>
                </div>

                <div className="mt-4 flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs ${
                      savedReceipt.status === 'confirmed'
                        ? 'bg-[#1E8E5A]'
                        : 'bg-[#9F3A56]'
                    }`}
                  >
                    {savedReceipt.status === 'confirmed' ? (
                      <UserCheck className="h-6 w-6" aria-hidden="true" />
                    ) : (
                      <Heart className="h-6 w-6" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3
                      className={`font-display text-xl font-extrabold ${
                        savedReceipt.status === 'confirmed'
                          ? 'text-[#145335]'
                          : 'text-[#7D2239]'
                      }`}
                    >
                      {savedReceipt.status === 'confirmed'
                        ? '¡Muchas gracias por confirmar tu asistencia!'
                        : '¡Muchas gracias por avisarnos!'}
                    </h3>
                    <p
                      className={`mt-1 text-sm leading-relaxed ${
                        savedReceipt.status === 'confirmed'
                          ? 'text-[#1D6442]'
                          : 'text-[#7D2239]'
                      }`}
                    >
                      {savedReceipt.status === 'confirmed'
                        ? `La invitación de ${savedReceipt.name} (${savedReceipt.phone}) ya se encuentra completamente confirmada para el cumpleaños #3 de Fátima Belén.`
                        : `Registramos que ${savedReceipt.name} (${savedReceipt.phone}) no podrá acompañarnos en esta ocasión. ¡Agradecemos mucho tu cariño para Fátima Belén! 💕`}
                    </p>
                  </div>
                </div>

                {savedReceipt.status === 'confirmed' && (
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-2xl border border-[#C8A8E4] bg-[#F4EBFB] p-3 text-center">
                      <div className="text-[11px] font-bold text-[#6B3E8C]">
                        Adultos
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-extrabold text-[#6B3E8C]">
                        {savedReceipt.adults}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#8CD3F5] bg-[#E8F6FE] p-3 text-center">
                      <div className="text-[11px] font-bold text-[#1E6E9E]">
                        Niños
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-extrabold text-[#1E6E9E]">
                        {savedReceipt.boys}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#F49AC1] bg-[#FFF0F6] p-3 text-center">
                      <div className="text-[11px] font-bold text-[#C22D74]">
                        Niñas
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-extrabold text-[#C22D74]">
                        {savedReceipt.girls}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#A5DFC1] bg-white p-3 text-center">
                      <div className="text-[11px] font-bold text-[#145335]">
                        Total Asistentes
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-extrabold text-[#145335]">
                        {getGuestTotal(savedReceipt)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-4 rounded-xl border border-[#CBEBD9] bg-white p-3.5 text-xs leading-relaxed text-[#2B1B38] whitespace-pre-line">
                  {buildWhatsAppConfirmMessage(savedReceipt)}
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#285E43]">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Esta invitación ya fue confirmada con el número de teléfono
                  registrado y la cantidad de asistentes permanece fija.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={buildWhatsAppConfirmUrl(savedReceipt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#177348] sm:w-auto"
                  >
                    <MessageCircle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Enviar al WhatsApp {HOST_WHATSAPP_DISPLAY}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFC7ED] bg-white px-4 py-2.5 text-sm font-medium text-[#4B3261] hover:bg-[#F7F2FB] sm:w-auto cursor-pointer"
                  >
                    {copiedMsg ? (
                      <>
                        <Check
                          className="h-4 w-4 text-[#1E8E5A]"
                          aria-hidden="true"
                        />
                        Mensaje copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copiar texto
                      </>
                    )}
                  </button>

                  {!isRsvpClosed && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        handleStartNewRegistration();
                      }}
                      className="mx-auto text-xs font-semibold text-[#4B3261] underline underline-offset-4 hover:text-[#2B1B38] sm:ml-auto sm:mr-0 cursor-pointer"
                    >
                      Registrar otro teléfono con otro nombre
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* FORMULARIO DE CONFIRMACIÓN (Solo para invitaciones pendientes y antes del día previo al cumpleaños) */}
          {isFormOpen && !savedReceipt && !isRsvpClosed && (
            <form
              onSubmit={handleSubmit}
              className="mt-6 border-t border-[#E8D7F2] pt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#D64086]">
                    {selectedGuest
                      ? `Invitado de ${selectedGuest.group} · Cupos presupuestados`
                      : 'Registro con nuevo número de teléfono y nombre'}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#2B1B38]">
                    {selectedGuest
                      ? selectedGuest.name
                      : 'Completa tus datos'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-xs font-semibold text-[#6B587E] underline underline-offset-4 hover:text-[#2B1B38] cursor-pointer"
                >
                  Cambiar invitado
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="text-center">
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
                    Tu nombre completo / Familia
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
                    {selectedGuest &&
                    name.trim() !== selectedGuest.name &&
                    name.trim().length > 0 ? (
                      <span className="font-semibold text-[#156942]">
                        Nombre actualizado a “{name.trim()}”
                      </span>
                    ) : (
                      '¿Tu nombre aparece con apodo o incompleto? Puedes escribir tu nombre completo aquí arriba.'
                    )}
                  </p>
                </div>

                <div className="text-center">
                  <label
                    htmlFor="rsvp-phone"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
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
                    onClick={() => setWillAttend('confirmed')}
                    className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                      willAttend === 'confirmed'
                        ? 'bg-white text-[#156942] shadow-sm'
                        : 'text-[#524063] hover:text-[#2B1B38]'
                    }`}
                  >
                    Sí, asistiremos
                  </button>
                  <button
                    type="button"
                    onClick={() => setWillAttend('declined')}
                    className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                      willAttend === 'declined'
                        ? 'bg-white text-[#9F3A56] shadow-sm'
                        : 'text-[#524063] hover:text-[#2B1B38]'
                    }`}
                  >
                    No podremos asistir
                  </button>
                </div>
              </div>

              {willAttend === 'confirmed' && (
                <div className="mt-5 space-y-3">
                  {selectedGuest ? (
                    /* INVITADO EN LISTA: Cupos fijos según presupuesto por invitación */
                    <div className="rounded-2xl border-2 border-[#DFC7ED] bg-[#FAF5FD] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#5B3570]">
                          Cupos presupuestados en tu invitación (Fijos)
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFE2F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B3E8C]">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Cantidad fija por invitación
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2.5">
                        <div className="rounded-2xl border-2 border-[#C8A8E4] bg-[#F4EBFB] p-3 text-center">
                          <div className="text-xs font-bold text-[#6B3E8C]">
                            Adultos
                          </div>
                          <div className="mt-1 font-mono text-2xl font-extrabold text-[#6B3E8C] tabular-nums">
                            {selectedGuest.adults}
                          </div>
                          <div className="text-[10px] font-medium text-[#5E3A7A]">
                            Cupo fijo
                          </div>
                        </div>

                        <div className="rounded-2xl border-2 border-[#8CD3F5] bg-[#E8F6FE] p-3 text-center">
                          <div className="text-xs font-bold text-[#1E6E9E]">
                            Niños
                          </div>
                          <div className="mt-1 font-mono text-2xl font-extrabold text-[#1E6E9E] tabular-nums">
                            {selectedGuest.unspecifiedKids > 0
                              ? boys
                              : selectedGuest.boys}
                          </div>
                          <div className="text-[10px] font-medium text-[#2A5E7E]">
                            {selectedGuest.unspecifiedKids > 0
                              ? 'Bolsa niño'
                              : 'Cupo fijo'}
                          </div>
                        </div>

                        <div className="rounded-2xl border-2 border-[#F49AC1] bg-[#FFF0F6] p-3 text-center">
                          <div className="text-xs font-bold text-[#C22D74]">
                            Niñas
                          </div>
                          <div className="mt-1 font-mono text-2xl font-extrabold text-[#C22D74] tabular-nums">
                            {selectedGuest.unspecifiedKids > 0
                              ? girls
                              : selectedGuest.girls}
                          </div>
                          <div className="text-[10px] font-medium text-[#7E3459]">
                            {selectedGuest.unspecifiedKids > 0
                              ? 'Bolsa niña'
                              : 'Cupo fijo'}
                          </div>
                        </div>
                      </div>

                      {selectedGuest.unspecifiedKids > 0 && (
                        <div className="mt-3 rounded-xl border border-[#FCE878] bg-[#FFF8DC] p-3 text-xs text-[#6B4E00]">
                          <p className="font-semibold">
                            Tu invitación incluye {budgetedKidsTotal}{' '}
                            {budgetedKidsTotal === 1
                              ? 'cupo infantil fijo'
                              : 'cupos infantiles fijos'}
                            . Indica cómo distribuirlos entre Niños y Niñas para
                            su bolsa de regalo:
                          </p>
                          <div className="mt-2 flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleSplitUnspecifiedBoys(boys - 1)
                              }
                              className="rounded-lg border border-[#D4BBE8] bg-white px-3 py-1 font-bold text-[#1E6E9E] cursor-pointer"
                            >
                              + Niña
                            </button>
                            <span className="font-mono font-bold text-[#2B1B38]">
                              {boys} {boys === 1 ? 'Niño' : 'Niños'} · {girls}{' '}
                              {girls === 1 ? 'Niña' : 'Niñas'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleSplitUnspecifiedBoys(boys + 1)
                              }
                              className="rounded-lg border border-[#D4BBE8] bg-white px-3 py-1 font-bold text-[#1E6E9E] cursor-pointer"
                            >
                              + Niño
                            </button>
                          </div>
                        </div>
                      )}

                      <p className="mt-3 text-center text-[11px] text-[#5E4973]">
                        La cantidad de adultos, niños y niñas ya está
                        presupuestada para tu invitación ({totalInForm}{' '}
                        {totalInForm === 1 ? 'asistente' : 'asistentes'} en
                        total).
                      </p>
                    </div>
                  ) : (
                    /* REGISTRO CON NUEVO TELÉFONO Y OTRO NOMBRE */
                    <>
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
                        hint="Para dulceros y bolsas de regalo de niño"
                        value={boys}
                        onChange={setBoys}
                        containerClass="border-[#BCE3FA] bg-[#E8F6FE]"
                        accentClass="text-[#1E6E9E]"
                      />
                      <CountStepper
                        label="Niñas"
                        hint="Para dulceros y bolsas de regalo de niña"
                        value={girls}
                        onChange={setGirls}
                        containerClass="border-[#F7C3DA] bg-[#FFF0F6]"
                        accentClass="text-[#C22D74]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FCE878] bg-[#FFF9E2] px-4 py-3 text-sm">
                        <span className="font-semibold text-[#5C4300]">
                          Resumen de tu grupo:
                        </span>
                        <span className="font-semibold text-[#2B1B38] tabular-nums">
                          {adults} {adults === 1 ? 'adulto' : 'adultos'} ·{' '}
                          {boys} {boys === 1 ? 'niño' : 'niños'} · {girls}{' '}
                          {girls === 1 ? 'niña' : 'niñas'} ·{' '}
                          <span className="text-[#D64086]">
                            {totalInForm}{' '}
                            {totalInForm === 1 ? 'persona' : 'personas'}
                          </span>
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="mt-4">
                <label
                  htmlFor="rsvp-greeting"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#4B3261]"
                >
                  <Heart
                    className="h-3.5 w-3.5 text-[#D64086]"
                    aria-hidden="true"
                  />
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
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-[#F5C2D1] bg-[#FFF0F4] px-3.5 py-2.5 text-xs font-semibold text-[#B42348]"
                >
                  {formError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E8E5A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#177348] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E8E5A] cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Guardar y dejar completamente confirmado ({HOST_WHATSAPP_DISPLAY})
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
