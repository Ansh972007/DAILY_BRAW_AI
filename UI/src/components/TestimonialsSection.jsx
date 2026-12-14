import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TESTIMONIALS } from '../data/coffeeData';

export default function TestimonialsSection() {
  const [activeIdx, setActiveIdx] = useState(1);

  const prev = () => setActiveIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setActiveIdx((i) => (i + 1) % TESTIMONIALS.length);

  const leftItem = TESTIMONIALS[(activeIdx - 1 + TESTIMONIALS.length) % TESTIMONIALS.length];
  const centerItem = TESTIMONIALS[activeIdx];
  const rightItem = TESTIMONIALS[(activeIdx + 1) % TESTIMONIALS.length];
  const bottomLeft = TESTIMONIALS[(activeIdx + 2) % TESTIMONIALS.length];

  return (
    <section
      id="reviews"
      className="relative w-full bg-[#050505] pt-16 sm:pt-24 pb-24 sm:pb-32 px-4 sm:px-8 overflow-hidden"
    >
      {/* Top Heading with Inline Red-Text Pill & White Spray Streak */}
      <div className="relative z-10 editorial-grid mb-14 sm:mb-20">
        <div className="hidden lg:block" />
        <div className="col-span-1 sm:col-span-2 lg:col-span-3 relative">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-sans text-sm sm:text-lg text-[#D9D9D9]/70">[04]</span>
            <h2 className="font-display font-bold text-[#D9D9D9] text-4xl sm:text-7xl lg:text-[98px] leading-[0.94] tracking-[-0.045em]">
              What{' '}
              <span className="inline-flex items-center justify-center align-middle mx-1 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full border border-white/25 bg-[#0a0a0a]">
                <span className="font-sans font-medium text-[10px] sm:text-[11px] tracking-normal leading-tight text-[#DF020B] text-center">
                  Reviews are written by real
                  <br className="hidden sm:block" /> people, not generated, honestly
                </span>
              </span>{' '}
              Our
              <br />
              Collectors Say
            </h2>
          </div>

          {/* Crisp White Chalk Spray Accent beneath "Say" */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 28"
            className="hidden sm:block ml-auto mr-[16%] -mt-2 w-52 h-6 opacity-90"
            fill="none"
          >
            <path
              d="M8 16 C 64 9, 178 8, 250 15"
              stroke="#FFFFFF"
              strokeWidth="9"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
            <path
              d="M24 20 C 90 14, 170 14, 232 18"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeOpacity="0.55"
            />
          </svg>
        </div>
      </div>

      {/* Staggered Depth-of-Field Quote Stage */}
      <div className="relative z-10 editorial-grid gap-y-10 items-start">
        {/* Left Blurred Quote */}
        <button
          type="button"
          onClick={prev}
          className="hidden lg:block text-left opacity-50 blur-[2.5px] hover:opacity-80 hover:blur-[1px] transition-all duration-300 pr-4"
        >
          <p className="font-display text-xl leading-snug text-[#D9D9D9]">{leftItem.quote}</p>
          <div className="mt-4 flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
              style={{ backgroundColor: leftItem.accent }}
            >
              {leftItem.initials}
            </span>
            <span className="text-xs text-[#D9D9D9]">{leftItem.author}</span>
          </div>
        </button>

        {/* Center Sharp Featured Quote */}
        <motion.div
          key={`center-${activeIdx}`}
          initial={{ opacity: 0.4, filter: 'blur(4px)', y: 8 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="col-span-1 sm:col-span-2 lg:col-span-2 px-0 sm:px-4"
        >
          <p className="font-display font-medium text-xl sm:text-2xl lg:text-[26px] leading-snug text-white max-w-xl">
            {centerItem.quote}
          </p>
          <div className="mt-4 flex items-center gap-2.5 justify-start sm:justify-center lg:justify-start">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white ring-1 ring-white/20"
              style={{ backgroundColor: centerItem.accent }}
            >
              {centerItem.initials}
            </span>
            <span className="text-xs font-medium text-[#D9D9D9]">{centerItem.author}</span>
          </div>

          {/* Lower Staggered Quote (matches Behance Emily R placement) */}
          <div className="mt-10 sm:mt-14 lg:pl-10 opacity-85">
            <p className="font-display text-base sm:text-lg leading-snug text-[#D9D9D9]/90 max-w-md">
              {bottomLeft.quote}
            </p>
            <div className="mt-3 flex items-center gap-2.5">
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-[#050505]"
                style={{ backgroundColor: bottomLeft.accent }}
              >
                {bottomLeft.initials}
              </span>
              <span className="text-xs text-[#D9D9D9]/80">{bottomLeft.author}</span>
            </div>
          </div>
        </motion.div>

        {/* Right Blurred Quote */}
        <button
          type="button"
          onClick={next}
          className="hidden lg:block text-left opacity-45 blur-[2.5px] hover:opacity-80 hover:blur-[1px] transition-all duration-300 pl-4"
        >
          <p className="font-display text-xl leading-snug text-[#D9D9D9]">{rightItem.quote}</p>
          <div className="mt-4 flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
              style={{ backgroundColor: rightItem.accent }}
            >
              {rightItem.initials}
            </span>
            <span className="text-xs text-[#D9D9D9]">{rightItem.author}</span>
          </div>
        </button>
      </div>

      {/* Carousel Arrow Controls */}
      <div className="relative z-10 editorial-grid mt-12">
        <div className="lg:col-start-3 flex items-center justify-start lg:justify-center gap-2.5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous review"
            className="w-11 h-11 rounded-full border border-white/25 text-white flex items-center justify-center hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next review"
            className="w-11 h-11 rounded-full border border-white/25 text-white flex items-center justify-center hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
