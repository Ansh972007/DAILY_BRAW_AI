import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react';
import { IGNITE_STEPS } from '../data/coffeeData';

export default function HowToIgniteSection() {
  const [activeIndex, setActiveIndex] = useState(2); // [03.] expanded by default like Behance

  const prevStep = () => setActiveIndex((i) => (i - 1 + IGNITE_STEPS.length) % IGNITE_STEPS.length);
  const nextStep = () => setActiveIndex((i) => (i + 1) % IGNITE_STEPS.length);

  return (
    <section id="ignite" className="relative w-full bg-[#050505] pb-16 sm:pb-24">
      {/* Full-Width Electric Crimson Header Bar matching Behance [05] */}
      <div className="w-full bg-[#DF020B] px-4 sm:px-8 py-6 sm:py-8">
        <div className="flex items-start gap-2 sm:gap-4">
          <h2 className="font-display font-bold text-white text-5xl sm:text-8xl lg:text-[118px] leading-[0.88] tracking-[-0.045em]">
            How to Ignite
          </h2>
          <span className="font-sans text-sm sm:text-xl text-white/90 mt-1 sm:mt-3">[05]</span>
        </div>
      </div>

      {/* Vertical Numbered Step Accordion [01.] - [09.] */}
      <div className="px-4 sm:px-8 pt-6 sm:pt-10">
        {IGNITE_STEPS.map((step, idx) => {
          const isActive = activeIndex === idx;
          return (
            <div
              key={step.code}
              className="border-b border-white/[0.06] last:border-b-0"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(isActive ? -1 : idx)}
                aria-expanded={isActive}
                className="w-full py-3.5 sm:py-5 flex items-center gap-3 sm:gap-5 text-left group transition-colors"
              >
                <span
                  className={`font-sans text-[10px] sm:text-xs w-8 shrink-0 transition-colors ${
                    isActive ? 'text-[#DF020B]' : 'text-[#D9D9D9]/45 group-hover:text-[#D9D9D9]'
                  }`}
                >
                  {step.code}
                </span>

                <span
                  className={`font-display font-bold transition-all duration-300 leading-none ${
                    isActive
                      ? 'text-[#DF020B] text-3xl sm:text-6xl lg:text-[64px]'
                      : 'text-[#D9D9D9] text-xl sm:text-3xl group-hover:text-white'
                  }`}
                >
                  {step.title}
                </span>

                <span
                  className={`ml-1 inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] border text-xs transition-colors ${
                    isActive
                      ? 'border-white/40 text-white'
                      : 'border-white/25 text-[#D9D9D9]/70 group-hover:border-[#DF020B] group-hover:text-[#DF020B]'
                  }`}
                >
                  {isActive ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isActive && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="editorial-grid pt-4 pb-10 sm:pb-14 gap-y-8 items-start">
                      {/* Col 1: Circular Step Prev / Next Arrows */}
                      <div className="flex items-center gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={prevStep}
                          aria-label="Previous step"
                          className="w-11 h-11 rounded-full border border-white/25 text-white flex items-center justify-center hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={nextStep}
                          aria-label="Next step"
                          className="w-11 h-11 rounded-full border border-white/25 text-white flex items-center justify-center hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Cols 2-4: 3 Sub-Step Columns over Large Faint 1, 2, 3 Watermarks */}
                      {step.subSteps.map((sub) => (
                        <div key={sub.num} className="relative min-h-[120px] sm:min-h-[150px] pr-3">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-center justify-center font-display font-bold text-[140px] sm:text-[180px] text-white/[0.04] blur-[2px] leading-none select-none"
                          >
                            {sub.num}
                          </span>
                          <p className="relative z-10 font-sans text-xs sm:text-[13px] leading-relaxed text-[#D9D9D9]/85">
                            <span className="text-white font-semibold underline decoration-white/30 underline-offset-4">
                              {sub.heading}
                            </span>{' '}
                            {sub.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
