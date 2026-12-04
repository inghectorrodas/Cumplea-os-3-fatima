import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock, Eye, MapPin, MessageCircle, PartyPopper, Play } from 'lucide-react';
import { EVENT_INFO, WHATSAPP_DISPLAY } from '../data/initialGuests';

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
  rotate: number;
  dx: number;
  dy: number;
}

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPartyDay: boolean;
}

const TARGET_DATE_MS = new Date('2026-12-27T14:00:00-06:00').getTime();

const CONFETTI_COLORS = ['#F49AC1', '#FCE878', '#8CD3F5', '#F9916B', '#B3DF67', '#FFFFFF'];

function getCountdown(): CountdownState {
  const diff = TARGET_DATE_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPartyDay: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPartyDay: false };
}

const GALLERY_SLIDES = [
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
] as const;

const FLOATING_BALLOONS = [
  { id: 'b1', color: '#F9916B', left: '4%', top: '14%', size: 46, delay: 0 },
  { id: 'b2', color: '#FCE878', left: '92%', top: '12%', size: 50, delay: 0.4 },
  { id: 'b3', color: '#8CD3F5', left: '89%', top: '58%', size: 42, delay: 0.8 },
  { id: 'b4', color: '#B3DF67', left: '3%', top: '65%', size: 40, delay: 0.2 },
  { id: 'b5', color: '#F49AC1', left: '48%', top: '5%', size: 38, delay: 0.6 },
];

export function InvitationHero({
  onStartRsvp,
  onOpenPoster,
  onReplayIntro,
}: InvitationHeroProps) {
  const [countdown, setCountdown] = useState<CountdownState>(getCountdown);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [poppedBalloons, setPoppedBalloons] = useState<Record<string, boolean>>({});
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const triggerConfetti = (originX = 50, originY = 35, count = 24) => {
    const batch: ConfettiPiece[] = Array.from({ length: count }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.4;
      const spread = 90 + Math.random() * 140;
      return {
        id: Date.now() + idx + Math.random(),
        x: originX,
        y: originY,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        rotate: Math.random() * 360,
        dx: Math.cos(angle) * spread,
        dy: Math.sin(angle) * spread - 40,
      };
    });
    setConfetti((prev) => [...prev.slice(-36), ...batch]);
    window.setTimeout(() => {
      setConfetti((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 1100);
  };

  const handlePopBalloon = (id: string, leftPct: string, topPct: string) => {
    setPoppedBalloons((prev) => ({ ...prev, [id]: true }));
    triggerConfetti(Number.parseFloat(leftPct), Number.parseFloat(topPct), 16);
    window.setTimeout(() => {
      setPoppedBalloons((prev) => ({ ...prev, [id]: false }));
    }, 4500);
  };

  const currentSlide = GALLERY_SLIDES[activeSlide];

  return (
    <section
      id="invitacion"
      className="relative overflow-hidden bg-gradient-to-b from-[#693D83] via-[#7E5199] to-[#70438B] pt-8 pb-16 md:pt-12 md:pb-24"
    >
      {/* Rainbow arc & hanging stars inspired directly by the original invitation art */}
      <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden opacity-35" aria-hidden="true">
        <svg viewBox="0 0 1200 260" className="h-44 w-full md:h-56" preserveAspectRatio="xMidYMin slice">
          <path d="M80 260 A 520 520 0 0 1 1120 260" fill="none" stroke="#F49AC1" strokeWidth="22" />
          <path d="M120 260 A 480 480 0 0 1 1080 260" fill="none" stroke="#B792D1" strokeWidth="18" />
          <path d="M158 260 A 442 442 0 0 1 1042 260" fill="none" stroke="#8CD3F5" strokeWidth="16" />
          <path d="M194 260 A 406 406 0 0 1 1006 260" fill="none" stroke="#FCE878" strokeWidth="16" />
          <path d="M228 260 A 372 372 0 0 1 972 260" fill="none" stroke="#F9916B" strokeWidth="14" />
        </svg>
      </div>

      {/* Interactive pop-able party balloons */}
      {FLOATING_BALLOONS.map((balloon) => {
        const isPopped = poppedBalloons[balloon.id];
        return (
          <motion.button
            key={balloon.id}
            type="button"
            aria-label="Tocar globo festivo"
            onClick={() => handlePopBalloon(balloon.id, balloon.left, balloon.top)}
            animate={
              isPopped
                ? { scale: 1.5, opacity: 0 }
                : { y: [0, -10, 0], scale: 1, opacity: 0.92 }
            }
            transition={{
              y: { duration: 3.4, repeat: Infinity, delay: balloon.delay, ease: 'easeInOut' },
              scale: { duration: 0.2 },
              opacity: { duration: 0.2 },
            }}
            style={{ left: balloon.left, top: balloon.top }}
            className={`hidden md:block absolute z-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
              isPopped ? 'pointer-events-none' : ''
            }`}
          >
            <svg width={balloon.size} height={balloon.size * 1.45} viewBox="0 0 46 68" aria-hidden="true">
              <ellipse cx="23" cy="24" rx="19" ry="22" fill={balloon.color} />
              <path d="M14 14 Q16 8 22 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
              <polygon points="20,46 26,46 23,50" fill={balloon.color} />
              <path d="M23 50 Q26 57 21 67" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" fill="none" />
            </svg>
          </motion.button>
        );
      })}

      {/* Confetti burst layer */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
        {confetti.map((piece) => (
          <motion.span
            key={piece.id}
            initial={{
              left: `${piece.x}%`,
              top: `${piece.y}%`,
              scale: 0.4,
              opacity: 1,
              rotate: 0,
            }}
            animate={{
              x: piece.dx,
              y: piece.dy + 90,
              scale: 1,
              opacity: 0,
              rotate: piece.rotate,
            }}
            transition={{ duration: 0.95, ease: 'easeOut' }}
            style={{ backgroundColor: piece.color }}
            className="absolute h-2.5 w-2.5 rounded-xs"
          />
        ))}
      </div>

      <div className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left column: Rich pastel cloud-cream invitation card */}
          <div className="flex flex-col justify-between rounded-[2rem] border-2 border-[#F49AC1]/60 bg-gradient-to-br from-[#FFF9FD] via-[#FDF3FA] to-[#F4ECFC] p-6 text-center shadow-lg sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-[#7B4F93]">
                <span>Invitación especial</span>
                <span aria-hidden="true">·</span>
                <span>Ereguayquín, Usulután</span>
                <span aria-hidden="true">·</span>
                <span>27 de diciembre</span>
              </div>

              <div className="mx-auto mt-4 flex h-2 w-40 overflow-hidden rounded-full" aria-hidden="true">
                <span className="flex-1 bg-[#F49AC1]" />
                <span className="flex-1 bg-[#8A58A6]" />
                <span className="flex-1 bg-[#8CD3F5]" />
                <span className="flex-1 bg-[#FCE878]" />
                <span className="flex-1 bg-[#F9916B]" />
              </div>

              <h1
                className="mx-auto mt-5 font-display text-4xl font-bold tracking-tight text-[#2B1B38] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                {EVENT_INFO.honoree} cumple{' '}
                <span className="text-[#D64086]">3 años</span>
              </h1>

              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#4B3261] sm:text-lg">
                Queremos compartir contigo una tarde llena de alegría, pastel, piñata y sonrisas para celebrar los tres añitos de nuestra princesa.
              </p>

              {/* Live Countdown Strip in Fiesta Pastels */}
              <div className="mt-6">
                <div className="text-center text-xs font-semibold text-[#6B587E]">
                  {countdown.isPartyDay ? '¡Hoy es el gran día!' : 'Falta muy poco para celebrar:'}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2.5 sm:gap-3">
                  <div className="rounded-2xl border border-[#F49AC1]/50 bg-[#FFEBF4] px-2 py-2.5 text-center">
                    <div className="font-mono text-2xl font-semibold text-[#B4236B] tabular-nums">
                      {String(countdown.days).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-semibold text-[#7E3459]">Días</div>
                  </div>
                  <div className="rounded-2xl border border-[#8CD3F5]/60 bg-[#E8F6FE] px-2 py-2.5 text-center">
                    <div className="font-mono text-2xl font-semibold text-[#1E6E9E] tabular-nums">
                      {String(countdown.hours).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-semibold text-[#2A5E7E]">Horas</div>
                  </div>
                  <div className="rounded-2xl border border-[#FCE878] bg-[#FFF8DC] px-2 py-2.5 text-center">
                    <div className="font-mono text-2xl font-semibold text-[#946800] tabular-nums">
                      {String(countdown.minutes).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-semibold text-[#7A590C]">Minutos</div>
                  </div>
                  <div className="rounded-2xl border border-[#D4BBE8] bg-[#F2E9FB] px-2 py-2.5 text-center">
                    <div className="font-mono text-2xl font-semibold text-[#6B3E8C] tabular-nums">
                      {String(countdown.seconds).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-semibold text-[#5E3A7A]">Segundos</div>
                  </div>
                </div>
              </div>

              {/* Event logistics */}
              <dl className="mt-6 grid grid-cols-1 gap-3.5 border-t border-[#E6D6F2] pt-5 sm:grid-cols-2">
                <div className="flex flex-col items-center gap-2 rounded-2xl bg-[#F4EBFB]/80 p-3.5 text-center">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B4F93] text-white">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#6B587E]">Fecha</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#2B1B38]">
                      {EVENT_INFO.dateLabel}
                    </dd>
                  </div>
                </div>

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

                <div className="flex flex-col items-center gap-2 rounded-2xl bg-[#FFEFF6]/90 p-3.5 text-center sm:col-span-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D64086] text-white">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#7D3A5B]">Lugar</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#2B1B38]">
                      {EVENT_INFO.locationDetail}
                    </dd>
                  </div>
                </div>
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
                  onClick={() => triggerConfetti(42, 65, 28)}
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
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Ver video
                </button>
              </div>

              <span className="text-center text-xs text-[#5E4973] tabular-nums">
                WhatsApp: <strong className="font-semibold text-[#2B1B38]">{WHATSAPP_DISPLAY}</strong>
              </span>
            </div>
          </div>

          {/* Right column: Interactive Photo & Poster Showcase */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="relative flex-1 overflow-hidden rounded-[2rem] border-2 border-[#FCE878]/75 bg-[#5E3577] shadow-lg min-h-[360px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className={`relative h-full min-h-[360px] w-full overflow-hidden ${currentSlide.bgClass}`}
                >
                  <img
                    src={currentSlide.src}
                    alt={currentSlide.alt}
                    referrerPolicy="no-referrer"
                    className={currentSlide.imgClass}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241232]/85 via-[#241232]/35 to-transparent p-5 text-center">
                    <p className="font-display text-lg font-semibold text-white">
                      ¡Te esperamos, no faltes!
                    </p>
                    <p className="text-xs text-white/90">{currentSlide.caption}</p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={onOpenPoster}
                className="absolute right-4 top-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#2B1B38]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#2B1B38] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Ampliar tarjeta
              </button>
            </div>

            {/* Interactive Switcher Thumbnails */}
            <div className="grid grid-cols-3 gap-3">
              {GALLERY_SLIDES.map((slide, index) => {
                const isActive = index === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(index)}
                    className={`group overflow-hidden rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#FCE878] bg-[#FFF8DC] shadow-md'
                        : 'border-white/35 bg-[#572F6F]/80 hover:border-white/75'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={slide.src}
                        alt={slide.label}
                        referrerPolicy="no-referrer"
                        className={
                          slide.id === 'pink-box'
                            ? 'h-full w-full scale-[1.55] object-cover object-center'
                            : 'h-full w-full object-cover object-top'
                        }
                      />
                    </div>
                    <div
                      className={`px-2.5 py-1.5 text-center text-xs font-semibold ${
                        isActive ? 'text-[#2B1B38]' : 'text-white/95'
                      }`}
                    >
                      {slide.label}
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
