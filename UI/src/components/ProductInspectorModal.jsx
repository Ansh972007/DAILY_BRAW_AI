import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag } from 'lucide-react';
import {
  ALL_ANGLE_CUTOUTS,
  COLOR_CUP_VARIANTS,
  EXTRA_COLLECTION_GALLERY,
  HERO_360_CUPS,
} from '../data/covaCoffeeData';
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
  const [mode, setMode] = useState('collection'); // 'live-3d' | '360' | 'pour-seq' | 'color-spin' | 'morph' | 'collection' | 'video'
  const [angleIdx, setAngleIdx] = useState(0);
  const [collectionIdx, setCollectionIdx] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(1);
  const dragStart = useRef(null);

  useEffect(() => {
    if (!initialPayload) return;
    if (initialPayload.mode === 'burgundy') {
      setMode('color-spin');
      setColorIdx(0);
    } else if (initialPayload.videoSrc || initialPayload.mode === 'video') {
      setMode('video');
      setColorIdx(0);
    } else {
      setMode(initialPayload.mode || 'collection');
      setColorIdx(initialPayload.colorIdx ?? 0);
    }
    setAngleIdx(initialPayload.angleIndex ?? 0);
    setCollectionIdx(initialPayload.collectionIdx ?? 0);
    setSizeIdx(1);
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
  const activeColor = COLOR_CUP_VARIANTS[colorIdx] || COLOR_CUP_VARIANTS[0];
  const activeSize = CUP_SIZE_VARIANTS[sizeIdx] || CUP_SIZE_VARIANTS[1];

  const isSizedVessel = mode === 'collection' || mode === 'color-spin' || mode === 'live-3d' || mode === '360';

  const headerTitle =
    mode === 'video'
      ? initialPayload?.title || 'DAILY BREW 360° PREVIEW'
      : mode === 'collection'
      ? activeCollection.title
      : mode === 'color-spin'
      ? activeColor.name.toUpperCase()
      : mode === 'live-3d'
      ? HERO_360_CUPS[0].title
      : mode === 'morph'
      ? 'BEAN SPIRAL EDITION'
      : initialPayload?.title || 'DAILY BREW SIGNATURE CUP';

  const headerBadge =
    mode === 'video'
      ? initialPayload?.badge || '360° VIDEO'
      : mode === 'collection'
      ? activeCollection.badge || '360° VIEW'
      : mode === 'color-spin'
      ? 'CRAFT FINISH'
      : '360° VIEW';

  const activeCartCandidate =
    mode === 'video'
      ? {
          id: initialPayload?.id || 'menu-featured',
          variantKey: `${initialPayload?.id || 'menu-featured'}::360`,
          title: initialPayload?.title || 'DAILY BREW SELECTION',
          subtitle: initialPayload?.subtitle || '100% Arabica Craft',
          priceValue: initialPayload?.priceValue || 540,
          image: initialPayload?.image || '/assets/beans/can-boss.png',
        }
      : mode === 'collection'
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
          id: `color-${activeColor.id}`,
          variantKey: `color-${activeColor.id}::${activeSize.label}`,
          title: activeColor.name.toUpperCase(),
          subtitle: `${activeSize.label} · ${activeColor.tag}`,
          priceValue: 1699 + activeSize.addon,
          image: '/assets/cups/cutout-1.png',
        }
      : {
          id: 'house-black',
          variantKey: `house-black::${activeSize.label}`,
          title: HERO_360_CUPS[0].title,
          subtitle: `${activeSize.label} · Signature 360° Edition`,
          priceValue: (HERO_360_CUPS[0].priceValue || 540) + activeSize.addon,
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
            aria-label={headerTitle}
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-[#0B0C10] overflow-hidden shadow-2xl"
          >
            {/* Header locked to the opened item */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2.5 py-0.5 rounded-full bg-[#DF020B] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {headerBadge}
                </span>
                <h3 className="font-condensed uppercase text-2xl text-white tracking-wide truncate">
                  {headerTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#D9D9D9] hover:text-white hover:border-[#DF020B] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Single-Cup / Single-Product Focused Stage */}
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
              className="relative min-h-[390px] sm:min-h-[450px] flex flex-col items-center justify-center bg-[#050507] select-none overflow-hidden px-6 py-6"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    mode === 'collection' && activeCollection.glow
                      ? activeCollection.glow
                      : 'radial-gradient(circle at 50% 50%, rgba(223,2,11,0.34), rgba(230,184,77,0.12) 42%, rgba(5,5,7,0.98) 74%)',
                }}
              />

              {mode === 'live-3d' && (
                <div className="relative z-10 flex flex-col items-center text-center">
                  <AlphaVideo360Player
                    src="/assets/videos/kofee-360-alpha.mp4"
                    poster="/assets/collection/cup-kofee.png"
                    mode="auto"
                    autoSpinSeconds={8}
                    className="h-72 w-[184px] sm:h-80 sm:w-[205px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                    interactive
                    ariaLabel={HERO_360_CUPS[0].title}
                  />
                  <span className="mt-2 text-[11px] text-[#D9D9D9]/70">
                    Drag horizontally to rotate this vessel 360°
                  </span>
                </div>
              )}

              {mode === '360' && (
                <div className="relative z-10 flex flex-col items-center text-center">
                  <img
                    src={
                      initialPayload?.cutout ||
                      initialPayload?.image ||
                      ALL_ANGLE_CUTOUTS[angleIdx]
                    }
                    alt={headerTitle}
                    draggable={false}
                    className="h-64 sm:h-76 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)] cursor-grab active:cursor-grabbing"
                  />
                  <span className="mt-3 text-[11px] text-[#D9D9D9]/70">
                    {initialPayload?.description ||
                      `Drag horizontally to rotate angle (${angleIdx + 1}/9)`}
                  </span>
                </div>
              )}

              {mode === 'pour-seq' && (
                <TransparentSequencePlayer
                  src="/assets/sequences/coffee-pour-sheet.png"
                  fps={10}
                  className="relative z-10 h-72 sm:h-80 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                />
              )}

              {mode === 'color-spin' && (
                <div className="relative z-10 flex flex-col items-center text-center">
                  <TransparentSequencePlayer
                    src={activeColor.sheet}
                    fps={12}
                    className="h-68 sm:h-76 w-auto object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                  />
                  <span className="mt-2 text-xs text-[#E6B84D] font-mono uppercase tracking-widest">
                    {activeColor.tag}
                  </span>
                </div>
              )}

              {mode === 'morph' && (
                <AlphaVideo360Player
                  src="/assets/videos/starbucks-beans-morph-alpha.mp4"
                  poster="/assets/cups/cutout-1.png"
                  mode="auto"
                  playbackRate={1.0}
                  alt="Spiraling coffee beans forming Daily Brew cup"
                  className="relative z-10 h-72 w-[162px] sm:h-80 sm:w-[180px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                />
              )}

              {mode === 'video' && (
                <div className="relative z-10 flex flex-col items-center w-full max-w-md">
                  <div className="relative aspect-[9/16] max-h-[320px] w-full max-w-[200px] rounded-2xl overflow-hidden border border-white/15 bg-black shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
                    <video
                      key={initialPayload?.videoSrc}
                      src={initialPayload?.videoSrc}
                      poster={initialPayload?.image}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {initialPayload?.subtitle && (
                    <p className="mt-3 text-xs text-[#D9D9D9]/75 text-center max-w-sm">
                      {initialPayload.subtitle}
                    </p>
                  )}
                </div>
              )}

              {mode === 'collection' && (
                <div className="relative z-10 w-full flex flex-col items-center text-center">
                  {/* Single Particular Cup 360° Photographic Viewer */}
                  <RealHeroCup3D
                    cups={[activeCollection]}
                    activeIndex={0}
                    autoRotateSpeed={1.2}
                    className="h-[220px] w-[140px] sm:h-[260px] sm:w-[165px] drop-shadow-[0_28px_50px_rgba(0,0,0,0.95)]"
                  />

                  <p className="mt-3 text-xs text-[#D9D9D9]/75 max-w-md">
                    {activeCollection.notes}
                  </p>
                  <span className="mt-1 text-[10px] font-mono uppercase tracking-widest text-white/45">
                    Drag horizontally to rotate {activeCollection.title} 360°
                  </span>
                </div>
              )}

              {/* Size Variant Customization for Vessels */}
              {isSizedVessel && (
                <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2">
                  {CUP_SIZE_VARIANTS.map((sz, sIdx) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSizeIdx(sIdx)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                        sIdx === sizeIdx
                          ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                          : 'bg-white/[0.04] text-[#D9D9D9]/80 border-white/15 hover:border-white/40'
                      }`}
                    >
                      {sz.label} {sz.addon > 0 ? `(+${formatINR(sz.addon)})` : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Action Bar: Price + Add to Bag */}
            <div className="px-6 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/45">
                  EDITION PRICE
                </div>
                <div className="font-condensed text-3xl text-[#E6B84D] leading-none">
                  {formatINR(activeCartCandidate.priceValue)}
                </div>
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                {onAddToCart && (
                  <button
                    type="button"
                    onClick={() => onAddToCart(activeCartCandidate)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E6B84D] hover:bg-[#f2c866] text-[#050507] text-xs font-bold uppercase tracking-wide transition-colors shadow-lg"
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
