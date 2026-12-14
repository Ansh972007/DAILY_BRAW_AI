import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MENU_ITEMS, MENU_TABS } from '../data/covaCoffeeData';
import AlphaVideo360Player from './AlphaVideo360Player';
import SectionBackdropFX from './SectionBackdropFX';
import { CovaPillButton, KineticMaskTitle, SectionEyebrow } from './MotionPrimitives';

export default function StickyMenuSection({ onInspect, onAddToCart }) {
  const [activeTab, setActiveTab] = useState('ICED');
  const items = MENU_ITEMS[activeTab] || [];

  return (
    <section id="menu" className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden">
      <SectionBackdropFX variant="menu" />
      <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Sticky Column: Category Pills + Live Transparent Pour Sequence */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <SectionEyebrow label="THE COFFEE RISE MENU" dotColor="#DF020B" />
          <h2 className="font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
            <KineticMaskTitle text="BUILT FOR BLACK COFFEE PURISTS." />
          </h2>

          <div className="flex flex-wrap gap-2">
            {MENU_TABS.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`relative px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-wider border transition-colors ${
                    isSelected
                      ? 'text-[#050507] border-[#E6B84D]'
                      : 'text-[#D9D9D9]/80 border-white/15 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="menu-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#E6B84D] -z-0"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[#050507]' : 'bg-[#DF020B]'
                      }`}
                    />
                    {tab}
                  </span>
                </button>
              );
            })}
          </div>

          <CovaPillButton
            label="INSPECT 360° VESSEL"
            variant="crimson"
            onClick={() => onInspect && onInspect({ mode: 'live-3d' })}
          />

          {/* Interactive 360° Kofee Smoke Edition Vessel beneath Sticky Menu Controls */}
          <div className="hidden lg:flex pt-2 justify-center relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full blur-[80px] opacity-40"
              style={{ background: 'radial-gradient(circle, rgba(164,19,34,0.38) 0%, rgba(212,175,90,0.16) 55%, transparent 70%)' }}
            />
            <AlphaVideo360Player
              src="/assets/videos/kofee-360-alpha.mp4"
              poster="/assets/collection/cup-kofee.png"
              mode="auto"
              autoSpinSeconds={11}
              className="relative z-10 h-72 w-[184px] drop-shadow-[0_30px_50px_rgba(0,0,0,0.95)]"
              interactive
              onClick={() => onInspect && onInspect({ mode: 'live-3d' })}
              ariaLabel="Kofee Smoke Edition 360 preview"
            />
          </div>
        </div>

        {/* Right Column: Active Category Header + Horizontal-Ruled Menu Rows */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0C0D12]/58 backdrop-blur-xl border border-white/[0.12] p-6 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_rgba(0,0,0,0.7)]">
          <div className="flex items-baseline justify-between border-b border-white/10 pb-4 mb-2">
            <h3 className="font-condensed uppercase text-4xl sm:text-6xl text-white">
              {activeTab}
            </h3>
            <span className="text-[11px] uppercase tracking-widest text-[#E6B84D] font-semibold">
              MADE TO ORDER
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="divide-y divide-white/[0.08]"
            >
              {items.map((item) => (
                <div
                  key={item.name}
                  className="py-5 sm:py-6 flex items-center justify-between gap-4 group"
                >
                  <div>
                    <h4 className="font-condensed uppercase text-2xl sm:text-3xl text-white group-hover:text-[#E6B84D] transition-colors">
                      {item.name}
                    </h4>
                    <p className="mt-1 text-xs text-[#D9D9D9]/60">{item.meta}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-4 py-1.5 rounded-full bg-[#191B22] border border-white/10 group-hover:border-[#DF020B]/60 font-condensed text-xl sm:text-2xl text-white transition-colors">
                      {item.price}
                    </span>
                    {onAddToCart && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddToCart({
                            id: item.id || item.name,
                            variantKey: `${item.id || item.name}::${activeTab}`,
                            title: item.name,
                            subtitle: `${activeTab} · ${item.meta}`,
                            priceValue: item.priceValue,
                            image:
                              activeTab === 'ICED'
                                ? '/assets/collection/cup-iced-noir.png'
                                : activeTab === 'WHOLE BEAN'
                                ? '/assets/beans/packet-yellow.png'
                                : '/assets/cups/cutout-1.png',
                          })
                        }
                        className="px-3 py-2 rounded-full bg-[#DF020B]/15 hover:bg-[#DF020B] border border-[#DF020B]/40 text-[10px] font-bold uppercase tracking-wider text-white transition-colors"
                      >
                        + ADD
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
