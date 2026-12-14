import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCw, Sparkles, Droplets, Layers, Palette, Box, Search, ShoppingBag } from 'lucide-react';
import { ALL_ANGLE_CUTOUTS, COLOR_CUP_VARIANTS, EXTRA_COLLECTION_GALLERY, HERO_360_CUPS } from '../data/covaCoffeeData';
import TransparentSequencePlayer from './TransparentSequencePlayer';
import AlphaVideo360Player from './AlphaVideo360Player';
import RealHeroCup3D from './RealHeroCup3D';
import { formatINR } from './OrderBagDrawer';
import { CovaPillButton } from './MotionPrimitives';

const CUP_SIZE_VARIANTS = [
  { id: '250ml', label: '250ml', addon: 0 },
  { id: '350ml', label: '350ml', addon: 150 },
  { id: '500ml', label: '500ml Pro', addon: 300 },
];

export default function ProductInspectorModal({ initialPayload, onClose, onAddToCart }) {
  const isOpen = Boolean(initialPayload);
  const [mode, setMode] = useState('live-3d'); // 'live-3d' | '360' | 'pour-seq' | 'color-spin' | 'morph' | 'collection'
  const [angleIdx, setAngleIdx] = useState(0);
  const [collectionIdx, setCollectionIdx] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const dragStart = useRef(null);

  useEffect(() => {
    if (!initialPayload) return;
    if (initialPayload.mode === 'burgundy') {
      setMode('color-spin');
      setColorIdx(0);
    } else {
      setMode(initialPayload.mode || 'collection');
      setColorIdx(initialPayload.colorIdx ?? 0);
    }
    setAngleIdx(initialPayload.angleIndex ?? 0);
    setCollectionIdx(initialPayload.collectionIdx ?? 0);
    setSizeIdx(1);
    setSearchQuery('');
  }, [initialPayload]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handlePointerMove = (e) => {
    if (mode !== '360' || dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    if (Math.abs(dx) > 18) {
      const dir = dx > 0 ? 1 : -1;
      setAngleIdx((p) => (p + dir + ALL_ANGLE_CUTOUTS.length) % ALL_ANGLE_CUTOUTS.length);
      dragStart.current = e.clientX;
    }
  };

  const activeCollection = EXTRA_COLLECTION_GALLERY[collectionIdx] || EXTRA_COLLECTION_GALLERY[0];
  const activeSize = CUP_SIZE_VARIANTS[sizeIdx] || CUP_SIZE_VARIANTS[1];
  const activeCartCandidate =
    mode === 'collection'
      ? {
          id: activeCollection.id,
          variantKey: `${activeCollection.id}::${activeSize.label}`,
          title: activeCollection.title,
          subtitle: `${activeSize.label} · ${activeCollection.notes}`,
          priceValue: (activeCollection.priceValue || 1499) + activeSize.addon,
          image: activeCollection.image,
        }
      : mode === 'color-spin'
      ? {
          id: `color-${(COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0]).id}`,
          variantKey: `color-${(COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0]).id}::${activeSize.label}`,
          title: (COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0]).name.toUpperCase(),
          subtitle: `${activeSize.label} · ${(COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0]).tag}`,
          priceValue: 1699 + activeSize.addon,
          image: '/assets/cups/cutout-1.png',
        }
      : {
          id: 'house-black',
          variantKey: `house-black::${activeSize.label}`,
          title: HERO_360_CUPS[0].title,
          subtitle: `${activeSize.label} · Signature 360° Edition`,
          priceValue: (HERO_360_CUPS[0].priceValue || 1899) + activeSize.addon,
          image: HERO_360_CUPS[0].poster,
        };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md overflow-y-auto overscroll-contain flex items-start sm:items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Daily Brew Vessel Inspector"
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-3xl border border-white/15 bg-[#0B0C10] overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-0.5 rounded-full bg-[#DF020B] text-white text-[10px] font-bold">
                  NO-BG 3D
                </span>
                <h3 className="font-condensed uppercase text-2xl text-white tracking-wide">
                  {mode === 'collection' ? activeCollection.title : 'DAILY BREW VESSEL INSPECTOR'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#D9D9D9] hover:text-white hover:border-[#DF020B] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Object-Only Stage */}
            <div
              onPointerDown={(e) => {
                if (mode === '360') dragStart.current = e.clientX;
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={() => {
                dragStart.current = null;
              }}
              onPointerLeave={() => {
                dragStart.current = null;
              }}
              className="relative h-[370px] sm:h-[440px] flex flex-col items-center justify-center bg-[#050507] select-none overflow-hidden px-4"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(223,2,11,0.34), rgba(230,184,77,0.12) 42%, rgba(5,5,7,0.98) 74%)',
                }}
              />

              {mode === 'live-3d' && (
                <div className="relative z-10 flex flex-col items-center">
                  <AlphaVideo360Player
                    src="/assets/videos/kofee-360-alpha.mp4"
                    poster="/assets/collection/cup-kofee.png"
                    mode="auto"
                    autoSpinSeconds={8}
                    className="h-72 w-[184px] sm:h-88 sm:w-[224px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                    interactive
                    ariaLabel="Kofee Smoke Edition 360 HD vessel"
                  />
                  <span className="mt-1 text-[11px] text-[#D9D9D9]/65">
                    Drag horizontally to scrub the Kofee Smoke Edition 360° HD turntable
                  </span>
                </div>
              )}

              {mode === '360' && (
                <>
                  <img
                    src={ALL_ANGLE_CUTOUTS[angleIdx]}
                    alt="Daily Brew 360 cup angle"
                    draggable={false}
                    className="relative z-10 h-64 sm:h-80 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)] cursor-grab active:cursor-grabbing"
                  />
                  <span className="relative z-10 mt-3 text-[11px] text-[#D9D9D9]/65">
                    Drag horizontally to spin all 9 angles ({angleIdx + 1}/9)
                  </span>
                </>
              )}

              {mode === 'pour-seq' && (
                <TransparentSequencePlayer
                  src="/assets/sequences/coffee-pour-sheet.png"
                  fps={10}
                  className="relative z-10 h-72 sm:h-80 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                />
              )}

              {mode === 'color-spin' && (
                <div className="relative z-10 flex flex-col items-center">
                  <TransparentSequencePlayer
                    src={(COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0]).sheet}
                    fps={12}
                    className="h-68 sm:h-76 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                  />
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {COLOR_CUP_VARIANTS.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setColorIdx(idx)}
                        className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase border transition-all flex items-center gap-1.5 ${
                          idx === colorIdx
                            ? 'bg-white text-[#050507] border-white scale-105'
                            : 'bg-black/60 text-[#D9D9D9]/75 border-white/15 hover:border-white/40'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/30"
                          style={{ backgroundColor: v.swatch }}
                        />
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'morph' && (
                <AlphaVideo360Player
                  src="/assets/videos/starbucks-beans-morph-alpha.mp4"
                  poster="/assets/cups/cutout-1.png"
                  mode="auto"
                  playbackRate={1.0}
                  alt="Spiraling coffee beans forming black Starbucks cup"
                  className="relative z-10 h-72 w-[162px] sm:h-88 sm:w-[198px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                />
              )}

              {mode === 'collection' && (
                <div className="relative z-10 w-full flex flex-col items-center">
                  <div className="mb-2 w-full max-w-xs relative">
                    <Search className="w-3.5 h-3.5 text-white/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        const q = e.target.value;
                        setSearchQuery(q);
                        const matchIdx = EXTRA_COLLECTION_GALLERY.findIndex((c) =>
                          `${c.title} ${c.notes}`.toLowerCase().includes(q.trim().toLowerCase())
                        );
                        if (matchIdx >= 0) setCollectionIdx(matchIdx);
                      }}
                      placeholder="Filter all 14 cups (e.g. Cyan, Icerocks, Tea)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#E6B84D]"
                    />
                  </div>

                  {/* Interactive 360° Photographic Viewer for ALL 14 Cups */}
                  <RealHeroCup3D
                    cups={EXTRA_COLLECTION_GALLERY}
                    activeIndex={collectionIdx}
                    autoRotateSpeed={1.2}
                    className="h-[192px] w-[122px] sm:h-[228px] sm:w-[145px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                  />

                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#D9D9D9]/75">
                    <span className="text-[#E6B84D] font-condensed text-xl tracking-wide">
                      {formatINR(activeCartCandidate.priceValue)}
                    </span>
                    <span className="text-white/30">·</span>
                    <span>Drag horizontally to rotate 360°</span>
                  </div>

                  {/* Size Variant Customization */}
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {CUP_SIZE_VARIANTS.map((sz, sIdx) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => setSizeIdx(sIdx)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all ${
                          sIdx === sizeIdx
                            ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                            : 'bg-white/[0.04] text-[#D9D9D9]/80 border-white/15 hover:border-white/40'
                        }`}
                      >
                        {sz.label} {sz.addon > 0 ? `(+${formatINR(sz.addon)})` : ''}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 max-w-xl">
                    {EXTRA_COLLECTION_GALLERY.map((c, idx) => {
                      const matches =
                        !searchQuery.trim() ||
                        `${c.title} ${c.notes}`.toLowerCase().includes(searchQuery.trim().toLowerCase());
                      if (!matches) return null;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCollectionIdx(idx)}
                          title={`${c.title} · 360° View`}
                          className={`w-9 h-9 rounded-xl border p-1 transition-all ${
                            idx === collectionIdx
                              ? 'border-[#E6B84D] bg-white/12 scale-110'
                              : 'border-white/10 bg-black/50 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img src={c.image} alt={c.title} className="w-full h-full object-contain" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Controls */}
            <div className="px-6 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('live-3d')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === 'live-3d'
                      ? 'bg-[#DF020B] text-white border-[#DF020B]'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <Box className="w-3 h-3" /> Kofee 360° HD
                </button>
                <button
                  type="button"
                  onClick={() => setMode('360')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === '360'
                      ? 'bg-white text-[#050507] border-white'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <RotateCw className="w-3 h-3" /> Black 360°
                </button>
                <button
                  type="button"
                  onClick={() => setMode('pour-seq')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === 'pour-seq'
                      ? 'bg-[#DF020B] text-white border-[#DF020B]'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <Droplets className="w-3 h-3" /> Pour &amp; Ice
                </button>
                <button
                  type="button"
                  onClick={() => setMode('color-spin')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === 'color-spin'
                      ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <Palette className="w-3 h-3" /> Color Spins
                </button>
                <button
                  type="button"
                  onClick={() => setMode('morph')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === 'morph'
                      ? 'bg-[#DF020B] text-white border-[#DF020B]'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <Sparkles className="w-3 h-3" /> Bean Morph
                </button>
                <button
                  type="button"
                  onClick={() => setMode('collection')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                    mode === 'collection'
                      ? 'bg-white text-[#050507] border-white'
                      : 'border-white/20 text-[#D9D9D9] hover:border-white/50'
                  }`}
                >
                  <Layers className="w-3 h-3" /> All Cups
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {onAddToCart && (
                  <button
                    type="button"
                    onClick={() => onAddToCart(activeCartCandidate)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E6B84D] hover:bg-[#f2c866] text-[#050507] text-xs font-bold uppercase tracking-wide transition-colors shadow-lg"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    ADD TO BAG — {formatINR(activeCartCandidate.priceValue)}
                  </button>
                )}
                <CovaPillButton
                  label="MENU"
                  variant="crimson"
                  onClick={() => {
                    onClose();
                    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
