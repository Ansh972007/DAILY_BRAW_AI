import { useState } from 'react';
import { COLLECTION_CUPS } from '../data/covaCoffeeData';
import FluidShaderBackground from './FluidShaderBackground';
import SectionBackdropFX from './SectionBackdropFX';
import AlphaVideo360Player from './AlphaVideo360Player';
import {
  BlurRevealText,
  CovaPillButton,
  KineticMaskTitle,
  ParallaxFloatImage,
  RedactedReveal,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

const CUP_FILTERS = [
  { id: 'all', label: 'ALL EDITIONS (12)' },
  { id: 'ceramic', label: 'CERAMIC & MATTE' },
  { id: 'botanical', label: 'BOTANICAL ART' },
  { id: 'iced', label: 'ICED CRYSTAL' },
];

export default function FavoritesAndBannerSection({ onInspect, onAddToCart }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const marqueePhrase = 'BREW BETTER · DRINK BLACK · MORNING ENERGY · ZERO COMPROMISE · ';
  const filteredCups =
    activeFilter === 'all'
      ? COLLECTION_CUPS
      : COLLECTION_CUPS.filter((c) => c.category === activeFilter);

  return (
    <>
      {/* 1. Kinetic Marquee Strip */}
      <div className="marquee-wrapper w-full bg-[#0A0B0E] border-y border-white/[0.07] py-4 overflow-hidden select-none">
        <div className="animate-marquee items-center">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="font-condensed uppercase text-2xl sm:text-4xl tracking-wider text-white/90 mx-4 flex items-center gap-6"
            >
              <span>{marqueePhrase}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Full Designer Cup Collection Showcase (All Background-Removed Cups) */}
      <section id="favorites" className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden">
        <SectionBackdropFX variant="collection" />
        <div className="relative z-10 max-w-[1380px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
            <div>
              <SectionEyebrow label="SIGNATURE VESSELS" dotColor="#E6B84D" />
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl lg:text-8xl text-white leading-[0.88]">
                <KineticMaskTitle text="THE CUP COLLECTION" />
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D9D9D9]/70 max-w-sm leading-relaxed">
              Every edition from the collection cleanly isolated without studio backgrounds, each with
              interactive 360° view &amp; instant INR ordering.
            </p>
          </div>

          <div className="mb-8 flex flex-wrap items-center gap-2">
            {CUP_FILTERS.map((f) => {
              const isSelected = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-wider border transition-all ${
                    isSelected
                      ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                      : 'bg-white/[0.04] text-[#D9D9D9]/80 border-white/12 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredCups.map((item, idx) => (
              <TiltSpotlightCard
                key={item.id}
                onClick={() => onInspect && onInspect(item.inspectPayload)}
                className="group cursor-pointer rounded-3xl bg-[#0C0D12]/55 backdrop-blur-xl border border-white/[0.11] hover:border-[#E6B84D]/40 p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span
                    className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: item.badgeColor,
                      color: item.badgeColor === '#DF020B' ? '#FFFFFF' : '#050507',
                    }}
                  >
                    {item.badge}
                  </span>
                  <span className="text-[11px] text-[#E6B84D]/85 font-mono">360° VIEW</span>
                </div>

                <div className="relative z-10 h-64 sm:h-72 my-4 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full blur-2xl opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                    style={{ background: item.glow }}
                  />
                  <ParallaxFloatImage
                    src={item.image}
                    alt={item.title}
                    delay={idx * 0.04}
                    className="relative z-10 h-56 sm:h-64 w-auto object-contain drop-shadow-[0_28px_40px_rgba(0,0,0,0.95)]"
                  />
                </div>

                <div className="relative z-10">
                  <h3 className="font-condensed uppercase text-2xl sm:text-3xl text-white tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#D9D9D9]/65">{item.notes}</p>
                  <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between gap-2">
                    <span className="font-condensed text-2xl sm:text-3xl text-white">
                      {item.price}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onAddToCart && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart({
                              id: item.id,
                              variantKey: `${item.id}::350ml`,
                              title: item.title,
                              subtitle: `350ml · ${item.notes}`,
                              priceValue: item.priceValue,
                              image: item.image,
                            });
                          }}
                          className="px-3 py-2 rounded-full bg-white/[0.07] hover:bg-[#E6B84D] hover:text-[#050507] border border-white/15 text-[10px] font-bold uppercase tracking-wider text-white transition-colors"
                        >
                          + ADD
                        </button>
                      )}
                      <CovaPillButton
                        label={item.cta}
                        variant={item.badgeColor === '#E6B84D' ? 'gold' : 'crimson'}
                      />
                    </div>
                  </div>
                </div>
              </TiltSpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Full-Bleed Dark Shader Statement Banner with Interactive BlackCup3D */}
      <section className="relative w-full min-h-[540px] sm:min-h-[620px] flex items-center px-4 sm:px-8 py-20 overflow-hidden border-y border-white/[0.07]">
        <FluidShaderBackground className="absolute inset-0 z-0" variant="crimson" showBeans intensity={1.4} />

        <div className="relative z-10 max-w-[1380px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <SectionEyebrow label="BLACK COFFEE STANDARD" dotColor="#DF020B" />
            <h2 className="font-condensed uppercase text-5xl sm:text-7xl lg:text-[92px] leading-[0.88] text-white">
              <RedactedReveal barColor="#DF020B">WHEN THE DAY</RedactedReveal>
              <br />
              CALLS FOR <span className="text-[#E6B84D]">PURE</span>
              <br />
              MOMENTUM.
            </h2>
            <p className="text-sm text-[#D9D9D9]/80 max-w-md leading-relaxed">
              Watch roasted coffee beans spiral into pure vessel form — rendered with full alpha
              transparency directly over our WebGL liquid shader.
            </p>
            <CovaPillButton label="DISCOVER CRAFT" variant="gold" href="#craft" />
          </div>

          <div className="lg:col-span-6 flex items-center justify-center relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-80 h-80 rounded-full blur-[110px] opacity-55"
              style={{ background: 'radial-gradient(circle, rgba(164,19,34,0.42) 0%, rgba(212,175,90,0.22) 55%, transparent 72%)' }}
            />
            <AlphaVideo360Player
              src="/assets/videos/starbucks-beans-morph-alpha.mp4"
              poster="/assets/cups/cutout-1.png"
              mode="auto"
              playbackRate={1.0}
              className="relative z-10 h-[370px] w-[208px] sm:h-[480px] sm:w-[270px] drop-shadow-[0_38px_65px_rgba(0,0,0,0.95)]"
              onCupClick={() => onInspect && onInspect({ mode: 'morph' })}
              alt="Spiraling roasted coffee beans forming a black Starbucks cup"
            />
          </div>
        </div>
      </section>
    </>
  );
}
