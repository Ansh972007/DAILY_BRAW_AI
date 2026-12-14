import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NAV_ITEMS } from '../data/coffeeData';

export function BrandSignature({ className = '' }) {
  return (
    <a
      href="#hero"
      className={`inline-flex items-center gap-2 group select-none ${className}`}
      aria-label="Coffee Rise Home"
    >
      <span className="font-display font-bold italic text-base sm:text-lg tracking-[-0.04em] text-white flex items-center gap-1.5">
        <span>COFFEE</span>
        <span className="text-[#DF020B]">RISE</span>
      </span>
    </a>
  );
}

export default function NavbarAndOverlay({ activeSection = 'hero', onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const focusedId = hoveredId || activeSection || 'about';

  const handleSelect = (id) => {
    setMenuOpen(false);
    if (onNavigate) {
      onNavigate(id);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Minimalist Transparent Header Bar */}
      <header className="fixed top-0 left-0 right-0 z-40 px-4 sm:px-8 py-5 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <BrandSignature />
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          className="pointer-events-auto group flex flex-col justify-center items-end gap-[7px] w-11 h-11 rounded-full bg-black/30 backdrop-blur-sm border border-white/10 px-2.5 hover:border-[#DF020B]/70 transition-colors"
        >
          <span className="block w-6 h-[1.5px] bg-[#D9D9D9] group-hover:bg-white transition-all duration-300 group-hover:w-7" />
          <span className="block w-6 h-[1.5px] bg-[#D9D9D9] group-hover:bg-[#DF020B] transition-all duration-300" />
        </button>
      </header>

      {/* Fullscreen Editorial Depth-of-Field Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 bg-[#050505] text-[#D9D9D9] flex flex-col justify-between overflow-hidden"
          >
            {/* 4-Column Structural Hairline Grid Overlay */}
            <div className="pointer-events-none absolute inset-0 px-4 sm:px-8">
              <div className="editorial-grid h-full">
                <div className="border-x border-white/[0.06] h-full" />
                <div className="border-x border-white/[0.06] h-full hidden sm:block" />
                <div className="border-x border-white/[0.06] h-full hidden lg:block" />
                <div className="border-x border-white/[0.06] h-full hidden lg:block" />
              </div>
            </div>

            {/* Subtle Crimson Ambient Glow */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full opacity-25 blur-[120px]"
              style={{ background: 'radial-gradient(circle, #DF020B 0%, transparent 70%)' }}
            />

            {/* Top Bar inside Overlay */}
            <div className="relative z-10 px-4 sm:px-8 py-5 flex items-center justify-between">
              <BrandSignature />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-[#D9D9D9] hover:text-white hover:border-[#DF020B] transition-colors text-xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Main Overlay Grid: Left Micro List + Center Oversized Depth-of-Field Links */}
            <div className="relative z-10 flex-1 px-4 sm:px-8 flex items-center">
              <div className="editorial-grid w-full items-center">
                {/* Col 1: Vertical Micro Nav */}
                <div className="hidden sm:flex flex-col gap-2.5 self-center text-xs tracking-wide">
                  {NAV_ITEMS.map((item) => {
                    const isFocused = focusedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHoveredId(item.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => handleSelect(item.id)}
                        className={`text-left flex items-center gap-2 transition-colors duration-200 ${
                          isFocused ? 'text-[#DF020B] font-medium' : 'text-[#D9D9D9]/65 hover:text-white'
                        }`}
                      >
                        <span className="w-4 inline-block text-[#DF020B]">
                          {isFocused ? '→' : ''}
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Cols 2-4: Oversized Display Links with Depth-of-Field Blur on Unfocused Items */}
                <nav
                  aria-label="Primary sections"
                  className="col-span-1 sm:col-span-1 lg:col-span-3 flex flex-col gap-2 sm:gap-4"
                >
                  {NAV_ITEMS.map((item) => {
                    const isFocused = focusedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHoveredId(item.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => handleSelect(item.id)}
                        className="group relative flex items-baseline gap-4 sm:gap-8 text-left transition-all duration-300"
                      >
                        <span
                          className={`font-sans text-xs sm:text-sm transition-all duration-300 ${
                            isFocused ? 'text-[#D9D9D9] opacity-100' : 'opacity-25 blur-[1.5px]'
                          }`}
                        >
                          {item.index}
                        </span>
                        <span
                          className={`font-display font-bold text-4xl sm:text-6xl lg:text-[84px] leading-[0.95] transition-all duration-300 ${
                            isFocused
                              ? 'text-white blur-0 scale-100 opacity-100'
                              : 'text-[#D9D9D9]/55 blur-[3.5px] opacity-60 group-hover:blur-0 group-hover:opacity-100'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Bottom Metadata Strip */}
            <div className="relative z-10 px-4 sm:px-8 py-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs text-[#D9D9D9]/60">
              <span>"Coffee Rise: Morning Energy". Since 2024</span>
              <span className="text-[#DF020B] font-medium">Pure Black Craft • Edition 088</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
