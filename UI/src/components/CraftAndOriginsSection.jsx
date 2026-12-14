import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Coffee,
  Droplets,
  Flame,
  RotateCcw,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { COLOR_CUP_VARIANTS, CRAFT_STEPS, ORIGINS_LIST } from '../data/covaCoffeeData';
import TransparentSequencePlayer from './TransparentSequencePlayer';
import SectionBackdropFX from './SectionBackdropFX';
import AddToCartControl from './AddToCartControl';
import {
  BloomWaveText,
  BlurRevealText,
  CovaPillButton,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

const CUSTOM_ORIGINS = [
  { id: 'chikmagalur', label: 'Chikmagalur Arabica', notes: 'Dark Choco · Caramel', priceAdd: 0, body: 85, roastBase: 76 },
  { id: 'ethiopia', label: 'Ethiopia Yirgacheffe', notes: 'Bergamot · Berry', priceAdd: 45, body: 70, roastBase: 62 },
  { id: 'colombia', label: 'Colombia Huila', notes: 'Toasted Almond · Cocoa', priceAdd: 35, body: 80, roastBase: 72 },
  { id: 'sumatra', label: 'Sumatra Reserve', notes: 'Smoky Spice · Bold', priceAdd: 40, body: 94, roastBase: 90 },
];

const CUSTOM_ROASTS = [
  { id: 'light', label: 'Light Silk', level: 52, bitterness: 28 },
  { id: 'medium', label: 'Medium Velvet', level: 74, bitterness: 48 },
  { id: 'dark', label: 'Bold Dark', level: 92, bitterness: 74 },
];

const CUSTOM_BREW_STYLES = [
  { id: 'cold-brew', label: '18h Cold Brew', basePrice: 249, caffeine: 150 },
  { id: 'latte', label: 'Velvet Latte', basePrice: 279, caffeine: 130 },
  { id: 'espresso', label: 'Double Espresso', basePrice: 229, caffeine: 175 },
  { id: 'americano', label: 'Iced Americano', basePrice: 239, caffeine: 145 },
];

const CUSTOM_SIZES = [
  { id: '250ml', label: '250 ml Studio', priceAdd: 0, caffeineAdd: 0 },
  { id: '350ml', label: '350 ml Tall', priceAdd: 60, caffeineAdd: 45 },
  { id: '500ml', label: '500 ml Flask', priceAdd: 120, caffeineAdd: 85 },
];

const CUSTOM_MILKS = [
  { id: 'black', label: 'Pure Black (0g)', priceAdd: 0, sweetness: 10, bodyAdd: 0 },
  { id: 'dairy', label: 'Chilled Dairy', priceAdd: 25, sweetness: 28, bodyAdd: 8 },
  { id: 'oat', label: 'Barista Oat Milk', priceAdd: 50, sweetness: 34, bodyAdd: 10 },
  { id: 'almond', label: 'Almond Silk', priceAdd: 55, sweetness: 24, bodyAdd: 6 },
];

const CUSTOM_FLAVORS = [
  { id: 'pure', label: 'Unsweetened 0g', priceAdd: 0, sweetnessAdd: 0 },
  { id: 'hazelnut', label: 'Roasted Hazelnut', priceAdd: 35, sweetnessAdd: 32 },
  { id: 'caramel', label: 'Salted Caramel', priceAdd: 40, sweetnessAdd: 38 },
  { id: 'vanilla', label: 'Madagascar Vanilla', priceAdd: 35, sweetnessAdd: 34 },
  { id: 'cacao', label: 'Dark Cacao', priceAdd: 45, sweetnessAdd: 28 },
];

const CUSTOM_ICE_LEVELS = ['Zero Ice', 'Light Ice', 'Crystal Rocks'];

const EXTRA_SHOTS = [
  { id: 0, label: 'Standard', priceAdd: 0, caffeineAdd: 0 },
  { id: 1, label: '+1 Shot', priceAdd: 45, caffeineAdd: 65 },
  { id: 2, label: '+2 Shots', priceAdd: 80, caffeineAdd: 130 },
];

const COLOR_IMAGE_MAP = {
  burgundy: '/assets/collection/cup-vietnam.png',
  green: '/assets/collection/cup-emerald.png',
  lavender: '/assets/collection/cup-aqua-blossom.png',
  caramel: '/assets/collection/cup-iced-orange.png',
  black: '/assets/collection/cup-kofee.png',
};

export default function CraftAndOriginsSection({
  onInspect,
  onAddToCart,
  cartItems = [],
  onUpdateQty,
}) {
  const [hoveredOrigin, setHoveredOrigin] = useState(0);
  const [cupColorIdx, setCupColorIdx] = useState(0);

  // Interactive Custom Coffee Builder state
  const [originId, setOriginId] = useState('chikmagalur');
  const [roastId, setRoastId] = useState('medium');
  const [styleId, setStyleId] = useState('cold-brew');
  const [sizeId, setSizeId] = useState('350ml');
  const [milkId, setMilkId] = useState('black');
  const [flavorId, setFlavorId] = useState('pure');
  const [iceLevel, setIceLevel] = useState('Crystal Rocks');
  const [extraShots, setExtraShots] = useState(0);
  const [cupLabel, setCupLabel] = useState('');

  const activeColorCup = COLOR_CUP_VARIANTS[cupColorIdx] || COLOR_CUP_VARIANTS[0];

  useEffect(() => {
    COLOR_CUP_VARIANTS.forEach((v) => {
      const preload = new Image();
      preload.src = v.sheet;
    });
  }, []);

  const selectedOrigin = CUSTOM_ORIGINS.find((o) => o.id === originId) || CUSTOM_ORIGINS[0];
  const selectedRoast = CUSTOM_ROASTS.find((r) => r.id === roastId) || CUSTOM_ROASTS[1];
  const selectedStyle = CUSTOM_BREW_STYLES.find((s) => s.id === styleId) || CUSTOM_BREW_STYLES[0];
  const selectedSize = CUSTOM_SIZES.find((sz) => sz.id === sizeId) || CUSTOM_SIZES[1];
  const selectedMilk = CUSTOM_MILKS.find((m) => m.id === milkId) || CUSTOM_MILKS[0];
  const selectedFlavor = CUSTOM_FLAVORS.find((f) => f.id === flavorId) || CUSTOM_FLAVORS[0];
  const selectedShot = EXTRA_SHOTS.find((e) => e.id === extraShots) || EXTRA_SHOTS[0];

  const totalCustomPrice =
    selectedStyle.basePrice +
    selectedOrigin.priceAdd +
    selectedSize.priceAdd +
    selectedMilk.priceAdd +
    selectedFlavor.priceAdd +
    selectedShot.priceAdd;

  const totalCaffeine =
    selectedStyle.caffeine + selectedSize.caffeineAdd + selectedShot.caffeineAdd;
  const roastScore = Math.min(100, Math.round((selectedOrigin.roastBase + selectedRoast.level) / 2));
  const bodyScore = Math.min(100, selectedOrigin.body + selectedMilk.bodyAdd);
  const sweetScore = Math.min(100, selectedMilk.sweetness + selectedFlavor.sweetnessAdd);

  const cleanSleeveName = cupLabel.trim();
  const customTitle = `${cleanSleeveName ? `${cleanSleeveName}'s ` : 'Custom '}${selectedStyle.label} (${activeColorCup.name})`;
  const customSubtitle = [
    selectedOrigin.label,
    selectedRoast.label,
    selectedSize.id,
    selectedMilk.label,
    selectedFlavor.id === 'pure' ? '0g Sugar' : selectedFlavor.label,
    iceLevel,
    extraShots > 0 ? `+${extraShots} Shot${extraShots > 1 ? 's' : ''}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const customVariantKey = `custom::${originId}:${roastId}:${styleId}:${sizeId}:${milkId}:${flavorId}:${iceLevel}:${extraShots}:${activeColorCup.id}:${cleanSleeveName}`;
  const customCartItem = {
    id: 'custom-craft-coffee',
    variantKey: customVariantKey,
    title: customTitle,
    subtitle: customSubtitle,
    priceValue: totalCustomPrice,
    image: COLOR_IMAGE_MAP[activeColorCup.id] || '/assets/collection/cup-kofee.png',
  };

  const handleResetCraft = () => {
    setOriginId('chikmagalur');
    setRoastId('medium');
    setStyleId('cold-brew');
    setSizeId('350ml');
    setMilkId('black');
    setFlavorId('pure');
    setIceLevel('Crystal Rocks');
    setExtraShots(0);
    setCupLabel('');
    setCupColorIdx(0);
  };

  const handleSurpriseCraft = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    setOriginId(pick(CUSTOM_ORIGINS).id);
    setRoastId(pick(CUSTOM_ROASTS).id);
    setStyleId(pick(CUSTOM_BREW_STYLES).id);
    setSizeId(pick(CUSTOM_SIZES).id);
    setMilkId(pick(CUSTOM_MILKS).id);
    setFlavorId(pick(CUSTOM_FLAVORS).id);
    setIceLevel(pick(CUSTOM_ICE_LEVELS));
    setExtraShots(pick(EXTRA_SHOTS).id);
    setCupColorIdx(Math.floor(Math.random() * COLOR_CUP_VARIANTS.length));
  };

  return (
    <>
      {/* 1. Interactive Custom Coffee Studio + 5-Color 360° Spin Vessel */}
      <section
        id="craft"
        className="scroll-mt-20 relative w-full bg-[#050807] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden"
      >
        <SectionBackdropFX variant="craft" />
        <div className="relative z-10 max-w-[1380px] mx-auto space-y-12">
          {/* Top Editorial Heading */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3">
              <SectionEyebrow label="CRAFT YOUR SIGNATURE CUP" dotColor="#E6B84D" />
              <h2 className="font-condensed uppercase text-5xl sm:text-6xl lg:text-7xl text-white leading-[0.88]">
                <BlurRevealText text="BUILD YOUR CUSTOM COFFEE." />
              </h2>
            </div>
            <p className="text-sm text-[#D9D9D9]/75 max-w-md leading-relaxed">
              Pick single-origin estate beans, roast profile, pour style, milk base, natural infusions,
              and your double-wall cup colorway—crafted fresh to order.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* LEFT: Live 360° Cup Preview + Live Tasting Profile & Price */}
            <div className="lg:col-span-5 relative rounded-3xl bg-[#100D11]/75 backdrop-blur-2xl border border-white/[0.13] p-6 sm:p-8 flex flex-col justify-between overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_75px_rgba(0,0,0,0.75)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -right-12 w-72 h-72 rounded-full blur-[95px] opacity-65 transition-all duration-500"
                style={{ background: activeColorCup.glow }}
              />

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E6B84D]">
                    LIVE CUP PREVIEW · 360°
                  </span>
                  <div className="font-condensed uppercase text-3xl sm:text-4xl text-white tracking-tight leading-none mt-1">
                    {activeColorCup.name}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/45 font-condensed text-2xl text-[#E6B84D] leading-none">
                  ₹{totalCustomPrice}
                </span>
              </div>

              <div className="relative z-10 my-auto py-4 flex flex-col items-center justify-center">
                <TransparentSequencePlayer
                  src={activeColorCup.sheet}
                  fps={12}
                  alt={`${activeColorCup.name} custom craft coffee cup spinning 360 degrees`}
                  className="h-64 sm:h-76 w-auto object-contain drop-shadow-[0_34px_55px_rgba(0,0,0,0.95)]"
                />

                {cleanSleeveName && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 px-3.5 py-1 rounded-full bg-black/70 border border-[#E6B84D]/55 text-[11px] font-mono text-[#FDE68A]"
                  >
                    Sleeve Tag: &ldquo;{cleanSleeveName}&rdquo;
                  </motion.div>
                )}

                {/* Colorway Swatches */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                  {COLOR_CUP_VARIANTS.map((variant, idx) => {
                    const isActive = idx === cupColorIdx;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setCupColorIdx(idx)}
                        aria-label={`Select ${variant.name} cup colorway`}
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
              </div>

              {/* Live Tasting Meters & Spec Footer */}
              <div className="relative z-10 rounded-2xl bg-black/55 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white truncate max-w-[70%]">{customTitle}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#E6B84D]">
                    <Zap className="w-3 h-3" /> {totalCaffeine} mg caffeine
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-[10px] font-mono">
                  {[
                    { label: 'Roast', pct: roastScore, color: 'bg-[#DF020B]' },
                    { label: 'Body', pct: bodyScore, color: 'bg-[#E6B84D]' },
                    { label: 'Sweet', pct: sweetScore, color: 'bg-emerald-400' },
                  ].map((meter) => (
                    <div key={meter.label} className="space-y-1">
                      <div className="flex justify-between text-white/70">
                        <span>{meter.label}</span>
                        <span>{meter.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          animate={{ width: `${meter.pct}%` }}
                          transition={{ duration: 0.35 }}
                          className={`h-full rounded-full ${meter.color}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <CovaPillButton
                    label="360° COLORWAY LAB"
                    variant="crimson"
                    onClick={() => onInspect && onInspect({ mode: 'color-spin', colorIdx: cupColorIdx })}
                  />
                  <span className="text-[10px] font-mono text-white/50">
                    Drag cup horizontally to spin
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT: Interactive Custom Coffee Builder Controls */}
            <div className="lg:col-span-7 rounded-3xl bg-[#0B0D13]/92 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-[0_28px_75px_rgba(0,0,0,0.75)]">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#E6B84D]" />
                    <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#E6B84D] font-bold">
                      Custom Blend Configurator
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSurpriseCraft}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[11px] font-semibold text-[#FDE68A] transition-colors"
                    >
                      <Shuffle className="w-3 h-3" /> Surprise Mix
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCraft}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-[11px] text-white/75 hover:text-white transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                </div>

                {/* 1. Origin Estate & Roast Level */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-white/65 flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5 text-[#E6B84D]" /> 1. Estate Origin
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {CUSTOM_ORIGINS.map((o) => {
                        const active = originId === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setOriginId(o.id)}
                            className={`text-left rounded-xl border px-3 py-2 transition-all ${
                              active
                                ? 'bg-[#E6B84D]/18 border-[#E6B84D] text-white'
                                : 'bg-black/45 border-white/10 text-white/70 hover:border-white/30'
                            }`}
                          >
                            <div className="text-[11px] font-bold leading-tight">{o.label}</div>
                            <div className="text-[9.5px] text-white/55 mt-0.5">
                              {o.notes} {o.priceAdd > 0 ? `· +₹${o.priceAdd}` : '· Included'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-white/65 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#DF020B]" /> 2. Roast Curve &amp; Cup Size
                    </label>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        {CUSTOM_ROASTS.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setRoastId(r.id)}
                            className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all ${
                              roastId === r.id
                                ? 'bg-[#DF020B]/22 border-[#DF020B] text-white'
                                : 'bg-black/45 border-white/10 text-white/70 hover:border-white/30'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {CUSTOM_SIZES.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setSizeId(sz.id)}
                            className={`rounded-xl border px-2 py-2 text-center transition-all ${
                              sizeId === sz.id
                                ? 'bg-[#E6B84D] border-[#E6B84D] text-[#050507] font-bold'
                                : 'bg-black/45 border-white/10 text-white/75 hover:border-white/30'
                            }`}
                          >
                            <div className="text-[11px] leading-none">{sz.id}</div>
                            <div className="text-[9px] opacity-75 mt-0.5">
                              {sz.priceAdd > 0 ? `+₹${sz.priceAdd}` : 'Base'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Brew Method & Pour Base */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-white/65">
                      3. Craft Brew Style
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CUSTOM_BREW_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStyleId(st.id)}
                          className={`rounded-xl border px-3 py-2 text-left transition-all ${
                            styleId === st.id
                              ? 'bg-[#E6B84D]/18 border-[#E6B84D] text-white'
                              : 'bg-black/45 border-white/10 text-white/75 hover:border-white/30'
                          }`}
                        >
                          <div className="text-[11px] font-bold">{st.label}</div>
                          <div className="text-[9.5px] text-[#E6B84D]">₹{st.basePrice}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-white/65 flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-sky-400" /> 4. Milk / Pour Base
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CUSTOM_MILKS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMilkId(m.id)}
                          className={`rounded-xl border px-3 py-2 text-left transition-all ${
                            milkId === m.id
                              ? 'bg-sky-500/20 border-sky-400 text-white'
                              : 'bg-black/45 border-white/10 text-white/75 hover:border-white/30'
                          }`}
                        >
                          <div className="text-[11px] font-bold">{m.label}</div>
                          <div className="text-[9.5px] text-white/60">
                            {m.priceAdd > 0 ? `+₹${m.priceAdd}` : 'Included'}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Flavor Infusions + Ice + Shots + Custom Cup Label */}
                <div className="space-y-3">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-white/65 block">
                    5. Natural Infusion, Ice &amp; Espresso Shots
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_FLAVORS.map((fl) => (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() => setFlavorId(fl.id)}
                        className={`px-3 py-1.5 rounded-full border text-[11px] transition-all ${
                          flavorId === fl.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                            : 'bg-black/45 border-white/12 text-white/75 hover:border-white/35'
                        }`}
                      >
                        {fl.label} {fl.priceAdd > 0 ? `(+₹${fl.priceAdd})` : ''}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="flex items-center gap-1 rounded-xl bg-black/55 border border-white/10 p-1">
                      {CUSTOM_ICE_LEVELS.map((ice) => (
                        <button
                          key={ice}
                          type="button"
                          onClick={() => setIceLevel(ice)}
                          className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                            iceLevel === ice
                              ? 'bg-sky-400 text-[#050507] font-bold'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          {ice.replace(' Ice', '').replace('Crystal ', '')}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 rounded-xl bg-black/55 border border-white/10 p-1">
                      {EXTRA_SHOTS.map((shot) => (
                        <button
                          key={shot.id}
                          type="button"
                          onClick={() => setExtraShots(shot.id)}
                          className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                            extraShots === shot.id
                              ? 'bg-[#E6B84D] text-[#050507] font-bold'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          {shot.label}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      maxLength={24}
                      value={cupLabel}
                      onChange={(e) => setCupLabel(e.target.value)}
                      placeholder="Name on cup sleeve (opt.)"
                      className="px-3.5 py-2 rounded-xl bg-black/65 border border-white/15 focus:border-[#E6B84D] text-xs text-white placeholder:text-white/40 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Action Bar: Live Summary + Add Custom Coffee to Bag */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#E6B84D]">
                    YOUR CUSTOM RECIPE · ₹{totalCustomPrice}
                  </div>
                  <p className="text-xs text-white/80 truncate">{customSubtitle}</p>
                </div>

                {onAddToCart && (
                  <div className="shrink-0">
                    <AddToCartControl
                      item={customCartItem}
                      cartItems={cartItems}
                      onAddToCart={onAddToCart}
                      onUpdateQty={onUpdateQty}
                      label={`CRAFT & ADD · ₹${totalCustomPrice}`}
                      variant="gold"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3 Compact Craft Pillar Cards (01 Origin, 02 Roast, 03 Brew) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CRAFT_STEPS.map((step) => (
              <TiltSpotlightCard
                key={step.num}
                className="rounded-2xl bg-[#0D0E12]/90 border border-white/[0.08] p-4 flex items-center gap-4"
              >
                <div className="relative h-20 w-20 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
                  <span className="absolute -top-1.5 -left-1.5 px-2 py-0.5 rounded-full bg-[#E6B84D] text-[#050507] text-[9px] font-bold">
                    {step.num}
                  </span>
                  <img
                    src={step.image}
                    alt={step.title}
                    loading="lazy"
                    className="h-16 w-auto object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="font-condensed uppercase text-xl text-white">{step.title}</h3>
                  <p className="mt-0.5 text-[11px] text-[#D9D9D9]/65 leading-relaxed line-clamp-2">
                    {step.copy}
                  </p>
                </div>
              </TiltSpotlightCard>
            ))}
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
