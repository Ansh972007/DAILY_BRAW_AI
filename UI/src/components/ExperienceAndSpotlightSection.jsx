import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  Coffee,
  Droplets,
  Eye,
  Flame,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { EXPERIENCE_CARDS } from '../data/covaCoffeeData';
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

const EXPERIENCE_VISUALS = {
  '01': {
    image: '/assets/frames/pour-start.png',
    tag: '06:30 AM · 150MG CAFFEINE',
    accent: '#E6B84D',
    glow: 'rgba(230, 184, 77, 0.24)',
    inspect: { mode: '360', angleIndex: 0 },
    actionLabel: 'Inspect Pour',
  },
  '02': {
    image: '/assets/collection/cup-kofee.png',
    tag: '360° DOUBLE-WALL MATTE',
    accent: '#D4AF5A',
    glow: 'rgba(212, 175, 90, 0.24)',
    inspect: { mode: 'collection', collectionIdx: 1 },
    actionLabel: 'View Kofee Vessel',
  },
  '03': {
    image: '/assets/frames/pour-ice.png',
    tag: '-2°C SLOW-MELT EXTRACTION',
    accent: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.22)',
    inspect: { mode: 'collection', collectionIdx: 10 },
    actionLabel: 'Inspect Iced Edition',
  },
  '04': {
    image: '/assets/beans/can-boss.png',
    tag: '0G SUGAR · CRISP FINISH',
    accent: '#DF020B',
    glow: 'rgba(223, 2, 11, 0.25)',
    inspect: { mode: 'live-3d' },
    actionLabel: 'Inspect Can & Brew',
  },
};

const STORY_CHAPTERS = [
  {
    id: 'harvest',
    num: '01',
    title: 'ESTATE HARVEST',
    badge: 'CHIKMAGALUR & COLOMBIA · 1,450M',
    headline: 'HIGH-ALTITUDE 100% ARABICA',
    description:
      'Every bottle and bag begins on shaded volcanic slopes where slow cherry maturation packs deeper cocoa, roasted hazelnut, and dark stone-fruit aromatics into each bean.',
    video: '/assets/videos/beans-macro.mp4',
    poster: '/assets/textures/real-roastery-bg.jpg',
    foregroundImage: '/assets/objects/bean-object.png',
    secondaryImage: '/assets/beans/packet-yellow.png',
    stats: [
      { label: 'ELEVATION', value: '1,450M+' },
      { label: 'VARIETAL', value: '100% Arabica' },
      { label: 'SUGAR ADDED', value: '0.0g' },
    ],
    inspect: { mode: 'collection', collectionIdx: 0 },
  },
  {
    id: 'roast',
    num: '02',
    title: 'DRUM ROASTING',
    badge: 'BATCH 088 · MEDIUM-DARK CURVE',
    headline: 'SMALL-BATCH FLAME PRECISION',
    description:
      'We roast in controlled micro-lots until natural oils caramelize just past first crack — unlocking bittersweet dark chocolate body without burnt bitterness.',
    video: '/assets/videos/real-roastery-bg.mp4',
    poster: '/assets/textures/real-roastery-bg.jpg',
    foregroundImage: '/assets/frames/pour-start.png',
    secondaryImage: '/assets/beans/packet-purple.png',
    stats: [
      { label: 'ROAST DROP', value: '209°C' },
      { label: 'FRESHNESS', value: '48h Packed' },
      { label: 'AROMA LOCK', value: 'Nitrogen Flush' },
    ],
    inspect: { mode: '360', angleIndex: 2 },
  },
  {
    id: 'steep',
    num: '03',
    title: '18H COLD STEEP',
    badge: 'TRIPLE MICRO-FILTERED · 4°C',
    headline: 'VELVET BLACK EXTRACTION',
    description:
      'Coarse-ground Arabica steeps slowly in chilled purified water for 18 hours, cutting acidity by over 60% while amplifying natural chocolate sweetness.',
    video: '/assets/videos/coffee-pour.mp4',
    poster: '/assets/frames/pour-stream.png',
    foregroundImage: '/assets/objects/pour-cup-object.png',
    secondaryImage: '/assets/frames/pour-ice.png',
    stats: [
      { label: 'STEEP TIME', value: '18 Hours' },
      { label: 'CALORIES', value: '5 kcal' },
      { label: 'CAFFEINE', value: '150 mg' },
    ],
    inspect: { mode: 'live-3d' },
  },
  {
    id: 'ritual',
    num: '04',
    title: 'BESPOKE VESSELS',
    badge: 'MATTE EDITION · STUDIO DESIGNED',
    headline: 'POURED FOR DAILY BUILDERS',
    description:
      'From double-wall insulated Kofee Smoke cups to pocket-ready cold brew cans, Daily Brew turns your desk coffee into a deliberate creative ritual.',
    video: '/assets/videos/cafe-mood.mp4',
    poster: '/assets/textures/real-roastery-bg.jpg',
    foregroundImage: '/assets/cups/cutout-1.png',
    secondaryImage: '/assets/collection/cup-kofee.png',
    stats: [
      { label: 'THERMAL HOLD', value: '4h Chilled' },
      { label: 'FINISH', value: 'Matte Grip' },
      { label: 'COMMUNITY', value: '10,000+' },
    ],
    inspect: { mode: 'collection', collectionIdx: 1 },
  },
];

export default function ExperienceAndSpotlightSection({
  onInspect,
  onAddToCart,
  cartItems = [],
  onUpdateQty,
}) {
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const activeChapter = STORY_CHAPTERS[activeChapterIdx] || STORY_CHAPTERS[0];

  const scrollToMenu = () => {
    const el = document.getElementById('menu');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* 1. "THE DAILY BREW EXPERIENCE" 4-Card Visual Vignette Grid */}
      <section
        id="experience"
        className="scroll-mt-20 relative w-full bg-[#070A09] border-y border-white/[0.08] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden"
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
            <p className="text-xs sm:text-sm text-[#D9D9D9]/70 max-w-sm leading-relaxed">
              Visual craft from bean to glass — pure black extraction, zero added sugar, and tactile
              matte vessels built to move with your day.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {EXPERIENCE_CARDS.map((card) => {
              const visual = EXPERIENCE_VISUALS[card.num] || EXPERIENCE_VISUALS['01'];
              return (
                <TiltSpotlightCard
                  key={card.num}
                  className="group relative rounded-3xl bg-[#0B0D0C]/75 backdrop-blur-xl border border-white/[0.11] hover:border-white/25 p-5 sm:p-6 flex flex-col justify-between min-h-[340px] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)] transition-colors"
                >
                  {/* Ambient radial aura behind visual */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full blur-[70px] opacity-55 group-hover:opacity-90 transition-opacity duration-500"
                    style={{ background: `radial-gradient(circle, ${visual.glow} 0%, transparent 70%)` }}
                  />

                  {/* Top badge + number */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex w-9 h-9 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 text-[#E6B84D] text-xs font-bold items-center justify-center shrink-0">
                      {card.num}
                    </span>
                    <span
                      className="px-2.5 py-1 rounded-full bg-black/55 border border-white/12 text-[9px] font-mono uppercase tracking-[0.14em]"
                      style={{ color: visual.accent }}
                    >
                      {visual.tag}
                    </span>
                  </div>

                  {/* Visual Focal Stage */}
                  <div className="relative z-10 my-4 h-36 flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="w-28 h-28 rounded-full border border-white/[0.08] bg-white/[0.02] flex items-center justify-center"
                    />
                    <img
                      src={visual.image}
                      alt={card.title}
                      loading="lazy"
                      className="absolute h-36 w-auto object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.92)] group-hover:scale-108 group-hover:-translate-y-1 transition-transform duration-500"
                    />
                  </div>

                  {/* Bottom Copy + Interactive Inspect Trigger */}
                  <div className="relative z-10">
                    <h3 className="font-condensed uppercase text-2xl sm:text-3xl text-white group-hover:text-[#E6B84D] transition-colors">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#D9D9D9]/72 leading-relaxed">{card.copy}</p>

                    <button
                      type="button"
                      onClick={() => onInspect && onInspect(visual.inspect)}
                      className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75 hover:text-[#E6B84D] transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#E6B84D]" />
                      <span>{visual.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TiltSpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. "WHO WE ARE" Interactive Visual Story Reel & Cinema Stage */}
      <section id="story" className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-0 w-[420px] h-[420px] rounded-full blur-[150px] opacity-20"
          style={{ background: 'radial-gradient(circle, #DF020B 0%, transparent 72%)' }}
        />

        <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Story + Interactive 4-Chapter Timeline */}
          <div className="lg:col-span-6 space-y-6">
            <SectionEyebrow label="OUR STORY · WHO WE ARE" dotColor="#DF020B" />
            <h2 className="font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
              <BlurRevealText text="CRAFTING BLACK COFFEE WORTH SLOWING FOR." />
            </h2>
            <p className="text-sm text-[#D9D9D9]/78 leading-relaxed max-w-xl">
              Daily Brew began with one conviction: real black coffee never needs syrups or added
              sugar to hide behind. Select a chapter below to step inside our roastery, 18-hour
              cold-steep tanks, and custom matte vessel studio.
            </p>

            {/* Interactive Chapter Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {STORY_CHAPTERS.map((chap, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => setActiveChapterIdx(idx)}
                    className={`group text-left rounded-2xl px-3.5 py-3 border transition-all ${
                      isActive
                        ? 'bg-[#E6B84D]/15 border-[#E6B84D] shadow-[0_12px_28px_rgba(230,184,77,0.16)]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          isActive ? 'text-[#E6B84D]' : 'text-white/45'
                        }`}
                      >
                        {chap.num}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? 'bg-[#E6B84D] animate-pulse' : 'bg-white/20'
                        }`}
                      />
                    </div>
                    <div
                      className={`mt-1.5 font-condensed uppercase text-sm tracking-wide leading-tight ${
                        isActive ? 'text-white' : 'text-white/70 group-hover:text-white'
                      }`}
                    >
                      {chap.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Chapter Narrative Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeChapter.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24 }}
                className="rounded-3xl bg-white/[0.035] border border-white/10 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#E6B84D]">
                    <Sparkles className="w-3.5 h-3.5" />
                    {activeChapter.badge}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">
                    CHAPTER {activeChapter.num} / 04
                  </span>
                </div>

                <h3 className="font-condensed uppercase text-2xl sm:text-3xl text-white tracking-wide">
                  {activeChapter.headline}
                </h3>
                <p className="text-xs sm:text-sm text-[#D9D9D9]/75 leading-relaxed">
                  {activeChapter.description}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10">
                  {activeChapter.stats.map((st) => (
                    <div key={st.label}>
                      <div className="text-[9px] font-mono uppercase tracking-[0.16em] text-white/45">
                        {st.label}
                      </div>
                      <div className="mt-0.5 font-condensed text-lg sm:text-xl text-white">
                        {st.value}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <span className="px-4 py-2 rounded-full bg-[#E6B84D] text-[#050507] font-condensed uppercase text-sm tracking-wide font-semibold">
                EST. 2024 · EDITION 088
              </span>
              <CovaPillButton
                label="INSPECT VESSEL 360°"
                variant="glass"
                onClick={() => onInspect && onInspect(activeChapter.inspect)}
              />
              <button
                type="button"
                onClick={scrollToMenu}
                className="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold uppercase tracking-wider text-white/85 transition-colors inline-flex items-center gap-1.5"
              >
                <span>EXPLORE MENU</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#E6B84D]" />
              </button>
            </div>
          </div>

          {/* Right Column: Live Video Cinema & Layered Vessel Stage */}
          <div className="lg:col-span-6">
            <div className="relative rounded-[32px] bg-[#0B0C10] border border-white/[0.14] overflow-hidden min-h-[460px] sm:min-h-[540px] flex flex-col justify-between p-5 sm:p-7 shadow-[0_36px_90px_rgba(0,0,0,0.85)]">
              {/* Looping muted ambient story film behind visual showcase */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeChapter.video}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0"
                >
                  <video
                    src={activeChapter.video}
                    poster={activeChapter.poster}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-45 scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/45 to-[#050507]/75"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Top HUD Bar */}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-mono uppercase tracking-[0.16em] text-white/90">
                  <span className="w-2 h-2 rounded-full bg-[#DF020B] animate-pulse" />
                  ROASTERY REEL · {activeChapter.num}
                </div>
                <div className="flex items-center gap-1.5">
                  {STORY_CHAPTERS.map((chap, idx) => (
                    <button
                      key={chap.id}
                      type="button"
                      aria-label={`Jump to ${chap.title}`}
                      onClick={() => setActiveChapterIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeChapterIdx
                          ? 'w-7 bg-[#E6B84D]'
                          : 'w-2.5 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Center Layered Story Visuals (Secondary + Floating Foreground Cutout) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`stage-${activeChapter.id}`}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="relative z-10 my-auto h-64 sm:h-80 flex items-center justify-center"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute w-72 h-72 rounded-full blur-[95px] opacity-55"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(230,184,77,0.45) 0%, rgba(223,2,11,0.22) 52%, transparent 74%)',
                    }}
                  />
                  <motion.img
                    src={activeChapter.secondaryImage}
                    alt=""
                    whileHover={{ scale: 1.05, rotate: -6 }}
                    onClick={() => onInspect && onInspect(activeChapter.inspect)}
                    className="relative z-10 h-44 sm:h-56 w-auto object-contain -translate-x-10 sm:-translate-x-16 -rotate-12 opacity-85 drop-shadow-[0_24px_38px_rgba(0,0,0,0.92)] cursor-pointer"
                  />
                  <motion.img
                    src={activeChapter.foregroundImage}
                    alt={activeChapter.headline}
                    animate={{ y: [-4, 5, -4] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    whileHover={{ scale: 1.06 }}
                    onClick={() => onInspect && onInspect(activeChapter.inspect)}
                    className="relative z-20 h-56 sm:h-72 w-auto object-contain translate-x-5 sm:translate-x-8 rotate-3 drop-shadow-[0_34px_55px_rgba(0,0,0,0.95)] cursor-pointer"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Bottom Filmstrip Thumbnails & Quick Action */}
              <div className="relative z-10 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/12 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6B84D]/15 border border-[#E6B84D]/35 flex items-center justify-center text-[#E6B84D]">
                    {activeChapterIdx === 0 && <Coffee className="w-4 h-4" />}
                    {activeChapterIdx === 1 && <Flame className="w-4 h-4" />}
                    {activeChapterIdx === 2 && <Droplets className="w-4 h-4" />}
                    {activeChapterIdx === 3 && <Snowflake className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-[#E6B84D]">
                      {activeChapter.title}
                    </div>
                    <div className="text-xs font-semibold text-white">
                      Click artwork to open interactive 3D inspector
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveChapterIdx((prev) => (prev + 1) % STORY_CHAPTERS.length)}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#E6B84D] text-white hover:text-[#050507] text-[10px] font-bold uppercase tracking-wider transition-colors"
                >
                  NEXT CHAPTER →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Animated Aurora Rolling Counter Banner */}
      <section className="relative w-full py-20 sm:py-24 px-4 sm:px-8 overflow-hidden border-y border-white/[0.07]">
        <SectionBackdropFX variant="craft" />

        <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center">
          <div className="rounded-3xl bg-black/55 backdrop-blur-md border border-white/12 hover:border-[#E6B84D]/45 transition-colors p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-[#E6B84D]">
              <RollingCounter value={12} suffix="+" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white font-semibold">
              Single-Origin Harvests
            </div>
            <p className="mt-1.5 text-[11px] text-white/55">
              Chikmagalur, Colombia, Brazil &amp; volcanic lots
            </p>
          </div>
          <div className="rounded-3xl bg-black/55 backdrop-blur-md border border-white/12 hover:border-[#DF020B]/45 transition-colors p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-[#DF020B]">
              <RollingCounter value={48} suffix="%" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white font-semibold">
              Stronger Cold-Extracted Aroma
            </div>
            <p className="mt-1.5 text-[11px] text-white/55">
              18-hour chilled steep preserves sweet cocoa esters
            </p>
          </div>
          <div className="rounded-3xl bg-black/55 backdrop-blur-md border border-white/12 hover:border-white/40 transition-colors p-8">
            <div className="font-condensed text-6xl sm:text-7xl text-white">
              <RollingCounter value={10000} suffix="+" />
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white font-semibold">
              Daily Black Coffee Drinkers
            </div>
            <p className="mt-1.5 text-[11px] text-white/55">
              Trusted morning fuel across India&rsquo;s creative studios
            </p>
          </div>
        </div>
      </section>

      {/* 4. Signature Drink Spotlight */}
      <section className="relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Isolated Ice-Splash Cup + Floating Lid */}
          <div className="lg:col-span-6 relative rounded-3xl bg-[#0D0E12] border border-white/[0.1] p-8 flex flex-col items-center justify-center min-h-[460px] overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.16), rgba(223,2,11,0.12) 45%, transparent 72%)',
              }}
            />
            <div className="relative z-10 w-full flex items-center justify-between gap-2 mb-4">
              <span className="px-3.5 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-white">
                ★ MOST ORDERED THIS MONTH
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/50 border border-white/10 text-[10px] font-mono uppercase tracking-wider text-[#38BDF8]">
                <Clock className="w-3 h-3" /> 18H STEEPED
              </span>
            </div>

            <div className="relative z-10 my-auto flex flex-col items-center">
              <motion.img
                src="/assets/cups/lid-cutout.png"
                alt=""
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-40 sm:w-48 -mb-5 z-20 drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)]"
              />
              <motion.img
                src="/assets/objects/ice-cup-object.png"
                alt="Flash Iced Black Coffee"
                loading="lazy"
                whileHover={{ scale: 1.04 }}
                onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 10 })}
                className="h-72 sm:h-80 w-auto object-contain drop-shadow-[0_32px_50px_rgba(0,0,0,0.95)] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 10 })}
              className="relative z-10 mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75 hover:text-[#E6B84D] transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#E6B84D]" />
              <span>INSPECT FLASH ICED VESSEL</span>
            </button>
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
