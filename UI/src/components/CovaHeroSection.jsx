import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, LogOut, MapPin, UserCheck } from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import TransparentSequencePlayer from './TransparentSequencePlayer';
import AlphaVideo360Player from './AlphaVideo360Player';
import RealHeroCup3D from './RealHeroCup3D';
import { CovaPillButton, KineticMaskTitle, SectionEyebrow, BloomWaveText } from './MotionPrimitives';
import { getMemberInitials } from './UserAccountMenu';
import { ALL_ANGLE_CUTOUTS, HERO_360_CUPS, HERO_QUICK_CARDS } from '../data/covaCoffeeData';

const RING_R = 20;
const RING_CIRC = 2 * Math.PI * RING_R;

export default function CovaHeroSection({
  onOpenInspector,
  currentUser = null,
  onOpenProfile,
  onOpenOrders,
  onOpenChat,
  onLogout,
}) {
  const [heroObject, setHeroObject] = useState('live-3d'); // 'live-3d' | 'morph' | '360' | 'burgundy'
  const [activeCupIdx, setActiveCupIdx] = useState(0);
  const [angleIdx, setAngleIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const dragStart = useRef(null);
  const ringCircleRef = useRef(null);

  const activeCup = HERO_360_CUPS[activeCupIdx] || HERO_360_CUPS[0];

  const handleCycleComplete = useCallback(() => {
    setActiveCupIdx((prev) => (prev + 1) % HERO_360_CUPS.length);
  }, []);

  const handleSpinProgress = useCallback((p) => {
    if (ringCircleRef.current) {
      ringCircleRef.current.style.strokeDashoffset = `${RING_CIRC * (1 - p)}`;
    }
  }, []);

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 14 });

    if (heroObject === '360' && dragStart.current !== null) {
      const dx = e.clientX - dragStart.current;
      if (Math.abs(dx) > 18) {
        const dir = dx > 0 ? 1 : -1;
        setAngleIdx((p) => (p + dir + ALL_ANGLE_CUTOUTS.length) % ALL_ANGLE_CUTOUTS.length);
        dragStart.current = e.clientX;
      }
    }
  };

  return (
    <section
      id="hero"
      onPointerMove={handleMove}
      onPointerUp={() => {
        dragStart.current = null;
      }}
      onPointerLeave={() => {
        dragStart.current = null;
        setTilt({ rx: 0, ry: 0 });
      }}
      style={{ '--hero-accent': activeCup.headlineColor || activeCup.accent }}
      className="relative min-h-[100svh] w-full pt-24 sm:pt-28 pb-10 px-4 sm:px-8 flex flex-col justify-between overflow-hidden bg-[#050507]"
    >
      {/* Dynamic Color-Reactive Liquid Silk Shader (smoothly morphs palette to match each cup, zero fake coffee pieces) */}
      <FluidShaderBackground
        className="absolute inset-0 z-0"
        variant="hero"
        customPalette={heroObject === 'live-3d' ? activeCup.shaderPalette : null}
        showBeans={false}
        showMotes={false}
        intensity={1.08}
      />

      {/* Main Hero Stage */}
      <div className="relative z-20 max-w-[1380px] mx-auto w-full flex-1 flex flex-col justify-center">
        <div className="text-center max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="mb-3 flex justify-center min-h-[30px]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={heroObject === 'live-3d' ? activeCup.id : heroObject}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35 }}
              >
                <SectionEyebrow
                  label={
                    heroObject === 'live-3d'
                      ? `${activeCup.title} • 0${activeCupIdx + 1}/0${HERO_360_CUPS.length} • DAILY BREW`
                      : 'DAILY BREW • 360° EDITION'
                  }
                  dotColor={heroObject === 'live-3d' ? activeCup.headlineColor : '#DF020B'}
                />
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {currentUser && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mb-4 inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full bg-[#0C0E15]/85 border border-emerald-400/35 backdrop-blur-xl text-xs text-white shadow-[0_10px_32px_rgba(16,185,129,0.16)]"
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#E6B84D] to-[#DF020B] text-[#050507] font-condensed text-[11px] font-extrabold flex items-center justify-center">
                {getMemberInitials(currentUser)}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                <UserCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Member</span>
              </span>
              <span className="font-mono text-[#E6B84D] max-w-[180px] truncate">
                {currentUser.full_name || currentUser.email}
              </span>
              {currentUser.pincode ? (
                <button
                  type="button"
                  onClick={() => onOpenProfile && onOpenProfile()}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-[10px] font-mono text-white/85 transition-colors"
                  title={currentUser.address || 'Saved delivery PIN'}
                >
                  <MapPin className="w-2.5 h-2.5 text-[#E6B84D]" /> {currentUser.pincode}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProfile && onOpenProfile()}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6B84D]/15 text-[#E6B84D] text-[10px] font-semibold"
                >
                  <MapPin className="w-2.5 h-2.5" /> Add Address
                </button>
              )}
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                <CheckCircle2 className="w-3 h-3" /> BREW15
              </span>
              <button
                type="button"
                onClick={() => onOpenProfile && onOpenProfile()}
                className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors"
              >
                User Info
              </button>
              <button
                type="button"
                onClick={() => onOpenOrders && onOpenOrders()}
                className="px-2.5 py-0.5 rounded-full bg-[#E6B84D]/20 hover:bg-[#E6B84D]/35 text-[11px] font-semibold text-[#E6B84D] transition-colors"
              >
                Order History
              </button>
              <button
                type="button"
                onClick={() => onOpenChat && onOpenChat()}
                className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors"
              >
                Brew Buddy AI
              </button>
              <button
                type="button"
                onClick={() => onLogout && onLogout()}
                className="inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-[#ff8f94] transition-colors"
                title="Sign out"
              >
                <LogOut className="w-3 h-3" />
                <span>Log Out</span>
              </button>
            </motion.div>
          )}

          <div className="relative inline-block">
            <h1 className="relative font-hero-display font-extrabold uppercase text-white text-[10vw] sm:text-[6.5vw] lg:text-[min(5.2vw,78px)] leading-[0.93] tracking-[-0.038em] select-none">
              <span className="block">
                <KineticMaskTitle text="PURE COFFEE" shimmer blurCascade />
              </span>
              <span className="block mt-1">
                <KineticMaskTitle text="CRAFTED FOR" delay={0.16} shimmer blurCascade />{' '}
                <span className="relative font-hero-serif font-semibold italic lowercase text-[1.15em] tracking-normal inline-block">
                  <BloomWaveText
                    text="bold rituals."
                    continuous
                    accentColor={heroObject === 'live-3d' ? activeCup.headlineColor : '#E6B84D'}
                  />
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: [0.22, 1, 0.42, 0.22], opacity: [0.45, 0.95, 0.5, 0.45] }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background: `linear-gradient(90deg, ${activeCup.headlineColor}, #ffffff 55%, transparent)`,
                    }}
                    className="block h-[2.5px] w-full origin-left rounded-full mt-0.5 transition-all duration-700"
                  />
                </span>
              </span>
            </h1>
          </div>
        </div>

        {/* Centerpiece: Unique Ghost Typography Backdrop + Pure Photographic 360° Vessel */}
        <div className="relative mt-4 sm:-mt-3 flex flex-col items-center justify-center">
          {/* Unique Giant Color-Synced Edition Ghost Wordmark behind Cup */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex items-center justify-center overflow-hidden select-none"
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={`ghost-${heroObject === 'live-3d' ? activeCup.id : heroObject}`}
                initial={{ opacity: 0, scale: 0.9, filter: 'blur(14px)', letterSpacing: '0.16em' }}
                animate={{ opacity: 0.085, scale: 1, filter: 'blur(0px)', letterSpacing: '0.04em' }}
                exit={{ opacity: 0, scale: 1.08, filter: 'blur(14px)', letterSpacing: '0.12em' }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                style={{ color: activeCup.headlineColor }}
                className="font-hero-display font-extrabold uppercase text-[19vw] sm:text-[15vw] lg:text-[205px] leading-none whitespace-nowrap"
              >
                {heroObject === 'live-3d' ? activeCup.ghostWord : 'DAILY BREW'}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Color-Reactive Breathing Orbital Ring */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.028, 1], opacity: [0.55, 0.85, 0.55] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ borderColor: `${activeCup.headlineColor}28` }}
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[330px] h-[330px] sm:w-[490px] sm:h-[490px] rounded-full border transition-colors duration-1000"
          >
            <svg viewBox="0 0 400 400" className="w-full h-full animate-slow-spin opacity-60">
              <defs>
                <path
                  id="covaCircle"
                  d="M 200, 200 m -172, 0 a 172,172 0 1,1 344,0 a 172,172 0 1,1 -344,0"
                />
              </defs>
              <text fill="#D9D9D9" fontSize="9.2" letterSpacing="8" className="uppercase">
                <textPath href="#covaCircle">
                  DON&rsquo;T EVER FORGET TO DRINK YOUR COFFEE BLACK • MORNING ENERGY •
                </textPath>
              </text>
            </svg>
            <div
              style={{ borderColor: `${activeCup.headlineColor}38` }}
              className="hidden sm:block absolute inset-7 rounded-full border border-dashed animate-reverse-spin transition-colors duration-1000"
            />
          </motion.div>

          {/* Left/Right Minimal Hairline Callouts (Desktop xl) */}
          <div
            aria-hidden="true"
            className="hidden xl:flex pointer-events-none absolute top-[20%] left-[19%] z-20 items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#D9D9D9]/80"
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={`lid-${activeCup.id}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.38 }}
              >
                {activeCup.lidCallout}
              </motion.span>
            </AnimatePresence>
            <span
              className="w-10 h-[1px] transition-all duration-700"
              style={{ background: `linear-gradient(to right, rgba(255,255,255,0.3), ${activeCup.headlineColor})` }}
            />
            <span
              className="w-2 h-2 rounded-full transition-all duration-700"
              style={{ backgroundColor: activeCup.headlineColor, boxShadow: `0 0 12px ${activeCup.headlineColor}` }}
            />
          </div>
          <div
            aria-hidden="true"
            className="hidden xl:flex pointer-events-none absolute bottom-[30%] right-[18%] z-20 items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#D9D9D9]/80"
          >
            <span
              className="w-2 h-2 rounded-full transition-all duration-700"
              style={{ backgroundColor: activeCup.headlineColor, boxShadow: `0 0 12px ${activeCup.headlineColor}` }}
            />
            <span
              className="w-10 h-[1px] transition-all duration-700"
              style={{ background: `linear-gradient(to left, rgba(255,255,255,0.3), ${activeCup.headlineColor})` }}
            />
            <AnimatePresence mode="wait">
              <motion.span
                key={`ed-${activeCup.id}`}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.38 }}
              >
                {activeCup.editionCallout}
              </motion.span>
            </AnimatePresence>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full blur-[120px] opacity-75 transition-all duration-1000"
            style={{
              background: activeCup.glow,
            }}
          />

          {/* Interactive Tilting Photographic 60fps 360° 7-Cup Showcase */}
          <div
            onPointerDown={(e) => {
              if (heroObject === '360') dragStart.current = e.clientX;
            }}
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 160ms ease-out',
            }}
            className="relative z-20 flex flex-col items-center select-none"
          >
            {heroObject === 'live-3d' && (
              <RealHeroCup3D
                cups={HERO_360_CUPS}
                activeIndex={activeCupIdx}
                onCycleComplete={handleCycleComplete}
                onSpinProgress={handleSpinProgress}
                autoRotateSpeed={1.45}
                className="h-[325px] w-[207px] sm:h-[410px] sm:w-[261px] lg:h-[465px] lg:w-[296px] drop-shadow-[0_42px_72px_rgba(0,0,0,0.95)]"
                onCupClick={() => onOpenInspector && onOpenInspector(activeCup.inspectPayload)}
              />
            )}

            {heroObject === '360' && (
              <img
                src={ALL_ANGLE_CUTOUTS[angleIdx]}
                alt={`Daily Brew black cup angle ${angleIdx + 1}`}
                draggable={false}
                className="h-[300px] sm:h-[390px] lg:h-[435px] w-auto object-contain -rotate-[6deg] drop-shadow-[0_38px_64px_rgba(0,0,0,0.95)] cursor-grab active:cursor-grabbing"
              />
            )}

            {heroObject === 'burgundy' && (
              <TransparentSequencePlayer
                src="/assets/sequences/burgundy-spin-sheet.png"
                fps={12}
                alt="Burgundy coffee bean cup spinning 360 degrees transparent"
                className="h-[300px] sm:h-[390px] lg:h-[435px] w-auto object-contain drop-shadow-[0_38px_64px_rgba(0,0,0,0.95)]"
              />
            )}

            {heroObject === 'morph' && (
              <AlphaVideo360Player
                src="/assets/videos/starbucks-beans-morph-alpha.mp4"
                poster="/assets/cups/cutout-1.png"
                mode="auto"
                playbackRate={1.0}
                alt="Spiraling coffee beans forming a Daily Brew vessel"
                className="h-[310px] w-[174px] sm:h-[395px] sm:w-[222px] lg:h-[445px] lg:w-[250px] drop-shadow-[0_38px_64px_rgba(0,0,0,0.95)]"
                onCupClick={() => onOpenInspector && onOpenInspector({ mode: 'morph' })}
              />
            )}
          </div>

          {/* Interactive 7-Edition 360° Auto-Advancing Selector Dock */}
          <div className="relative z-30 mt-2.5 flex items-center justify-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 rounded-full bg-[#0A0B0F]/80 border border-white/12 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.72)]">
            {HERO_360_CUPS.map((cup, idx) => {
              const isActive = heroObject === 'live-3d' && idx === activeCupIdx;
              return (
                <button
                  key={cup.id}
                  type="button"
                  onClick={() => {
                    setHeroObject('live-3d');
                    setActiveCupIdx(idx);
                  }}
                  title={`${cup.title} — Click to switch`}
                  aria-label={`Select ${cup.title}`}
                  className={`group relative w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isActive
                      ? 'bg-white/[0.12] scale-110 shadow-lg'
                      : 'bg-white/[0.03] hover:bg-white/[0.08] opacity-65 hover:opacity-100'
                  }`}
                >
                  {isActive && (
                    <svg
                      viewBox="0 0 46 46"
                      className="pointer-events-none absolute -inset-0.5 w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle
                        cx="23"
                        cy="23"
                        r={RING_R}
                        fill="none"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="2"
                      />
                      <circle
                        ref={ringCircleRef}
                        cx="23"
                        cy="23"
                        r={RING_R}
                        fill="none"
                        stroke={cup.accent}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRC}
                        strokeDashoffset={RING_CIRC}
                      />
                    </svg>
                  )}
                  <img
                    src={cup.poster}
                    alt={cup.shortLabel}
                    className="h-7 sm:h-8 w-auto object-contain drop-shadow-md group-hover:scale-110 transition-transform"
                  />
                </button>
              );
            })}
          </div>

          {/* 4-Mode Transparent Sequence & Object Switcher Pill */}
          <div className="relative z-30 mt-2 inline-flex flex-wrap justify-center items-center gap-1 p-1 rounded-full bg-[#0D0E12]/90 border border-white/15 backdrop-blur-md shadow-xl">
            <button
              type="button"
              onClick={() => setHeroObject('live-3d')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                heroObject === 'live-3d'
                  ? 'bg-[#DF020B] text-white'
                  : 'text-[#D9D9D9]/75 hover:text-white'
              }`}
            >
              7-Cup 360° Reel
            </button>
            <button
              type="button"
              onClick={() => setHeroObject('morph')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                heroObject === 'morph'
                  ? 'bg-white text-[#050507]'
                  : 'text-[#D9D9D9]/75 hover:text-white'
              }`}
            >
              Bean Spiral
            </button>
            <button
              type="button"
              onClick={() => setHeroObject('360')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                heroObject === '360'
                  ? 'bg-[#DF020B] text-white'
                  : 'text-[#D9D9D9]/75 hover:text-white'
              }`}
            >
              Angles ({angleIdx + 1}/9)
            </button>
            <button
              type="button"
              onClick={() => setHeroObject('burgundy')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                heroObject === 'burgundy'
                  ? 'bg-[#E6B84D] text-[#050507]'
                  : 'text-[#D9D9D9]/75 hover:text-white'
              }`}
            >
              Burgundy 360°
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-[#D9D9D9]/55 tracking-wide">
            Drag to rotate 360° in 3D · Scroll down for full-page orbital journey
          </p>
        </div>
      </div>

      {/* Bottom Row: Left Copy + Dual CTAs | Right 3 Floating Quick Cards */}
      <div className="relative z-20 max-w-[1380px] mx-auto w-full mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs sm:text-sm text-[#D9D9D9]/85 max-w-md leading-relaxed">
            Specialty black coffee, dark-roasted and thoughtfully brewed for mornings, deep work,
            and bold creative rituals. Every vessel presented cleanly in 360° space.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <CovaPillButton label="EXPLORE COLLECTION" variant="crimson" href="#favorites" />
            <CovaPillButton
              label="INSPECT 360°"
              variant="glass"
              onClick={() => onOpenInspector && onOpenInspector(activeCup.inspectPayload)}
            />
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-3 gap-2 sm:gap-3.5">
          {HERO_QUICK_CARDS.map((card) => (
            <button
              key={`${card.title}-${card.subtitle}`}
              type="button"
              onClick={() => onOpenInspector && onOpenInspector(card.inspectPayload)}
              className="group rounded-2xl bg-[#0C0D12]/58 hover:bg-[#15171E]/85 backdrop-blur-xl border border-white/15 hover:border-[#E6B84D]/55 p-2 sm:p-3.5 flex flex-col sm:flex-row items-center sm:justify-between gap-1.5 sm:gap-2 text-center sm:text-left transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.55)]"
            >
              <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-black/40 border border-white/5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-9 sm:h-10 w-auto object-contain group-hover:scale-110 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                    {card.title}
                  </div>
                  <div className="hidden sm:block text-[10px] text-[#D9D9D9]/55 truncate">
                    {card.subtitle}
                  </div>
                </div>
              </div>
              <span className="hidden sm:inline-flex w-7 h-7 rounded-full bg-[#DF020B]/15 text-[#DF020B] group-hover:bg-[#DF020B] group-hover:text-white items-center justify-center shrink-0 transition-colors">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
