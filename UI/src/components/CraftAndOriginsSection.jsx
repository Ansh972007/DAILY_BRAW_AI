import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { COLOR_CUP_VARIANTS, CRAFT_STEPS, ORIGINS_LIST } from '../data/covaCoffeeData';
import TransparentSequencePlayer from './TransparentSequencePlayer';
import SectionBackdropFX from './SectionBackdropFX';
import {
  BloomWaveText,
  BlurRevealText,
  CovaPillButton,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

export default function CraftAndOriginsSection({ onInspect }) {
  const [hoveredOrigin, setHoveredOrigin] = useState(0);
  const [cupColorIdx, setCupColorIdx] = useState(0);
  const activeColorCup = COLOR_CUP_VARIANTS[cupColorIdx] || COLOR_CUP_VARIANTS[0];

  useEffect(() => {
    COLOR_CUP_VARIANTS.forEach((v) => {
      const preload = new Image();
      preload.src = v.sheet;
    });
  }, []);

  return (
    <>
      {/* 1. Split Craft Showcase with 5-Color Background-Removed 360° Spin Sequence */}
      <section id="craft" className="scroll-mt-20 relative w-full bg-[#050807] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden">
        <SectionBackdropFX variant="craft" />
        <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Panel: Interactive 5-Color Spinning Vessel (Zero White Background!) */}
          <div className="lg:col-span-5 relative rounded-3xl bg-[#100D11]/60 backdrop-blur-xl border border-white/[0.12] p-8 sm:p-10 flex flex-col justify-between overflow-hidden min-h-[520px] shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_rgba(0,0,0,0.7)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -right-12 w-72 h-72 rounded-full blur-[90px] opacity-65 transition-all duration-500"
              style={{ background: activeColorCup.glow }}
            />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="font-condensed uppercase text-4xl sm:text-5xl text-[#E6B84D] tracking-tight">
                {activeColorCup.name}
              </span>
              <span className="text-[11px] uppercase tracking-widest text-white/55">
                360° Zero-BG
              </span>
            </div>

            <div className="relative z-10 my-auto py-4 flex flex-col items-center justify-center">
              <div className="flex flex-col items-center">
                <TransparentSequencePlayer
                  src={activeColorCup.sheet}
                  fps={12}
                  alt={`${activeColorCup.name} double-wall coffee cup spinning 360 degrees`}
                  className="h-72 sm:h-88 w-auto object-contain drop-shadow-[0_34px_55px_rgba(0,0,0,0.95)]"
                />
              </div>

              {/* Colorway Swatches */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {COLOR_CUP_VARIANTS.map((variant, idx) => {
                  const isActive = idx === cupColorIdx;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setCupColorIdx(idx)}
                      aria-label={`Select ${variant.name} spinning cup`}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-white text-[#050507] border-white scale-105 shadow-md'
                          : 'bg-black/45 text-[#D9D9D9]/75 border-white/15 hover:border-white/40'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30"
                        style={{ backgroundColor: variant.swatch }}
                      />
                      {variant.id}
                    </button>
                  );
                })}
              </div>

              <span className="mt-2.5 text-[10px] uppercase tracking-widest text-[#D9D9D9]/50">
                Drag horizontally to spin · {activeColorCup.tag}
              </span>
            </div>

            <div className="relative z-10 flex items-center justify-between text-xs text-[#D9D9D9]/65 border-t border-white/10 pt-4">
              <span>Embossed Bean Sleeve</span>
              <span className="text-[#E6B84D] font-semibold">White Base Collar</span>
            </div>
          </div>

          {/* Right Panel: Blur-to-Sharp Headline + 01/02/03 Craft Cards */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <SectionEyebrow label="ROOTED IN CRAFT" dotColor="#E6B84D" />
              <h2 className="font-condensed uppercase text-5xl sm:text-6xl lg:text-7xl text-white leading-[0.9]">
                <BlurRevealText text="BETTER COFFEE STARTS WITH HONEST ROASTING." />
              </h2>
              <p className="text-sm text-[#D9D9D9]/75 max-w-xl leading-relaxed">
                We partner directly with high-altitude estates, profiling each roast curve for
                natural sweetness and deep dark-chocolate character without needing sugar or cream.
              </p>
              <CovaPillButton
                label="OPEN 360° COLORWAY LAB"
                variant="crimson"
                onClick={() => onInspect && onInspect({ mode: 'color-spin', colorIdx: cupColorIdx })}
              />
            </div>

            {/* 3 Craft Cards (01 Origin, 02 Roast, 03 Brew) with Transparent Designer Cups */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {CRAFT_STEPS.map((step) => (
                <TiltSpotlightCard
                  key={step.num}
                  className="rounded-2xl bg-[#0D0E12] border border-white/[0.08] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="relative h-36 rounded-xl bg-black/40 border border-white/5 flex items-center justify-center overflow-hidden">
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#E6B84D] text-[#050507] text-[10px] font-bold">
                      {step.num}
                    </span>
                    <img
                      src={step.image}
                      alt={step.title}
                      loading="lazy"
                      className="h-32 w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.9)]"
                    />
                  </div>
                  <div>
                    <h3 className="font-condensed uppercase text-xl text-white">{step.title}</h3>
                    <p className="mt-1 text-[11px] text-[#D9D9D9]/65 leading-relaxed">
                      {step.copy}
                    </p>
                  </div>
                </TiltSpotlightCard>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Origins Directory ("FROM THE SOURCE") */}
      <section className="relative w-full bg-[#0C100D] border-y border-white/[0.08] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <SectionEyebrow label="FROM THE SOURCE" dotColor="#E6B84D" />
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
                <BlurRevealText text="SINGLE-ORIGIN LOTS" />
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D9D9D9]/65 max-w-sm">
              Hover any origin to preview its background-free cup edition and tasting profile.
            </p>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {ORIGINS_LIST.map((orig, idx) => {
              const active = hoveredOrigin === idx;
              return (
                <div
                  key={orig.num}
                  onMouseEnter={() => setHoveredOrigin(idx)}
                  onClick={() => onInspect && onInspect(orig.inspectPayload)}
                  className="group cursor-pointer py-6 sm:py-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-center transition-colors hover:bg-white/[0.02] px-2 sm:px-4 rounded-xl"
                >
                  <div className="md:col-span-5 flex items-baseline gap-5">
                    <span className="font-mono text-xs text-[#E6B84D]">{orig.num}</span>
                    <h3 className="font-condensed uppercase text-4xl sm:text-5xl lg:text-6xl text-white">
                      <BloomWaveText text={orig.country} />
                    </h3>
                  </div>

                  <div className="md:col-span-4">
                    <div className="text-[11px] font-semibold uppercase tracking-widest text-[#E6B84D]">
                      {orig.notes}
                    </div>
                    <p className="mt-1 text-xs text-[#D9D9D9]/70">{orig.copy}</p>
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-5">
                    <div
                      className={`h-20 w-20 rounded-2xl bg-black/45 border border-white/10 flex items-center justify-center transition-all duration-300 ${
                        active ? 'scale-110 border-[#E6B84D]/60' : 'opacity-80'
                      }`}
                    >
                      <img
                        src={orig.image}
                        alt={orig.country}
                        loading="lazy"
                        className="h-16 w-auto object-contain"
                      />
                    </div>
                    <span className="w-10 h-10 rounded-full bg-[#DF020B]/15 group-hover:bg-[#DF020B] text-[#DF020B] group-hover:text-white flex items-center justify-center transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
