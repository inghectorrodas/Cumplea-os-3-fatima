import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { EVENT_INFO } from '../data/initialGuests';

interface IntroVideoOverlayProps {
  onComplete: () => void;
}

export function IntroVideoOverlay({ onComplete }: IntroVideoOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const unlockAudioOnFirstGesture = () => {
      const el = videoRef.current;
      if (!el || cancelled) return;
      el.muted = false;
      setIsMuted(false);
      if (el.paused) {
        el.play().catch(() => {});
        setIsPaused(false);
      }
      window.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
      window.removeEventListener('keydown', unlockAudioOnFirstGesture);
    };

    const startPlayback = async () => {
      try {
        // Try playing directly with sound enabled by default
        video.muted = false;
        setIsMuted(false);
        await video.play();
      } catch {
        if (cancelled) return;
        // If browser policy blocks unmuted autoplay on initial load, start muted and unlock on first tap
        try {
          video.muted = true;
          setIsMuted(true);
          await video.play();
          window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true });
          window.addEventListener('keydown', unlockAudioOnFirstGesture, { once: true });
        } catch {
          if (!cancelled) {
            setIsPaused(true);
          }
        }
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
      window.removeEventListener('keydown', unlockAudioOnFirstGesture);
    };
  }, []);

  const handleToggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (video.paused) {
      video.play().catch(() => {});
      setIsPaused(false);
    }
  };

  const handlePlayManual = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setIsMuted(false);
    video.play().catch(() => {});
    setIsPaused(false);
    setHasEnded(false);
  };

  const handleReplayWithSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    setIsMuted(false);
    setHasEnded(false);
    setIsPaused(false);
    video.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress(Math.min(100, (video.currentTime / video.duration) * 100));
  };

  const handleEnded = () => {
    setHasEnded(true);
    setProgress(100);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#5B3273] via-[#7B4F93] to-[#4D2664] px-4 py-5 text-white"
    >
      {/* Top quiet controls bar above the video so the video art stays unobstructed */}
      <div className="mb-3 flex w-full max-w-md items-center justify-between gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={handleToggleSound}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-[#FCE878]" aria-hidden="true" />
              Activar sonido
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#8CD3F5]" aria-hidden="true" />
              Sonido activo
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onComplete}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer"
        >
          Saltar intro
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Vertical 9:16 Video Frame */}
      <div className="relative flex w-full max-w-[380px] flex-1 items-center justify-center overflow-hidden rounded-[2rem] border-2 border-[#FCE878]/80 bg-[#3B1B4F] shadow-2xl max-h-[76vh]">
        <video
          ref={videoRef}
          src={EVENT_INFO.introVideoUrl}
          playsInline
          autoPlay
          muted={isMuted}
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onError={onComplete}
          className="h-full w-full object-contain"
        />

        {/* Manual play button if browser blocked autoplay */}
        {isPaused && !hasEnded && (
          <button
            type="button"
            onClick={handlePlayManual}
            aria-label="Reproducir video de invitación con sonido"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#2B1B38]/55 backdrop-blur-xs cursor-pointer"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D64086] text-white shadow-lg">
              <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
            </span>
            <span className="rounded-xl bg-white/95 px-4 py-1.5 text-xs font-bold text-[#2B1B38]">
              Tocar para reproducir con sonido
            </span>
          </button>
        )}

        {/* Thin rainbow progress bar along bottom edge */}
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
          <div
            className="h-full bg-gradient-to-r from-[#F49AC1] via-[#FCE878] to-[#8CD3F5] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Bottom Primary Controls */}
      <div className="mt-4 flex w-full max-w-md flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onComplete}
          className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all whitespace-nowrap cursor-pointer ${
            hasEnded
              ? 'bg-[#D64086] ring-2 ring-[#FCE878] hover:bg-[#BE3173]'
              : 'bg-[#D64086] hover:bg-[#BE3173]'
          }`}
        >
          Entrar a la invitación
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleReplayWithSound}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Repetir
        </button>
      </div>
    </motion.div>
  );
}
