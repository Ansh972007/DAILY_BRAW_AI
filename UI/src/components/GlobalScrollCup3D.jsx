import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Minimize2, Maximize2 } from 'lucide-react';
import AlphaVideo360Player from './AlphaVideo360Player';

/**
 * Top-to-Bottom 360° Photographic Scroll Companion Vessel (Kofee Smoke Edition 60fps Video).
 * Scrubs smooth 360° rotation directly from scroll depth, supports manual drag spin,
 * and can be collapsed/expanded anytime without covering menu price badges.
 */
export default function GlobalScrollCup3D({ onOpenInspector }) {
  const scrollProgressRef = useRef(0);
  const [minimized, setMinimized] = useState(false);
  const [scrollState, setScrollState] = useState({
    visible: false,
    progress: 0,
    tiltDeg: 0,
  });

  useEffect(() => {
    let raf = 0;
    let currentTilt = 0;
    let lastScroll = window.scrollY;

    const update = () => {
      const sy = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, sy / docH));
      const velocity = sy - lastScroll;
      lastScroll = sy;

      scrollProgressRef.current = progress;
      const visible = sy > 320 && progress < 0.92;
      const targetTilt = Math.max(-10, Math.min(10, velocity * 0.25));
      currentTilt += (targetTilt - currentTilt) * 0.14;

      setScrollState({
        visible,
        progress,
        tiltDeg: currentTilt,
      });
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const pct = Math.round(scrollState.progress * 360);

  return (
    <motion.div
      aria-hidden={!scrollState.visible}
      animate={{
        opacity: scrollState.visible ? 1 : 0,
        scale: scrollState.visible ? 1 : 0.78,
      }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`hidden xl:flex fixed bottom-5 right-5 z-30 flex-col items-end pointer-events-none ${
        scrollState.visible ? 'visible' : 'invisible'
      }`}
    >
      {minimized ? (
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expand 360 degree scroll cup"
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0A0B0F]/90 backdrop-blur-md border border-white/15 text-[10px] font-mono text-white/85 hover:border-[#DF020B] shadow-xl transition-colors"
        >
          <Maximize2 className="w-3 h-3 text-[#DF020B]" />
          {pct}° KOFEE
        </button>
      ) : (
        <div
          style={{ transform: `rotate(${scrollState.tiltDeg}deg)` }}
          className="relative pointer-events-auto group flex flex-col items-center"
        >
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize floating 3D cup"
            className="absolute top-1 right-1 z-20 w-6 h-6 rounded-full bg-black/60 backdrop-blur-md border border-white/15 hover:border-[#DF020B] flex items-center justify-center text-white/75 hover:text-white transition-colors"
          >
            <Minimize2 className="w-3 h-3" />
          </button>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full blur-[34px] opacity-55"
            style={{ background: 'radial-gradient(circle, rgba(148,163,184,0.35), rgba(223,2,11,0.22), transparent 72%)' }}
          />
          <AlphaVideo360Player
            src="/assets/videos/kofee-360-alpha.mp4"
            poster="/assets/collection/cup-kofee.png"
            mode="scroll"
            scrollProgressRef={scrollProgressRef}
            scrollTurns={2.5}
            className="w-[116px] h-[182px] drop-shadow-[0_24px_38px_rgba(0,0,0,0.95)]"
            onCupClick={() => onOpenInspector && onOpenInspector({ mode: 'live-3d' })}
          />
          <div className="pointer-events-none -mt-1 px-2.5 py-0.5 rounded-full bg-[#0A0B0F]/85 backdrop-blur-md border border-white/15 text-[9px] font-mono uppercase tracking-wider text-white/80 shadow-lg">
            {pct}° · DRAG 360°
          </div>
        </div>
      )}
    </motion.div>
  );
}
