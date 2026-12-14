import { motion } from 'framer-motion';
import { EXPERIENCE_CARDS } from '../data/covaCoffeeData';
import FluidShaderBackground from './FluidShaderBackground';
import SectionBackdropFX from './SectionBackdropFX';
import AddToCartControl from './AddToCartControl';
import {
  BlurRevealText,
  CovaPillButton,
  RedactedReveal,
  RollingCounter,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

export default function ExperienceAndSpotlightSection({ onInspect, onAddToCart, cartItems = [], onUpdateQty }) {
  return (
    <>
      {/* 1. "THE MORNING EXPERIENCE" 4-Card Dark Grid (COVA dark green translated to dark obsidian/roast) */}
      <section
        id="experience"
        className="relative w-full bg-[#070A09] border-y border-white/[0.08] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden"
      >
        <SectionBackdropFX variant="experience" />
        <div className="relative z-10 max-w-[1380px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <SectionEyebrow label="THE DAILY BREW EXPERIENCE" dotColor="#E6B84D" />
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
                <BlurRevealText text="BUILT FOR EVERY HOUR." />
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D9D9D9]/70 max-w-sm">
              Engineered around pure black extraction and tactile matte packaging that moves with
              your rhythm.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {EXPERIENCE_CARDS.map((card) => (
              <TiltSpotlightCard
                key={card.num}
                className="rounded-3xl bg-[#0A0C0B]/58 backdrop-blur-xl border border-white/[0.11] p-6 sm:p-7 flex flex-col justify-between min-h-[240px] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <span className="inline-flex w-9 h-9 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 text-[#E6B84D] text-xs font-bold items-center justify-center">
                  {card.num}
                </span>
                <div className="mt-10">
                  <h3 className="font-condensed uppercase text-2xl sm:text-3xl text-white">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#D9D9D9]/70 leading-relaxed">{card.copy}</p>
                </div>
              </TiltSpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* 2. "WHO WE ARE" Editorial Story Split + Rolling Counter Stats Banner */}
      <section className="relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <SectionEyebrow label="WHO WE ARE" dotColor="#DF020B" />
            <h2 className="font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
              <BlurRevealText text="CRAFTING BLACK COFFEE WORTH SLOWING FOR." />
            </h2>
            <p className="text-sm text-[#D9D9D9]/75 leading-relaxed max-w-lg">
              Daily Brew began with one conviction: great black coffee doesn&rsquo;t need syrups
              or added sugar to hide behind. It needs 100% Arabica beans, disciplined dark roasting,
              and cold-steeped craft you look forward to pouring every morning.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="px-4 py-2 rounded-full bg-[#E6B84D] text-[#050507] font-condensed uppercase text-sm tracking-wide">
                EST. 2024 · EDITION 088
              </span>
              <CovaPillButton
                label="MEET THE VESSEL"
                variant="glass"
                onClick={() => onInspect && onInspect({ mode: '360', angleIndex: 0 })}
              />
            </div>
          </div>

          {/* Layered Isolated Cup Objects */}
          <div className="lg:col-span-6 relative h-[380px] sm:h-[440px] flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-80 h-80 rounded-full blur-[110px] opacity-45"
              style={{ background: 'radial-gradient(circle, #E6B84D 0%, transparent 72%)' }}
            />
            <motion.img
              src="/assets/collection/cup-kofee.png"
              alt="Kofee Smoke Edition cup"
              whileHover={{ scale: 1.04 }}
              onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 1 })}
              className="relative z-10 h-60 sm:h-72 w-auto object-contain -translate-x-10 sm:-translate-x-16 -rotate-12 opacity-85 drop-shadow-[0_24px_40px_rgba(0,0,0,0.9)] cursor-pointer"
            />
            <motion.img
              src="/assets/cups/cutout-1.png"
              alt="Daily Brew signature black cup"
              whileHover={{ scale: 1.05 }}
              className="relative z-20 h-72 sm:h-96 w-auto object-contain translate-x-6 sm:translate-x-10 rotate-6 drop-shadow-[0_32px_55px_rgba(0,0,0,0.95)] cursor-pointer"
              onClick={() => onInspect && onInspect({ mode: '360', angleIndex: 0 })}
            />
          </div>
        </div>
      </section>

      {/* 3. Animated Aurora Rolling Counter Banner */}
      <section className="relative w-full py-20 sm:py-24 px-4 sm:px-8 overflow-hidden border-y border-white/[0.07]">
        <SectionBackdropFX variant="craft" />

        <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div className="rounded-3xl bg-black/45 backdrop-blur-md border border-white/10 p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-[#E6B84D]">
              <RollingCounter value={12} suffix="+" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white/80 font-semibold">
              Single-Origin Harvests
            </div>
          </div>
          <div className="rounded-3xl bg-black/45 backdrop-blur-md border border-white/10 p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-[#DF020B]">
              <RollingCounter value={48} suffix="%" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white/80 font-semibold">
              Stronger Cold-Extracted Aroma
            </div>
          </div>
          <div className="rounded-3xl bg-black/45 backdrop-blur-md border border-white/10 p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-white">
              <RollingCounter value={10000} suffix="+" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white/80 font-semibold">
              Daily Black Coffee Drinkers
            </div>
          </div>
        </div>
      </section>

      {/* 4. Signature Drink Spotlight (COVA step_6_shot_11 in Dark Crimson + Crema Gold) */}
      <section className="relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Isolated Ice-Splash Cup + Floating Lid */}
          <div className="lg:col-span-6 relative rounded-3xl bg-[#0D0E12] border border-white/[0.08] p-8 flex flex-col items-center justify-center min-h-[460px] overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.16), rgba(223,2,11,0.12) 45%, transparent 72%)',
              }}
            />
            <span className="relative z-10 self-start mb-4 px-3.5 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-white">
              ★ MOST ORDERED THIS MONTH
            </span>

            <div className="relative z-10 my-auto flex flex-col items-center">
              <motion.img
                src="/assets/cups/lid-cutout.png"
                alt=""
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-40 sm:w-48 -mb-5 z-20 drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)]"
              />
              <img
                src="/assets/objects/ice-cup-object.png"
                alt="Flash Iced Black Coffee"
                loading="lazy"
                className="h-72 sm:h-80 w-auto object-contain drop-shadow-[0_32px_50px_rgba(0,0,0,0.95)]"
              />
            </div>
          </div>

          {/* Right Panel: Bold Crimson & Crema Spec Card */}
          <div className="lg:col-span-6 relative rounded-3xl bg-gradient-to-br from-[#DF020B] via-[#B4020A] to-[#4A0609] p-8 sm:p-10 flex flex-col justify-between text-white overflow-hidden">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 text-[11px] font-semibold uppercase tracking-widest">
                • SIGNATURE DRINK
              </span>
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl leading-[0.88]">
                <RedactedReveal barColor="#050507">FLASH ICED</RedactedReveal>
                <br />
                BLACK RISE.
              </h2>
              <span className="font-script text-3xl sm:text-4xl text-[#E6B84D] inline-block mt-1 -rotate-3">
                Addictive.
              </span>
            </div>

            <div className="relative z-10 my-8 divide-y divide-white/20 border-y border-white/20 text-sm">
              <div className="py-3.5 flex items-center gap-4">
                <span className="font-mono text-xs text-[#E6B84D]">01</span>
                <span className="font-medium">Double dark espresso extraction</span>
              </div>
              <div className="py-3.5 flex items-center gap-4">
                <span className="font-mono text-xs text-[#E6B84D]">02</span>
                <span className="font-medium">Crystal slow-melt ice lock</span>
              </div>
              <div className="py-3.5 flex items-center gap-4">
                <span className="font-mono text-xs text-[#E6B84D]">03</span>
                <span className="font-medium">Matte black double-wall vessel</span>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div>
                <span className="font-condensed text-5xl sm:text-6xl">₹540</span>
                <span className="ml-2 text-xs text-white/75 line-through">MRP ₹600</span>
              </div>
              <AddToCartControl
                item={{
                  id: 'classic-cold-brew-6pk',
                  variantKey: 'classic-cold-brew-6pk::SPOTLIGHT',
                  title: 'DAILY BREW CLASSIC COLD BREW (6-PACK)',
                  subtitle: '200 ml × 6 Bottles · 150 mg Caffeine',
                  priceValue: 540,
                  image: '/assets/collection/cup-iced-noir.png',
                }}
                cartItems={cartItems}
                onAddToCart={onAddToCart}
                onUpdateQty={onUpdateQty}
                label="ADD TO CART"
                variant="gold"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
