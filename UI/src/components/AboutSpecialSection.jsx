import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SPECIAL_PHASES } from '../data/coffeeData';

gsap.registerPlugin(ScrollTrigger);

export default function AboutSpecialSection() {
  const [activePhase, setActivePhase] = useState(1); // [02.] Expansion Phase active by default like Behance
  const [expandedNote, setExpandedNote] = useState(false);
  const lidRef = useRef(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !lidRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(lidRef.current, {
        y: -56,
        rotation: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.9,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative w-full bg-[#050505] pt-20 sm:pt-28 pb-24 sm:pb-32 px-4 sm:px-8 overflow-hidden"
    >
      {/* Top Heading Grid matching Behance [02] */}
      <div className="relative z-10 editorial-grid gap-y-8">
        {/* Col 1: Subtitle */}
        <div className="order-2 lg:order-1 flex flex-col justify-end pb-2">
          <p className="font-sans text-xs sm:text-sm leading-relaxed text-[#D9D9D9]/80 max-w-[260px]">
            Each cup captures the invigorating essence of your first sip of coffee, embodying the
            vitality and creativity that start your day
          </p>
        </div>

        {/* Cols 2-4: [02] Display Headline with Inline Pill Badge */}
        <div className="order-1 lg:order-2 sm:col-span-2 lg:col-span-3">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <span className="font-sans text-sm sm:text-lg text-[#D9D9D9]/70 mr-1">[02]</span>
            <h2 className="font-display font-bold text-[#D9D9D9] text-4xl sm:text-7xl lg:text-[96px] leading-[0.94] tracking-[-0.04em]">
              What makes
              <br />
              our{' '}
              <span className="inline-flex items-center justify-center align-middle mx-1 sm:mx-2 px-4 sm:px-6 py-2 sm:py-3 rounded-full border border-white/25 bg-[#0a0a0a] shadow-[0_0_24px_rgba(223,2,11,0.18)]">
                <span className="font-sans font-medium text-[10px] sm:text-xs tracking-normal leading-tight text-[#DF020B] text-center">
                  &ldquo;Coffee Rise:
                  <br className="hidden sm:block" /> Morning energy&rdquo;
                </span>
              </span>{' '}
              collection
              <br />
              <span className="lg:pl-[34%] inline-block">special?</span>
            </h2>
          </div>

          {/* Right Micro Label + (+) Button */}
          <div className="mt-4 flex items-center justify-end gap-4 text-[11px] sm:text-xs text-[#D9D9D9]/65">
            <span>&ldquo;Coffee Rise: Morning Energy&rdquo;. Since 2024 • Signature black roast •</span>
            <button
              type="button"
              onClick={() => setExpandedNote((v) => !v)}
              aria-label="Toggle roast details"
              className="w-7 h-7 rounded-full border border-white/25 flex items-center justify-center text-white hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
            >
              {expandedNote ? '−' : '+'}
            </button>
          </div>

          <AnimatePresence>
            {expandedNote && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <p className="mt-3 ml-auto max-w-md text-right text-xs text-[#D9D9D9]/75 border-r-2 border-[#DF020B] pr-3">
                  Small-batch Arabica roasted dark in 500 numbered morning runs, served in matte
                  double-wall vessels with our crisp white bottom sleeve.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Larger Floating Tilted 3D Black Lid overlapping grid */}
      <div
        ref={lidRef}
        aria-hidden="true"
        className="pointer-events-none relative z-20 mx-auto -mt-4 sm:-mt-12 mb-4 sm:mb-0 w-56 sm:w-80 lg:w-[370px] flex justify-center"
        style={{ transform: 'rotate(-11deg)' }}
      >
        <img
          src="/assets/cups/lid-cutout.png"
          alt=""
          className="w-full h-auto object-contain drop-shadow-[0_32px_45px_rgba(0,0,0,0.95)]"
          loading="lazy"
        />
      </div>

      {/* 4-Column Interactive Roadmap Cards (1, 2, 3, 4) with Subtle Craft Videos */}
      <div className="relative z-10 editorial-grid gap-y-6 mt-2 sm:-mt-12">
        {SPECIAL_PHASES.map((phase, idx) => {
          const isActive = activePhase === idx;
          return (
            <button
              key={phase.number}
              type="button"
              onClick={() => setActivePhase(idx)}
              onMouseEnter={() => setActivePhase(idx)}
              className="group relative h-[300px] sm:h-[380px] text-left rounded-sm border border-white/[0.06] bg-[#080808]/75 overflow-hidden transition-colors duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#DF020B]"
            >
              {/* Subtle Ambient Video Preview inside inactive column on hover */}
              {!isActive && phase.video && (
                <video
                  src={phase.video}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.07] group-hover:opacity-20 transition-opacity duration-500"
                />
              )}

              {/* Huge Soft Watermark Number */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 flex items-center justify-center font-display font-bold text-[220px] sm:text-[290px] leading-none select-none transition-all duration-500 ${
                  isActive
                    ? 'text-[#050505]/15 blur-[2px] scale-105'
                    : 'text-white/[0.06] blur-[3px] group-hover:text-white/[0.12]'
                }`}
              >
                {phase.number}
              </span>

              {/* Inactive Minimal Hint */}
              {!isActive && (
                <div className="relative z-10 h-full p-5 flex flex-col justify-between">
                  <span className="text-[11px] font-sans text-[#D9D9D9]/50 group-hover:text-[#DF020B] transition-colors">
                    {phase.code}
                  </span>
                  <div>
                    <p className="font-display font-bold text-lg text-[#D9D9D9]/80 group-hover:text-white transition-colors">
                      {phase.title}
                    </p>
                    <p className="mt-1 text-[11px] text-[#D9D9D9]/45">Hover or click to inspect</p>
                  </div>
                </div>
              )}

              {/* Active Light-Gradient Editorial Card matching Behance Phase 2 */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="active-special-card"
                    initial={{ opacity: 0.7 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-0 bottom-0 top-12 sm:top-14 bg-gradient-to-b from-[#F4F4F4] via-[#DFDFDF] to-[#A6A6A6] text-[#050505] p-5 sm:p-6 flex flex-col justify-between shadow-2xl overflow-hidden"
                  >
                    {/* Live Craft Video Strip at top-right of active card */}
                    {phase.video && (
                      <div className="relative z-10 ml-auto w-20 h-12 rounded-sm overflow-hidden border border-black/15 shadow-md">
                        <video
                          src={phase.video}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Large faint number inside light card */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center font-display font-bold text-[220px] sm:text-[270px] text-black/[0.07] leading-none select-none"
                    >
                      {phase.number}
                    </span>

                    <div className="relative z-10 my-auto">
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="font-sans text-[10px] font-semibold text-[#050505]/60">
                          {phase.code}
                        </span>
                        <h3 className="font-display font-bold text-xl sm:text-2xl leading-tight text-[#050505]">
                          {phase.title}
                        </h3>
                      </div>
                      <p className="font-sans text-xs sm:text-[13px] leading-relaxed text-[#050505]/80">
                        {phase.description}
                      </p>
                    </div>

                    {/* Crisp white chalk spray streak across bottom edge */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 220 26"
                      className="pointer-events-none absolute -bottom-2 -left-3 w-44 sm:w-52 h-6 opacity-95 -rotate-2"
                      fill="none"
                    >
                      <path
                        d="M8 15 C 58 9, 152 8, 212 14"
                        stroke="#FFFFFF"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>
    </section>
  );
}
