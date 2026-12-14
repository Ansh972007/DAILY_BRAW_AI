import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Flame, Play, Compass } from 'lucide-react';
import { BEAN_PACKETS, RTD_CANS } from '../data/covaCoffeeData';
import FluidShaderBackground from './FluidShaderBackground';
import {
  BloomWaveText,
  BlurRevealText,
  CovaPillButton,
  RedactedReveal,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

export default function BeansShowcaseSection({ onInspect, onAddToCart }) {
  const [selectedBeanIdx, setSelectedBeanIdx] = useState(0);
  const activeBean = BEAN_PACKETS[selectedBeanIdx] || BEAN_PACKETS[0];

  return (
    <section
      id="beans"
      className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden border-t border-white/[0.06]"
    >
      {/* Vibrant Amber/Caramel & Coferium Gold Liquid Silk Shader */}
      <FluidShaderBackground className="absolute inset-0 z-0 opacity-90" variant="beans" showBeans intensity={1.3} />

      <div className="relative z-10 max-w-[1380px] mx-auto space-y-16 sm:space-y-24">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <SectionEyebrow label="WHOLE BEAN & RESERVE DROP" dotColor="#FACC15" />
            <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl lg:text-8xl text-white leading-[0.88]">
              <BlurRevealText text="COFERIUM ORIGIN SERIES" />
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#D9D9D9]/70 max-w-md leading-relaxed">
            Small-lot whole beans and ready-to-drink cold brews engineered for zero-sugar depth.
            Explore the flagship multi-origin campaign, inspect every 1 KG pouch color, and watch the swirl roast reveal.
          </p>
        </div>

        {/* PART 1: First — Multi-Packet Campaign Advertise Video + Typography */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl bg-[#0C0D12]/60 border border-white/[0.12] p-5 sm:p-8 lg:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_32px_90px_rgba(0,0,0,0.75)] backdrop-blur-xl">
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-[320px] sm:max-w-[360px] aspect-[9/16] rounded-[26px] overflow-hidden border border-white/15 bg-black shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
              <video
                src="/assets/videos/beans-multi-ad.mp4"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-white">
                  <Play className="w-2.5 h-2.5 fill-current text-[#FACC15]" />
                  Multi-Pack Campaign
                </span>
                <span className="text-[10px] font-mono text-white/60">1 KG SERIES</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/35 text-[11px] font-semibold uppercase tracking-widest text-[#E6B84D]">
              <Sparkles className="w-3 h-3" /> 5 Origins · 1 KG Whole Bean
            </div>
            <RedactedReveal barColor="#E6B84D">
              <h3 className="font-condensed uppercase text-4xl sm:text-6xl text-white leading-[0.9]">
                WILD HARVEST TO CITY ESPRESSO.
              </h3>
            </RedactedReveal>
            <p className="text-sm text-[#D9D9D9]/75 max-w-xl leading-relaxed">
              From sun-drenched Brasilian canopies to high-altitude Nicaraguan volcanic ridges — every Coferium 1 KG
              pouch seals single-origin crema inside foil-locked aroma valves.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {[
                { label: 'Pack Size', val: '1000g Valve Foil' },
                { label: 'Grind Profile', val: 'Whole Bean Arabica' },
                { label: 'Roast Window', val: 'Small-Batch 48h' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-4 py-3"
                >
                  <div className="text-[10px] uppercase tracking-widest text-[#D9D9D9]/50">{stat.label}</div>
                  <div className="mt-1 font-condensed uppercase text-lg text-white">{stat.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* PART 2: Interactive Packet Item Cutout + Roast Color Switcher + Bean Swirl Preview Video */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Interactive Item Stage + Color Variant Switcher */}
          <div className="lg:col-span-7 rounded-3xl bg-[#0C0D12]/58 backdrop-blur-xl border border-white/[0.12] p-6 sm:p-9 flex flex-col justify-between relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_rgba(0,0,0,0.7)]">
            {/* Dynamic roast accent glow */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeBean.id + '-glow'}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 0.9, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-96 h-96 rounded-full blur-[110px]"
                style={{ background: activeBean.glow }}
              />
            </AnimatePresence>

            {/* Color Variant Pills (Uilora sliding pill) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9D9D9]/55">
                  SELECT PACK EDITION
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {BEAN_PACKETS.map((bean, idx) => {
                    const active = idx === selectedBeanIdx;
                    return (
                      <button
                        key={bean.id}
                        type="button"
                        onClick={() => setSelectedBeanIdx(idx)}
                        className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 ${
                          active ? 'text-[#050507]' : 'text-[#D9D9D9]/75 hover:text-white border border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="bean-color-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full shadow-md"
                            style={{ backgroundColor: bean.accent }}
                          />
                        )}
                        <span
                          className="relative z-10 w-2.5 h-2.5 rounded-full border border-black/30"
                          style={{ backgroundColor: bean.swatch }}
                        />
                        <span className="relative z-10">{bean.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-white/70">
                TRANSPARENT CUTOUT
              </span>
            </div>

            {/* Middle Split: Floating Transparent Bag Cutout + Animated Font Specs */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center my-8">
              <div className="md:col-span-6 h-72 sm:h-88 flex items-center justify-center relative">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBean.id + '-img'}
                    initial={{ opacity: 0, y: 24, scale: 0.9, rotate: -4 }}
                    animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, y: -20, scale: 0.92, rotate: 4 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className="relative flex items-center justify-center"
                  >
                    <motion.img
                      src={activeBean.image}
                      alt={activeBean.name}
                      animate={{ y: [0, -8, 0] }}
                      transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-64 sm:h-80 w-auto object-contain drop-shadow-[0_32px_55px_rgba(0,0,0,0.95)]"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="md:col-span-6 space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBean.id + '-text'}
                    initial={{ opacity: 0, x: 14, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, x: -12, filter: 'blur(4px)' }}
                    transition={{ duration: 0.32 }}
                    className="space-y-3"
                  >
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold text-[#050507]"
                      style={{ backgroundColor: activeBean.accent }}
                    >
                      <Flame className="w-3 h-3" /> {activeBean.roast}
                    </span>
                    <h3 className="font-condensed uppercase text-4xl sm:text-5xl text-white leading-[0.92]">
                      <BloomWaveText text={activeBean.name} />
                    </h3>
                    <p className="text-xs uppercase tracking-widest text-[#D9D9D9]/55">{activeBean.subtitle}</p>
                    <p className="text-sm text-[#D9D9D9]/85 leading-relaxed">{activeBean.notes}</p>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <span className="font-condensed text-3xl text-white">{activeBean.price}</span>
                      {onAddToCart && (
                        <button
                          type="button"
                          onClick={() =>
                            onAddToCart({
                              id: activeBean.id,
                              variantKey: `${activeBean.id}::1kg`,
                              title: activeBean.name,
                              subtitle: activeBean.subtitle,
                              priceValue: activeBean.priceValue,
                              image: activeBean.image,
                            })
                          }
                          className="px-4 py-2 rounded-full bg-white text-[#050507] hover:bg-[#E6B84D] text-[11px] font-bold uppercase tracking-wider transition-colors"
                        >
                          + ADD BAG
                        </button>
                      )}
                      <CovaPillButton
                        label="INSPECT VESSELS"
                        variant="gold"
                        onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 0 })}
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between text-[11px] text-[#D9D9D9]/50 border-t border-white/[0.08] pt-4">
              <span>Nitrogen-Flushed Freshness</span>
              <span style={{ color: activeBean.accent }}>Tap swatches to preview colorway</span>
            </div>
          </div>

          {/* Right Card: Item Preview Video (Yellow Paradise Bean Swirl) */}
          <div className="lg:col-span-5 rounded-3xl bg-[#0C0D12]/58 backdrop-blur-xl border border-white/[0.12] p-6 sm:p-8 flex flex-col justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_rgba(0,0,0,0.7)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#FACC15]" />
                <span className="text-xs font-semibold uppercase tracking-widest text-white">
                  Roast Swirl Preview
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#FACC15]">YELLOW PARADISE</span>
            </div>

            <div className="relative mx-auto w-full max-w-[300px] aspect-[9/16] rounded-[24px] overflow-hidden border border-white/15 bg-black shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
              <video
                src="/assets/videos/beans-yellow-preview.mp4"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            </div>

            <p className="mt-4 text-xs text-[#D9D9D9]/65 leading-relaxed text-center">
              3D roasted bean orbit &amp; foil pouch inspection from the Brasil Yellow Paradise 1 KG batch.
            </p>
          </div>
        </div>

        {/* PART 3: Chilled Ready-to-Drink Reserve Row (Suntory BOSS Cut from 8.1s + Nescafé Cold Brew) */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <SectionEyebrow label="CHILLED READY-TO-DRINK" dotColor="#DF020B" />
              <h3 className="mt-2 font-condensed uppercase text-4xl sm:text-5xl text-white">
                COLD CAN DROP
              </h3>
            </div>
            <span className="text-xs text-[#D9D9D9]/60">
              Precision-trimmed product showcase · Zero-background can cutouts
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {RTD_CANS.map((can) => (
              <TiltSpotlightCard
                key={can.id}
                className="rounded-3xl bg-[#0C0D12]/58 backdrop-blur-xl border border-white/[0.11] hover:border-white/25 p-5 sm:p-6 transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  {/* Product Video Bezel */}
                  <div className="sm:col-span-5 relative aspect-[9/16] max-h-[320px] mx-auto w-full rounded-2xl overflow-hidden border border-white/15 bg-black">
                    <video
                      src={can.video}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#050507]"
                      style={{ backgroundColor: can.accent }}
                    >
                      {can.badge}
                    </span>
                  </div>

                  {/* Transparent Can Object + Typography */}
                  <div className="sm:col-span-7 flex flex-col justify-between h-full py-1 space-y-4">
                    <div className="flex items-center justify-center sm:justify-start">
                      <motion.img
                        src={can.canImage}
                        alt={can.title}
                        whileHover={{ scale: 1.08, rotate: -3 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                        className="h-44 sm:h-48 w-auto object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.95)]"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9D9D9]/55">
                        {can.brand}
                      </span>
                      <h4 className="mt-1 font-condensed uppercase text-3xl text-white leading-none">
                        {can.title}
                      </h4>
                      <p className="mt-2 text-xs text-[#D9D9D9]/70 leading-relaxed">{can.copy}</p>
                      <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                        <span className="font-condensed text-2xl text-white">{can.price}</span>
                        {onAddToCart && (
                          <button
                            type="button"
                            onClick={() =>
                              onAddToCart({
                                id: can.id,
                                variantKey: `${can.id}::rtd`,
                                title: can.title,
                                subtitle: can.brand,
                                priceValue: can.priceValue,
                                image: can.canImage,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-full bg-[#DF020B] hover:bg-[#b80209] text-white text-[10px] font-bold uppercase tracking-wider transition-colors"
                          >
                            + ADD CAN
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </TiltSpotlightCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
