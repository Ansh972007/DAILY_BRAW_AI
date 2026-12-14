import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, Compass } from 'lucide-react';

const CHAPTERS = [
  { id: 'hero', num: '01', label: 'HERO', accent: '#E6B84D' },
  { id: 'favorites', num: '02', label: 'VESSELS', accent: '#DF020B' },
  { id: 'beans', num: '03', label: 'BEANS', accent: '#F59E0B' },
  { id: 'craft', num: '04', label: 'CRAFT', accent: '#34D399' },
  { id: 'menu', num: '05', label: 'MENU', accent: '#DF020B' },
  { id: 'experience', num: '06', label: 'STORY', accent: '#E6B84D' },
  { id: 'locations', num: '07', label: 'VISIT', accent: '#F4F4F5' },
];

const DIAL_R = 19;
const DIAL_CIRC = 2 * Math.PI * DIAL_R;

/**
 * Architectural Right-Side Scroll Spine & Orbital Telemetry Dial.
 * Replaces the floating right-side 3D cup with an unobtrusive, precision-crafted
 * editorial chapter navigator, continuous scroll filament, and magnetic scroll-to-top dial.
 */
export default function SectionChapterRail({ onOpenInspector }) {
  const [activeId, setActiveId] = useState('hero');
  const [hoveredId, setHoveredId] = useState(null);
  const [showBackTop, setShowBackTop] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const spineFillRef = useRef(null);
  const dialCircleRef = useRef(null);

  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean);
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveId(visible.target.id);
      },
      { rootMargin: '-32% 0px -42% 0px', threshold: [0.06, 0.22, 0.5] }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    const syncScroll = () => {
      const sy = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, sy / docH));

      if (spineFillRef.current) {
        spineFillRef.current.style.transform = `scaleY(${p})`;
      }
      if (dialCircleRef.current) {
        dialCircleRef.current.style.strokeDashoffset = `${DIAL_CIRC * (1 - p)}`;
      }
      setShowBackTop(sy > 360);
      setScrollPct(Math.round(p * 100));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    syncScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) {
      window.__lenis.scrollTo(el, { duration: 1.05 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    if (window.__lenis) {
      window.__lenis.scrollTo(0, { duration: 1.15 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeChapter = CHAPTERS.find((c) => c.id === activeId) || CHAPTERS[0];

  return (
    <>
      {/* Architectural Right-Side Chapter Spine (Desktop lg+) */}
      <aside
        aria-label="Page chapters"
        className="hidden lg:flex fixed right-3 xl:right-4 top-1/2 -translate-y-1/2 z-30 flex-col items-end pointer-events-auto"
      >
        {/* Active Chapter Counter Pill */}
        <div className="mb-3 px-2 py-0.5 rounded-full bg-[#090A0E]/75 backdrop-blur-md border border-white/10 text-[9px] font-mono tracking-[0.18em] text-white/75 flex items-center gap-1.5 shadow-lg">
          <span
            className="w-1.5 h-1.5 rounded-full transition-colors duration-500"
            style={{
              backgroundColor: activeChapter.accent,
              boxShadow: `0 0 8px ${activeChapter.accent}`,
            }}
          />
          <span>{activeChapter.num}</span>
          <span className="text-white/35">/ 07</span>
        </div>

        {/* Continuous Vertical Track + Filament + Nodes */}
        <div className="relative flex flex-col items-end gap-3.5 pr-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[5px] top-1.5 bottom-1.5 w-[1.5px] rounded-full bg-white/[0.1] overflow-hidden"
          >
            <div
              ref={spineFillRef}
              className="w-full h-full origin-top rounded-full bg-gradient-to-b from-[#DF020B] via-[#E6B84D] to-white"
              style={{ transform: 'scaleY(0)' }}
            />
          </div>

          {CHAPTERS.map((c) => {
            const active = c.id === activeId;
            const hovered = c.id === hoveredId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => jumpTo(c.id)}
                onMouseEnter={() => setHoveredId(c.id)}
                onMouseLeave={() => setHoveredId(null)}
                aria-label={`Jump to ${c.label}`}
                className="group relative flex items-center gap-2.5 focus:outline-none py-0.5"
              >
                <span
                  className={`px-2.5 py-1 rounded-full text-[9px] font-mono uppercase tracking-[0.18em] transition-all duration-300 ${
                    hovered
                      ? 'opacity-100 translate-x-0 bg-[#0A0B0F]/90 backdrop-blur-md border border-white/15 text-white shadow-xl'
                      : 'opacity-0 translate-x-2 pointer-events-none text-white/50'
                  }`}
                >
                  {c.num} · {c.label}
                </span>

                <span
                  className={`relative z-10 flex items-center justify-center rounded-full transition-all duration-300 ${
                    active
                      ? 'w-3 h-3 bg-[#050507] border-2'
                      : 'w-2 h-2 bg-white/30 group-hover:w-2.5 group-hover:h-2.5 group-hover:bg-[#E6B84D]'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: c.accent,
                          boxShadow: `0 0 12px ${c.accent}`,
                        }
                      : undefined
                  }
                >
                  {active && (
                    <span
                      className="w-1 h-1 rounded-full"
                      style={{ backgroundColor: c.accent }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Bottom-Right Orbital Scroll Compass & Back-to-Top Dial */}
      <AnimatePresence>
        {showBackTop && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 14 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:flex fixed bottom-5 right-5 z-30 items-center gap-2"
          >
            {onOpenInspector && (
              <button
                type="button"
                onClick={onOpenInspector}
                title="Open 360° Vessel Inspector"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#090A0E]/85 hover:bg-[#14161E] backdrop-blur-xl border border-white/12 hover:border-[#E6B84D]/55 text-[10px] font-mono uppercase tracking-[0.14em] text-[#D9D9D9] hover:text-white shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-all"
              >
                <Compass className="w-3.5 h-3.5 text-[#E6B84D]" />
                <span className="hidden xl:inline">360° Studio</span>
              </button>
            )}

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="group relative w-12 h-12 rounded-full bg-[#090A0E]/88 hover:bg-[#14161E] backdrop-blur-xl border border-white/12 flex items-center justify-center shadow-[0_16px_40px_rgba(0,0,0,0.75)] transition-transform hover:scale-105 active:scale-95"
            >
              <svg viewBox="0 0 46 46" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                <defs>
                  <linearGradient id="scrollDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#DF020B" />
                    <stop offset="100%" stopColor="#E6B84D" />
                  </linearGradient>
                </defs>
                <circle
                  cx="23"
                  cy="23"
                  r={DIAL_R}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="2"
                />
                <circle
                  ref={dialCircleRef}
                  cx="23"
                  cy="23"
                  r={DIAL_R}
                  fill="none"
                  stroke="url(#scrollDialGrad)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={DIAL_CIRC}
                  strokeDashoffset={DIAL_CIRC}
                />
              </svg>
              <ArrowUp className="w-4 h-4 text-white group-hover:-translate-y-0.5 transition-transform" />
              <span className="sr-only">{scrollPct}% scrolled — Back to top</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
