import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { GALLERY_CELLS } from '../data/coffeeData';

export default function GallerySection({ onInspectProduct }) {
  const [hoveredId, setHoveredId] = useState(null);

  return (
    <section
      id="gallery"
      className="relative w-full bg-[#050505] pt-10 sm:pt-16 pb-24 sm:pb-32 px-4 sm:px-8"
    >
      {/* Top Gallery Header */}
      <div className="editorial-grid items-start gap-y-6 mb-10 sm:mb-14">
        <div className="col-span-1 sm:col-span-2 lg:col-span-3 flex items-start gap-3 sm:gap-5">
          <h2 className="font-display font-bold text-[#D9D9D9] text-6xl sm:text-8xl lg:text-[124px] leading-[0.88] tracking-[-0.045em]">
            Gallery
          </h2>
          <span className="font-sans text-sm sm:text-lg text-[#D9D9D9]/75 mt-1 sm:mt-3">[03]</span>
        </div>

        <div className="hidden lg:flex flex-col items-end justify-start text-right pt-2 gap-3 text-xs text-[#D9D9D9]/65">
          <span>
            &ldquo;Coffee Rise: Morning
            <br />
            Energy&rdquo;. Since 2024&rdquo;
          </span>
          <button
            type="button"
            onClick={() => onInspectProduct && onInspectProduct(GALLERY_CELLS[0])}
            aria-label="Inspect 360 cup collection"
            className="w-7 h-7 rounded-full border border-white/25 flex items-center justify-center text-white hover:border-[#DF020B] hover:text-[#DF020B] transition-colors"
          >
            +
          </button>
        </div>
      </div>

      {/* Asymmetric 4-Column Bento Grid matching Behance exact slot structure */}
      <div className="editorial-grid gap-y-5 sm:gap-y-6">
        {/* Row 1 Col 1: Subtitle */}
        <div className="flex flex-col justify-start pt-2 pr-4">
          <p className="font-sans text-xs sm:text-sm leading-relaxed text-[#D9D9D9]/75 max-w-[230px]">
            Take your coffee with you. Don&rsquo;t miss a moment to cheer yourself up
          </p>
        </div>

        {/* Row 1 Col 2: Statement + Rounded Outline Pill */}
        <div className="flex flex-col justify-between pt-2 pb-4 pr-2">
          <p className="font-display font-medium text-lg sm:text-2xl leading-snug text-[#D9D9D9]">
            Kickstart your day with &ldquo;Coffee Rise: Morning energy&rdquo;
          </p>
          <div className="mt-8">
            <button
              type="button"
              onClick={() => onInspectProduct && onInspectProduct(GALLERY_CELLS[0])}
              className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-white/25 hover:border-[#DF020B] text-center text-[11px] sm:text-xs text-[#D9D9D9] hover:text-white transition-colors"
            >
              9 Signature Studio Angles
              <br />
              &amp; Live Pour Rituals
            </button>
          </div>
        </div>

        {/* Remaining Bento Cells */}
        {GALLERY_CELLS.map((cell, idx) => {
          if (cell.type === 'typo-blur') {
            return (
              <div
                key={`blur-${idx}`}
                className="relative aspect-square rounded-sm border border-white/[0.06] bg-[#070707] flex items-center justify-center overflow-hidden select-none"
              >
                <span className="font-display font-bold text-[110px] sm:text-[148px] text-[#D9D9D9]/90 blur-[5px] tracking-tighter">
                  {cell.text}
                </span>
              </div>
            );
          }

          if (cell.type === 'cta-cell') {
            return (
              <button
                key={`cta-${idx}`}
                type="button"
                onClick={() => onInspectProduct && onInspectProduct(GALLERY_CELLS[0])}
                className="group relative aspect-square rounded-sm border border-white/[0.06] bg-[#060606] p-5 sm:p-6 flex items-start justify-between text-left hover:border-[#DF020B]/50 transition-colors"
              >
                <span className="font-display font-bold text-3xl sm:text-5xl leading-[0.96] text-white whitespace-pre-line">
                  {cell.label}
                </span>
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-[4px] border border-white/40 text-white group-hover:bg-[#DF020B] group-hover:border-[#DF020B] group-hover:text-[#050505] transition-colors shrink-0 mt-1">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            );
          }

          if (cell.type === 'typo-sharp') {
            return (
              <div
                key={`sharp-${idx}`}
                className="relative aspect-square rounded-sm border border-white/[0.06] bg-[#060606] flex flex-col items-center justify-center text-center p-6"
              >
                <span className="font-display font-bold text-5xl sm:text-6xl text-white tracking-tight">
                  {cell.title}
                </span>
                <span className="mt-1 font-sans text-xs sm:text-sm text-[#D9D9D9]/75">
                  {cell.subtitle}
                </span>
              </div>
            );
          }

          const isHovered = hoveredId === cell.id;

          return (
            <motion.button
              key={cell.id}
              type="button"
              onClick={() => onInspectProduct && onInspectProduct(cell)}
              onMouseEnter={() => setHoveredId(cell.id)}
              onMouseLeave={() => setHoveredId(null)}
              whileHover={{ y: -5 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="group relative aspect-square rounded-sm border border-white/[0.08] overflow-hidden flex flex-col justify-between text-left bg-[#080808] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#DF020B]"
              style={{
                borderColor: isHovered ? cell.accentBorder : undefined,
              }}
            >
              {/* Atmospheric Gradient Backdrop */}
              <div
                aria-hidden="true"
                className="absolute inset-0 transition-opacity duration-500"
                style={{ background: cell.glow }}
              />

              {/* Live Looping Video Cards OR Larger Transparent Cup Cutouts */}
              <div className="relative z-10 flex-1 w-full flex items-center justify-center p-2 sm:p-3 overflow-hidden">
                {cell.video ? (
                  <video
                    src={cell.video}
                    poster={cell.image}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover scale-105 video-vignette-mask contrast-[1.18] brightness-[0.95] transition-transform duration-700 group-hover:scale-110"
                  />
                ) : (
                  <img
                    src={cell.cutout}
                    alt={`${cell.title} ${cell.number}`}
                    loading="lazy"
                    className="max-h-[92%] w-auto object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.95)] transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>

              {/* Card Footer Metadata matching Behance */}
              <div className="relative z-10 w-full px-3.5 py-2.5 bg-black/80 backdrop-blur-sm border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px]">
                <span className="font-sans font-medium text-[#D9D9D9] truncate group-hover:text-white transition-colors">
                  {cell.title}
                </span>
                <span className="hidden sm:inline text-[10px] text-[#D9D9D9]/45 truncate">
                  {cell.author}
                </span>
                <span className="font-sans font-medium text-[#D9D9D9] shrink-0">
                  {cell.number}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
