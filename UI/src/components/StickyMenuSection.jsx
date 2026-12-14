import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Eye,
  Flame,
  Package,
  Play,
  Snowflake,
  Sparkles,
  Zap,
} from 'lucide-react';
import { EXTRA_COLLECTION_GALLERY, MENU_ITEMS, MENU_TABS } from '../data/covaCoffeeData';
import { resolveCatalogItemForTitle } from '../utils/catalogResolver';
import AlphaVideo360Player from './AlphaVideo360Player';
import SectionBackdropFX from './SectionBackdropFX';
import AddToCartControl from './AddToCartControl';
import { CovaPillButton, KineticMaskTitle, SectionEyebrow } from './MotionPrimitives';

const TAB_CONFIG = {
  'COLD BREW': {
    subtitle: '18-hour cold-steeped black bottles & chilled Boss / Nescafé cans',
    accent: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.25)',
    badge: 'READY TO POUR',
    icon: Snowflake,
  },
  'ROASTED BEANS': {
    subtitle: 'Small-batch 100% Arabica roasted & ground fresh weekly',
    accent: '#E6B84D',
    glow: 'rgba(230, 184, 77, 0.26)',
    badge: 'SINGLE ORIGIN',
    icon: Flame,
  },
  INSTANT: {
    subtitle: 'Nescafé Gold & 100% freeze-dried Arabica crystals — hot or iced',
    accent: '#DF020B',
    glow: 'rgba(223, 2, 11, 0.26)',
    badge: '10-SEC DISSOLVE',
    icon: Zap,
  },
  'COMBO PACKS': {
    subtitle: 'Curated bundles & collector boxes — stack with code BREW15',
    accent: '#E6B84D',
    glow: 'rgba(230, 184, 77, 0.28)',
    badge: 'VALUE BUNDLES',
    icon: Package,
  },
  'BREW GUIDE': {
    subtitle: 'Dialed-in roastery ratios paired with exact grind bags',
    accent: '#34D399',
    glow: 'rgba(52, 211, 153, 0.24)',
    badge: 'PRO FORMULAS',
    icon: Coffee,
  },
};

const MENU_IMAGE_OVERRIDES = {
  'classic-cold-brew-6pk': '/assets/beans/can-boss.png',
  'hazelnut-cold-brew-6pk': '/assets/beans/can-nescafe.png',
  'classic-cold-brew-4pk': '/assets/collection/cup-iced-noir.png',
  'cold-brew-single': '/assets/frames/pour-ice.png',
  'beans-250g-whole': '/assets/beans/packet-yellow.png',
  'beans-250g-coarse': '/assets/beans/packet-purple.png',
  'beans-250g-fine': '/assets/beans/packet-brown.png',
  'beans-500g-home-kit': '/assets/beans/packet-gold.png',
  'instant-pack': '/assets/beans/can-nescafe-gold.png',
  'instant-duo': '/assets/beans/packet-white.png',
  'instant-tasting-box': '/assets/collection/cup-aqua-blossom.png',
  'combo-morning-ritual': '/assets/collection/cup-vietnam.png',
  'combo-cold-brew-duo': '/assets/collection/cup-kofee.png',
  'combo-collector-box': '/assets/collection/cup-goulu.png',
  'guide-home-cold-brew': '/assets/objects/pour-cup-object.png',
  'guide-french-press': '/assets/frames/pour-start.png',
  'guide-instant-iced': '/assets/frames/pour-ice.png',
};

const MENU_VIDEO_OVERRIDES = {
  'classic-cold-brew-6pk': {
    src: '/assets/videos/boss-product.mp4',
    label: 'BOSS CAN 360°',
  },
  'hazelnut-cold-brew-6pk': {
    src: '/assets/videos/nescafe-coldbrew-ad.mp4',
    label: 'NESCAFÉ COLD BREW 360°',
  },
  'instant-pack': {
    src: '/assets/videos/nescafe-original-gold-ad.mp4',
    label: 'NESCAFÉ GOLD 360°',
  },
  'instant-duo': {
    src: '/assets/videos/nescafe-original-gold-ad.mp4',
    label: 'NESCAFÉ GOLD 360°',
  },
  'beans-250g-whole': {
    src: '/assets/videos/beans-yellow-preview.mp4',
    label: 'ARABICA BEAN 360°',
  },
  'beans-250g-coarse': {
    src: '/assets/videos/beans-yellow-preview.mp4',
    label: 'COARSE GRIND 360°',
  },
  'beans-250g-fine': {
    src: '/assets/videos/beans-yellow-preview.mp4',
    label: 'ESPRESSO GRIND 360°',
  },
  'beans-500g-home-kit': {
    src: '/assets/videos/beans-yellow-preview.mp4',
    label: 'COLD BREW KIT 360°',
  },
};

const STAGE_360_PRESETS = [
  {
    id: 'boss',
    label: 'Boss Can 360°',
    type: 'video',
    videoSrc: '/assets/videos/boss-product.mp4',
    poster: '/assets/beans/can-boss.png',
    title: 'BOSS CAN · CLASSIC COLD BREW',
    meta: '200 ml × 6 · 150 mg caffeine · 0g sugar',
    price: '₹540',
    priceValue: 540,
  },
  {
    id: 'nescafe-cold',
    label: 'Nescafé Cold Brew 360°',
    type: 'video',
    videoSrc: '/assets/videos/nescafe-coldbrew-ad.mp4',
    poster: '/assets/beans/can-nescafe.png',
    title: 'NESCAFÉ · HAZELNUT COLD BREW',
    meta: '200 ml × 6 · Nut-free natural aroma · 0g sugar',
    price: '₹570',
    priceValue: 570,
  },
  {
    id: 'nescafe-gold',
    label: 'Nescafé Gold 360°',
    type: 'video',
    videoSrc: '/assets/videos/nescafe-original-gold-ad.mp4',
    poster: '/assets/beans/can-nescafe-gold.png',
    title: 'NESCAFÉ GOLD · INSTANT RESERVE',
    meta: '60 mg caffeine / cup · Hot or iced in 10 sec',
    price: '₹249',
    priceValue: 249,
  },
  {
    id: 'kofee-alpha',
    label: 'Kofee Vessel 360°',
    type: 'alpha',
    videoSrc: '/assets/videos/kofee-360-alpha.mp4',
    poster: '/assets/collection/cup-kofee.png',
    title: 'KOFEE SMOKE EDITION VESSEL',
    meta: 'Double-wall matte insulated vessel · 360° HD',
    price: '₹540',
    priceValue: 540,
  },
];

function parseMetaParts(metaStr = '') {
  const mrpMatch = metaStr.match(/\(MRP\s*(₹[\d,]+)\)/i);
  const mrp = mrpMatch ? mrpMatch[1] : null;
  const cleaned = metaStr.replace(/\(MRP\s*₹[\d,]+\)/gi, '').trim();
  const chips = cleaned
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);
  return { mrp, chips };
}

function findCollectionIdxForMenu(item) {
  const lower = `${item.id || ''} ${item.name || ''}`.toLowerCase();
  const idx = EXTRA_COLLECTION_GALLERY.findIndex((c) => {
    const hay = `${c.id} ${c.title} ${c.notes}`.toLowerCase();
    return (
      (lower.includes('4-pack') && hay.includes('4-pack')) ||
      (lower.includes('ritual') && hay.includes('ritual')) ||
      (lower.includes('12-pack') && hay.includes('12-pack')) ||
      (lower.includes('all-in-one') && hay.includes('collector')) ||
      (lower.includes('duo') && hay.includes('duo'))
    );
  });
  return idx >= 0 ? idx : 1;
}

export default function StickyMenuSection({
  onInspect,
  onAddToCart,
  cartItems = [],
  onUpdateQty,
}) {
  const [activeTab, setActiveTab] = useState('COLD BREW');
  const [hoveredId, setHoveredId] = useState(null);
  const [activePresetId, setActivePresetId] = useState('boss');

  const items = MENU_ITEMS[activeTab] || [];
  const tabMeta = TAB_CONFIG[activeTab] || TAB_CONFIG['COLD BREW'];
  const TabIcon = tabMeta.icon;

  const enrichedItems = useMemo(() => {
    return items.map((item) => {
      const resolved = resolveCatalogItemForTitle(item.name, item.priceValue);
      const image =
        MENU_IMAGE_OVERRIDES[item.id] || resolved.image || '/assets/collection/cup-kofee.png';
      const videoMeta = MENU_VIDEO_OVERRIDES[item.id] || null;
      const { mrp, chips } = parseMetaParts(item.meta);
      return {
        ...item,
        image,
        videoSrc: videoMeta?.src || null,
        videoLabel: videoMeta?.label || null,
        mrp,
        chips,
        resolved,
      };
    });
  }, [items]);

  const hoveredItem = enrichedItems.find((entry) => entry.id === hoveredId) || null;
  const activePreset =
    STAGE_360_PRESETS.find((p) => p.id === activePresetId) || STAGE_360_PRESETS[0];

  const triggerInspectItem = (item) => {
    if (!onInspect) return;
    if (item.videoSrc) {
      onInspect({
        mode: 'video',
        id: item.id,
        videoSrc: item.videoSrc,
        title: item.name,
        subtitle: item.meta,
        priceValue: item.priceValue,
        image: item.image,
        badge: item.videoLabel || '360° VIDEO',
      });
      return;
    }
    onInspect({
      mode: 'collection',
      collectionIdx: findCollectionIdxForMenu(item),
    });
  };

  const triggerInspectPreset = (preset) => {
    if (!onInspect) return;
    if (preset.type === 'alpha') {
      onInspect({ mode: 'live-3d' });
    } else {
      onInspect({
        mode: 'video',
        id: preset.id,
        videoSrc: preset.videoSrc,
        title: preset.title,
        subtitle: preset.meta,
        priceValue: preset.priceValue,
        image: preset.poster,
        badge: preset.label,
      });
    }
  };

  return (
    <section
      id="menu"
      className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden"
    >
      <SectionBackdropFX variant="menu" />

      <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Sticky Column: Heading, Category Pills & Boss/Nescafe/Vessel 360 Video Stage */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <SectionEyebrow label="THE DAILY BREW MENU" dotColor="#DF020B" />
          <h2 className="font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
            <KineticMaskTitle text="BUILT FOR BLACK COFFEE PURISTS." />
          </h2>

          {/* Interactive Category Pills */}
          <div className="flex flex-wrap gap-2">
            {MENU_TABS.map((tab) => {
              const isSelected = activeTab === tab;
              const tabCount = (MENU_ITEMS[tab] || []).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setHoveredId(null);
                    if (tab === 'INSTANT') setActivePresetId('nescafe-gold');
                    else if (tab === 'COLD BREW') setActivePresetId('boss');
                  }}
                  className={`relative px-3.5 py-2 rounded-full text-[11px] font-semibold uppercase tracking-wider border transition-colors ${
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
                    <span>{tab}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-black/15 text-[#050507]' : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {tabCount}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live 360° Can & Vessel Spotlight Stage (Boss Can + Nescafe + Kofee) */}
          <div className="rounded-3xl bg-[#0B0C11]/88 backdrop-blur-xl border border-white/[0.12] p-5 sm:p-6 relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_26px_65px_rgba(0,0,0,0.75)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-[90px] opacity-55 transition-colors duration-500"
              style={{
                background: `radial-gradient(circle, ${tabMeta.glow} 0%, rgba(223,2,11,0.14) 55%, transparent 72%)`,
              }}
            />

            {/* 360° Can & Vessel Switcher Strip */}
            <div className="relative z-10 flex flex-wrap gap-1.5 mb-4">
              {STAGE_360_PRESETS.map((preset) => {
                const selected = !hoveredItem && activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setHoveredId(null);
                      setActivePresetId(preset.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border transition-all ${
                      selected
                        ? 'bg-white text-[#050507] border-white'
                        : 'bg-black/45 text-white/70 border-white/12 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <Play className="w-2.5 h-2.5 fill-current text-[#DF020B]" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative z-10 my-2 h-64 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {hoveredItem ? (
                  hoveredItem.videoSrc ? (
                    <motion.div
                      key={`hover-video-${hoveredItem.id}`}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-center justify-center gap-4"
                    >
                      <div className="relative h-60 w-[135px] rounded-2xl overflow-hidden border border-white/15 bg-black shadow-[0_24px_45px_rgba(0,0,0,0.95)]">
                        <video
                          src={hoveredItem.videoSrc}
                          poster={hoveredItem.image}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 border border-white/15 text-[9px] font-mono text-[#E6B84D]">
                          360°
                        </span>
                      </div>
                      <img
                        src={hoveredItem.image}
                        alt={hoveredItem.name}
                        className="h-44 w-auto object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.95)]"
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`hover-img-${hoveredItem.id}`}
                      initial={{ opacity: 0, scale: 0.9, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="flex flex-col items-center justify-center"
                    >
                      <img
                        src={hoveredItem.image}
                        alt={hoveredItem.name}
                        className="h-52 w-auto object-contain drop-shadow-[0_28px_42px_rgba(0,0,0,0.95)]"
                      />
                    </motion.div>
                  )
                ) : activePreset.type === 'alpha' ? (
                  <motion.div
                    key="preset-kofee-alpha"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center justify-center"
                  >
                    <AlphaVideo360Player
                      src={activePreset.videoSrc}
                      poster={activePreset.poster}
                      mode="auto"
                      autoSpinSeconds={11}
                      className="h-56 w-[156px] drop-shadow-[0_30px_50px_rgba(0,0,0,0.95)]"
                      interactive
                      onClick={() => triggerInspectPreset(activePreset)}
                      ariaLabel="Kofee Smoke Edition 360 preview"
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={`preset-video-${activePreset.id}`}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center justify-center gap-5"
                  >
                    <div
                      onClick={() => triggerInspectPreset(activePreset)}
                      className="relative h-60 w-[138px] rounded-2xl overflow-hidden border border-white/15 bg-black shadow-[0_24px_48px_rgba(0,0,0,0.95)] cursor-pointer group"
                    >
                      <video
                        src={activePreset.videoSrc}
                        poster={activePreset.poster}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 border border-white/15 text-[9px] font-mono text-[#E6B84D]">
                        <Sparkles className="w-2.5 h-2.5" /> 360°
                      </span>
                    </div>
                    <img
                      src={activePreset.poster}
                      alt={activePreset.title}
                      onClick={() => triggerInspectPreset(activePreset)}
                      className="h-44 w-auto object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,0.95)] cursor-pointer hover:scale-105 transition-transform"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative z-10 border-t border-white/10 pt-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-condensed uppercase text-xl text-white truncate">
                  {hoveredItem ? hoveredItem.name : activePreset.title}
                </div>
                <div className="text-[11px] text-white/60 truncate">
                  {hoveredItem ? hoveredItem.meta : activePreset.meta}
                </div>
              </div>
              <span className="font-condensed text-2xl text-[#E6B84D] shrink-0">
                {hoveredItem ? hoveredItem.price : activePreset.price}
              </span>
            </div>
          </div>

          <CovaPillButton
            label={`INSPECT ${hoveredItem ? hoveredItem.name.split('(')[0].trim() : activePreset.label.toUpperCase()}`}
            variant="crimson"
            onClick={() =>
              hoveredItem ? triggerInspectItem(hoveredItem) : triggerInspectPreset(activePreset)
            }
          />
        </div>

        {/* Right Column: Active Category Header + Visual Menu Cards */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0C0D12]/65 backdrop-blur-xl border border-white/[0.12] p-5 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_rgba(0,0,0,0.7)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5 mb-5">
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-2xl border border-white/15 bg-white/[0.04] flex items-center justify-center shrink-0"
                style={{ color: tabMeta.accent }}
              >
                <TabIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-condensed uppercase text-4xl sm:text-5xl text-white leading-none">
                  {activeTab}
                </h3>
                <p className="mt-1 text-xs text-white/55">{tabMeta.subtitle}</p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#E6B84D]/12 border border-[#E6B84D]/35 text-[10px] font-mono uppercase tracking-widest text-[#E6B84D] font-semibold">
              MADE FRESH · 0G SUGAR
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-3.5"
            >
              {enrichedItems.map((item, idx) => (
                <motion.div
                  key={item.id || item.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="group relative rounded-2xl bg-[#12141C]/80 hover:bg-[#171A25] border border-white/[0.08] hover:border-[#E6B84D]/45 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300"
                >
                  {/* Left: Visual Thumbnail / Live Mini-Video Pedestal + Product Details */}
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => triggerInspectItem(item)}
                      title={`Inspect ${item.name}`}
                      className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-[#090A0F] border border-white/10 group-hover:border-[#E6B84D]/40 flex items-center justify-center shrink-0 overflow-hidden transition-colors"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-75 transition-opacity"
                        style={{
                          background: `radial-gradient(circle, ${tabMeta.glow} 0%, transparent 72%)`,
                        }}
                      />
                      {item.videoSrc && hoveredId === item.id ? (
                        <video
                          src={item.videoSrc}
                          poster={item.image}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="relative z-10 w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="relative z-10 h-16 w-16 object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.9)] group-hover:scale-110 transition-transform duration-300"
                        />
                      )}
                      {item.videoSrc && (
                        <span className="absolute bottom-1 right-1 z-20 px-1.5 py-0.5 rounded bg-black/80 border border-white/15 text-[8px] font-mono text-[#E6B84D]">
                          360°
                        </span>
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-condensed uppercase text-xl sm:text-2xl text-white group-hover:text-[#E6B84D] transition-colors leading-tight">
                          {item.name}
                        </h4>
                        {item.videoSrc && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DF020B]/20 border border-[#DF020B]/40 text-[9px] font-mono uppercase tracking-wider text-white">
                            <Play className="w-2.5 h-2.5 fill-current text-[#E6B84D]" />
                            {item.videoLabel}
                          </span>
                        )}
                        {item.mrp && (
                          <span className="text-[11px] font-mono text-white/40 line-through">
                            MRP {item.mrp}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.chips.map((chip) => (
                          <span
                            key={chip}
                            className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-medium text-[#D9D9D9]/80"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Price Badge, Quick Inspect & Cart Controls */}
                  <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerInspectItem(item)}
                        aria-label={`Inspect ${item.name}`}
                        className="w-9 h-9 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-white/65 hover:text-[#E6B84D] transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <span className="px-3.5 py-1.5 rounded-full bg-[#191B24] border border-white/12 group-hover:border-[#DF020B]/60 font-condensed text-xl sm:text-2xl text-white transition-colors">
                        {item.price}
                      </span>
                    </div>

                    <AddToCartControl
                      item={{
                        id: item.id || item.name,
                        variantKey: `${item.id || item.name}::${activeTab}`,
                        title: item.name,
                        subtitle: `${activeTab} · ${item.meta}`,
                        priceValue: item.priceValue,
                        image: item.image,
                      }}
                      cartItems={cartItems}
                      onAddToCart={onAddToCart}
                      onUpdateQty={onUpdateQty}
                      variant="crimson"
                    />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
