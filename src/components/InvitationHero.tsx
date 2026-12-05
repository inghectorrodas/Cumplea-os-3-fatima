import {
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  Maximize2,
  MapPin,
  MessageCircle,
  PartyPopper,
  Play,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PARTY_DECORATIONS } from '../data/decorations';
import {
  buildGoogleCalendarEventUrl,
  EVENT_INFO,
  HOST_WHATSAPP_DISPLAY,
} from '../data/initialGuests';

interface InvitationHeroProps {
  onStartRsvp: () => void;
  onOpenPoster: () => void;
  onReplayIntro: () => void;
}

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotate: number;
  driftX: number;
  driftY: number;
}

const TARGET_DATE_MS = new Date('2026-12-27T14:00:00-06:00').getTime();
const CONFETTI_COLORS = [
  '#F49AC1',
  '#FCE878',
  '#8CD3F5',
  '#F9916B',
  '#B3DF67',
  '#FFFFFF',
];

function getTimeLeft() {
  const diff = TARGET_DATE_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPartyDay: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isPartyDay: false,
  };
}

const GALLERY_PHOTOS = [
  {
    id: 'snow-white',
    label: 'Blancanieves',
    src: EVENT_INFO.photoSnowWhiteUrl,
    alt: 'Fátima Belén sonriendo con su vestido de Blancanieves y lazo rojo',
    caption: 'Fátima Belén · Lista para celebrar sus 3 añitos',
    imgClass: 'h-full w-full object-cover object-[50%_20%]',
    bgClass: 'bg-[#EADDF5]',
  },
  {
    id: 'pink-box',
    label: 'Caja Rosa',
    src: EVENT_INFO.photoPinkBoxUrl,
    alt: 'Fátima Belén sosteniendo un globo dorado dentro de una caja rosa',
    caption: 'Con su globo dorado · ¡Ya casi cumple 3!',
    imgClass: 'h-full w-full scale-[1.52] object-cover object-center',
    bgClass: 'bg-[#F9D5E6]',
  },
  {
    id: 'poster',
    label: 'Tarjeta',
    src: EVENT_INFO.posterUrl,
    alt: 'Arte oficial de la invitación de Fátima Belén cumple 3 años',
    caption: 'Invitación ilustrada · 27 de diciembre, 2:00 PM',
    imgClass: 'h-full w-full object-contain bg-[#7B4F93]',
    bgClass: 'bg-[#7B4F93]',
  },
];

const FLOATING_BALLOONS = [
  {
    id: 'b-coral',
    src: PARTY_DECORATIONS.balloonCoral,
    positionClass: 'left-1.5 top-2 sm:left-4 sm:top-3 xl:left-[2%] xl:top-[8%]',
    sizeClass: 'w-9 sm:w-14 xl:w-20',
    delay: 0,
  },
  {
    id: 'b-yellow',
    src: PARTY_DECORATIONS.balloonYellow,
    positionClass:
      'right-1.5 top-2 sm:right-4 sm:top-4 xl:right-[2%] xl:top-[6%]',
    sizeClass: 'w-9 sm:w-14 xl:w-20',
    delay: 0.4,
  },
  {
    id: 'b-rose',
    src: PARTY_DECORATIONS.balloonRose,
    positionClass:
      'left-1 bottom-3 sm:left-3 sm:bottom-5 xl:left-[1.5%] xl:bottom-[10%]',
    sizeClass: 'w-8 sm:w-13 xl:w-18',
    delay: 0.8,
  },
  {
    id: 'b-green',
    src: PARTY_DECORATIONS.balloonGreen,
    positionClass:
      'right-1 bottom-3 sm:right-3 sm:bottom-5 xl:right-[2%] xl:bottom-[10%]',
    sizeClass: 'w-9 sm:w-14 xl:w-20',
    delay: 1.1,
  },
];

export function InvitationHero({
  onStartRsvp,
  onOpenPoster,
  onReplayIntro,
}: InvitationHeroProps) {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const nextIdRef = useRef(1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(getTimeLeft());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const spawnConfetti = useCallback(
    (originX = 50, originY = 50, count = 22) => {
      const pieces: ConfettiPiece[] = Array.from({ length: count }, (_, idx) => {
        const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.4;
        const speed = 60 + Math.random() * 130;
        return {
          id: nextIdRef.current++,
          x: originX,
          y: originY,
          color:
            CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          size: 7 + Math.floor(Math.random() * 7),
          rotate: Math.floor(Math.random() * 360),
          driftX: Math.cos(angle) * speed,
          driftY: Math.sin(angle) * speed - 35,
        };
      });

      setConfetti((prev) => [...prev, ...pieces]);
      window.setTimeout(() => {
        const removeIds = new Set(pieces.map((p) => p.id));
        setConfetti((prev) => prev.filter((p) => !removeIds.has(p.id)));
      }, 1100);
    },
    []
  );

  const activePhoto = GALLERY_PHOTOS[activePhotoIndex];

  return (
    <section
      id="invitacion"
      className="relative overflow-hidden bg-gradient-to-b from-[#6B3F85] via-[#7B4F93] to-[#653B7D] pt-6 pb-14 text-white sm:pt-10 sm:pb-20"
    >
      <img
        src={PARTY_DECORATIONS.hangingStars}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 w-16 opacity-90 sm:left-10 sm:w-28"
      />
      <img
        src={PARTY_DECORATIONS.rainbowKawaii}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-2 w-20 opacity-95 sm:top-2 sm:right-10 sm:w-36"
      />
      <img
        src={PARTY_DECORATIONS.cloudLeft}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-28 left-1 w-16 opacity-80 sm:w-28"
      />
      <img
        src={PARTY_DECORATIONS.cloudRight}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 right-1 w-20 opacity-80 sm:w-32"
      />
      <img
        src={PARTY_DECORATIONS.starsLilacGreen}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-[44%] w-12 opacity-90 sm:w-16"
      />
      <img
        src={PARTY_DECORATIONS.starsBlueOrange}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[46%] w-12 opacity-90 sm:w-16"
      />

      {FLOATING_BALLOONS.map((b) => (
        <motion.button
          key={b.id}
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const xPct =
              ((rect.left + rect.width / 2) / window.innerWidth) * 100;
            const yPct =
              ((rect.top + rect.height / 2) / window.innerHeight) * 100;
            spawnConfetti(xPct, yPct, 18);
          }}
          aria-label="Lanzar confeti de celebración"
          animate={{ y: [0, -10, 0], rotate: [-2, 2, -2] }}
          transition={{
            duration: 4.2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: b.delay,
          }}
          whileTap={{ scale: 1.2 }}
          className={`absolute z-20 cursor-pointer select-none focus:outline-none ${b.positionClass} ${b.sizeClass}`}
        >
          <img
            src={b.src}
            alt=""
            className="h-auto w-full drop-shadow-md transition-transform hover:scale-110"
          />
        </motion.button>
      ))}

      <div
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        aria-hidden="true"
      >
        {confetti.map((piece) => (
          <motion.span
            key={piece.id}
            initial={{
              left: `${piece.x}%`,
              top: `${piece.y}%`,
              opacity: 1,
              scale: 1,
              rotate: 0,
            }}
            animate={{
              x: piece.driftX,
              y: piece.driftY,
              opacity: 0,
              scale: 0.4,
              rotate: piece.rotate,
            }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.color,
            }}
            className="absolute rounded-xs shadow-xs"
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col justify-between rounded-[2rem] border-2 border-[#F49AC1]/60 bg-[#FFF9FD]/95 p-6 text-[#2B1B38] shadow-xl sm:p-8 lg:col-span-7">
            <div className="text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE3F0] px-3.5 py-1 text-xs font-bold tracking-wide text-[#C22D74]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  ¡Estás invitado a celebrar!
                </span>
              </div>

              <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight text-[#2B1B38] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
                {EVENT_INFO.honoree} cumple{' '}
                <span className="text-[#D64086]">3 años</span>
              </h1>

              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B3261] sm:text-lg">
                Queremos compartir contigo una tarde llena de alegría, pastel,
                piñata y sonrisas para celebrar los tres añitos de nuestra
                princesa.
              </p>

              <div className="mt-6">
                <div className="text-center text-xs font-semibold text-[#6B587E]">
                  {timeLeft.isPartyDay
                    ? '¡Hoy es el gran día!'
                    : 'Falta muy poco para celebrar:'}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-3">
                  <div className="rounded-2xl border border-[#F49AC1]/50 bg-[#FFEBF4] px-1 py-2 text-center sm:px-2 sm:py-2.5">
                    <div className="font-mono text-xl font-semibold text-[#B4236B] tabular-nums sm:text-2xl">
                      {String(timeLeft.days).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-semibold text-[#7E3459] sm:text-[11px]">
                      Días
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#8CD3F5]/60 bg-[#E8F6FE] px-1 py-2 text-center sm:px-2 sm:py-2.5">
                    <div className="font-mono text-xl font-semibold text-[#1E6E9E] tabular-nums sm:text-2xl">
                      {String(timeLeft.hours).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-semibold text-[#2A5E7E] sm:text-[11px]">
                      Horas
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#FCE878] bg-[#FFF8DC] px-1 py-2 text-center sm:px-2 sm:py-2.5">
                    <div className="font-mono text-xl font-semibold text-[#946800] tabular-nums sm:text-2xl">
                      {String(timeLeft.minutes).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-semibold text-[#7A590C] sm:text-[11px]">
                      Minutos
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#D4BBE8] bg-[#F2E9FB] px-1 py-2 text-center sm:px-2 sm:py-2.5">
                    <div className="font-mono text-xl font-semibold text-[#6B3E8C] tabular-nums sm:text-2xl">
                      {String(timeLeft.seconds).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-semibold text-[#5E3A7A] sm:text-[11px]">
                      Segundos
                    </div>
                  </div>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-3.5 border-t border-[#E6D6F2] pt-5 sm:grid-cols-2">
                <a
                  href={buildGoogleCalendarEventUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2 rounded-2xl bg-[#F4EBFB]/80 p-3.5 text-center transition-colors hover:bg-[#EADBF7] cursor-pointer"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B4F93] text-white transition-transform group-hover:scale-105">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#6B587E]">Fecha</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#2B1B38]">
                      {EVENT_INFO.dateLabel}
                    </dd>
                    <span className="mt-2 inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#6B3E8C] ring-1 ring-[#D4BBE8] transition-colors group-hover:bg-white">
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Agendar en calendario
                    </span>
                  </div>
                </a>

                <div className="flex flex-col items-center gap-2 rounded-2xl bg-[#E9F6FE]/90 p-3.5 text-center">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2881B3] text-white">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#3D657E]">Hora</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#17394D]">
                      {EVENT_INFO.timeLabel}
                    </dd>
                  </div>
                </div>

                <a
                  href={EVENT_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2 rounded-2xl bg-[#FFEFF6]/90 p-3.5 text-center transition-colors hover:bg-[#FFE3F0] sm:col-span-2 cursor-pointer"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D64086] text-white transition-transform group-hover:scale-105">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#7D3A5B]">Lugar</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#2B1B38]">
                      {EVENT_INFO.locationDetail}
                    </dd>
                    <span className="mt-2 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg bg-white/90 px-3 py-1 text-xs font-semibold text-[#B4236B] ring-1 ring-[#F49AC1]/70 transition-colors group-hover:bg-white group-hover:text-[#8E1852]">
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Ver ubicación en Google Maps
                    </span>
                  </div>
                </a>
              </dl>
            </div>

            <div className="mt-7 flex flex-col items-center gap-3 border-t border-[#E6D6F2] pt-5">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onStartRsvp}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D64086] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#BE3173] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64086] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Confirmar mi asistencia
                </button>
                <button
                  type="button"
                  onClick={() => spawnConfetti(42, 65, 28)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5C9EE] bg-[#F6ECFC] px-4 py-2.5 text-sm font-semibold text-[#663982] transition-colors hover:bg-[#EDE0F9] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PartyPopper className="h-4 w-4" aria-hidden="true" />
                  ¡Celebrar!
                </button>
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#BCE3FA] bg-[#E8F6FE] px-4 py-2.5 text-sm font-semibold text-[#1E6E9E] transition-colors hover:bg-[#D8EFFD] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play
                    className="h-3.5 w-3.5 fill-current"
                    aria-hidden="true"
                  />
                  Ver video
                </button>
              </div>
              <span className="text-center text-xs text-[#5E4973] tabular-nums">
                WhatsApp:{' '}
                <strong className="font-semibold text-[#2B1B38]">
                  {HOST_WHATSAPP_DISPLAY}
                </strong>
              </span>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-col gap-4 lg:col-span-5 lg:max-w-none">
            <div className="relative flex-1 overflow-hidden rounded-[2rem] border-2 border-[#FCE878]/75 bg-[#5E3577] shadow-lg aspect-[4/5] sm:aspect-[4/4] lg:aspect-auto lg:min-h-[380px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhoto.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className={`relative h-full w-full overflow-hidden ${activePhoto.bgClass}`}
                >
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    referrerPolicy="no-referrer"
                    className={activePhoto.imgClass}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241232]/85 via-[#241232]/35 to-transparent p-5 text-center">
                    <p className="font-display text-lg font-semibold text-white">
                      ¡Te esperamos, no faltes!
                    </p>
                    <p className="text-xs text-white/90">
                      {activePhoto.caption}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={onOpenPoster}
                className="absolute right-4 top-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#2B1B38]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#2B1B38] cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ampliar tarjeta
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {GALLERY_PHOTOS.map((photo, idx) => {
                const isSelected = idx === activePhotoIndex;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`group overflow-hidden rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#FCE878] bg-[#FFF8DC] shadow-md'
                        : 'border-white/35 bg-[#572F6F]/80 hover:border-white/75'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={photo.src}
                        alt={photo.label}
                        referrerPolicy="no-referrer"
                        className={
                          photo.id === 'pink-box'
                            ? 'h-full w-full scale-[1.55] object-cover object-center'
                            : 'h-full w-full object-cover object-top'
                        }
                      />
                    </div>
                    <div
                      className={`px-2.5 py-1.5 text-center text-xs font-semibold ${
                        isSelected ? 'text-[#2B1B38]' : 'text-white/95'
                      }`}
                    >
                      {photo.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
