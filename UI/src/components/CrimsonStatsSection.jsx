import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ALL_ANGLE_CUTOUTS, WHY_CHOOSE_SLIDES } from '../data/coffeeData';

export default function CrimsonStatsSection() {
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = WHY_CHOOSE_SLIDES[slideIdx];

  const prev = () => setSlideIdx((i) => (i - 1 + WHY_CHOOSE_SLIDES.length) % WHY_CHOOSE_SLIDES.length);
  const next = () => setSlideIdx((i) => (i + 1) % WHY_CHOOSE_SLIDES.length);

  // Tightly packed 3-row perspective cup matrix matching Behance stacked cups
  const row1 = Array.from({ length: 8 }, (_, i) => ALL_ANGLE_CUTOUTS[(i + 1) % ALL_ANGLE_CUTOUTS.length]);
  const row2 = Array.from({ length: 7 }, (_, i) => ALL_ANGLE_CUTOUTS[(i + 4) % ALL_ANGLE_CUTOUTS.length]);
  const row3 = Array.from({ length: 7 }, (_, i) => ALL_ANGLE_CUTOUTS[(i + 7) % ALL_ANGLE_CUTOUTS.length]);

  return (
    <section className="relative w-full bg-[#DF020B] text-[#050505] pt-16 sm:pt-24 overflow-hidden">
      <div className="relative z-20 px-4 sm:px-8">
        {/* Top-Right Verified Micro Note */}
        <div className="flex justify-end mb-4 sm:mb-2">
          <span className="font-sans text-[11px] sm:text-xs text-white/90 tracking-tight">
            only verified facts)
          </span>
        </div>

        {/* Bold Black Display Headline */}
        <h2 className="font-display font-bold text-[#050505] text-4xl sm:text-7xl lg:text-[98px] leading-[0.93] tracking-[-0.045em] max-w-5xl lg:ml-[10%]">
          Why choose
          <br />
          &ldquo;Coffee Rise:
          <br />
          <span className="lg:pl-[18%] inline-block">Morning</span>
          <br />
          <span className="lg:pl-[8%] inline-block">Energy&rdquo;?</span>
        </h2>

        {/* Metrics + Circular Arrow Controls matching Behance 4-column placement */}
        <div className="editorial-grid mt-12 sm:mt-16 items-end gap-y-8">
          <div className="hidden lg:block" />

          {/* Col 2: Left Metric */}
          <div className="min-h-[110px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`left-${slideIdx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <div className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight">
                  {slide.leftStat}
                </div>
                <p className="mt-2 font-sans text-xs sm:text-sm leading-snug text-[#050505]/90 max-w-[240px]">
                  {slide.leftText}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Col 3: Right Metric */}
          <div className="min-h-[110px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`right-${slideIdx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <div className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight">
                  {slide.rightStat}
                </div>
                <p className="mt-2 font-sans text-xs sm:text-sm leading-snug text-[#050505]/90 max-w-[260px]">
                  {slide.rightText}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Col 4: Circular Outline (<-) (->) Buttons */}
          <div className="flex items-center justify-start lg:justify-end gap-2.5 pb-1">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous fact"
              className="w-11 h-11 rounded-full border border-white/60 text-white flex items-center justify-center hover:bg-white hover:text-[#DF020B] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next fact"
              className="w-11 h-11 rounded-full border border-white/60 text-white flex items-center justify-center hover:bg-white hover:text-[#DF020B] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Edge: Dense 3-Row Perspective Matrix of User's Real Black Coffee Cups */}
      <div className="relative mt-10 sm:mt-14 h-56 sm:h-80 w-full overflow-hidden select-none pointer-events-none">
        {/* Back Row */}
        <div className="flex items-end justify-center -space-x-3 sm:-space-x-4 translate-y-2 opacity-90">
          {row1.map((src, i) => (
            <div key={`r1-${i}`} className="w-24 sm:w-44 lg:w-52 shrink-0 scale-90">
              <img
                src={src}
                alt=""
                loading="lazy"
                className="w-full h-auto object-contain brightness-90 contrast-110 drop-shadow-[0_-10px_22px_rgba(0,0,0,0.55)]"
              />
            </div>
          ))}
        </div>

        {/* Middle Staggered Row */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center -space-x-2 sm:-space-x-4 translate-y-10 sm:translate-y-14">
          {row2.map((src, i) => (
            <div key={`r2-${i}`} className="w-28 sm:w-48 lg:w-56 shrink-0">
              <img
                src={src}
                alt=""
                loading="lazy"
                className="w-full h-auto object-contain brightness-95 drop-shadow-[0_-12px_26px_rgba(0,0,0,0.75)]"
              />
            </div>
          ))}
        </div>

        {/* Front Staggered Row */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1 sm:gap-2 translate-y-20 sm:translate-y-28">
          {row3.map((src, i) => (
            <div key={`r3-${i}`} className="w-32 sm:w-52 lg:w-64 shrink-0 scale-105">
              <img
                src={src}
                alt=""
                loading="lazy"
                className="w-full h-auto object-contain drop-shadow-[0_-18px_32px_rgba(0,0,0,0.9)]"
              />
            </div>
          ))}
        </div>

        {/* Smooth Gradient Melt into #050505 Gallery Below */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 sm:h-36"
          style={{
            background:
              'linear-gradient(to bottom, rgba(5,5,5,0) 0%, rgba(5,5,5,0.88) 68%, #050505 100%)',
          }}
        />
      </div>
    </section>
  );
}
