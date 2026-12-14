import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Search, Sparkles, X } from 'lucide-react';
import { UNIFIED_CATALOG_ITEMS } from '../utils/catalogResolver';
import AddToCartControl from './AddToCartControl';

const SEARCH_CATS = ['All', 'Cold Brew', 'Roasted Beans', 'Vessels'];

export default function CatalogSearchModal({
  isOpen,
  onClose,
  cartItems = [],
  onAddToCart,
  onUpdateQty,
  onInspectItem,
  onAskBuddy,
}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose && onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const matches = UNIFIED_CATALOG_ITEMS.filter((item) => {
    const hay = `${item.title} ${item.category} ${item.subtitle} ${item.details}`.toLowerCase();
    if (cat === 'Cold Brew' && !/cold brew|instant/i.test(hay)) return false;
    if (cat === 'Roasted Beans' && !/bean|roast|grind|500g|1 kg/i.test(hay)) return false;
    if (cat === 'Vessels' && !item.image.includes('/collection/cup-')) return false;
    if (!query.trim()) return true;
    const terms = query.trim().toLowerCase().split(/\s+/);
    return terms.every((t) => hay.includes(t));
  }).slice(0, 12);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search Daily Brew Catalog"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xl flex items-start justify-center pt-16 sm:pt-24 px-4 pb-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-[#0B0E17] border border-[#E6B84D]/45 shadow-[0_32px_100px_rgba(0,0,0,0.95)] overflow-hidden"
          >
            {/* Search Input Header */}
            <div className="p-4 sm:p-5 border-b border-white/10 bg-[#121625] space-y-3">
              <div className="flex items-center gap-3">
                <Search className="w-5 h-5 text-[#E6B84D] shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Cold Brew, Hazelnut, Roasted Beans, Instant, or Cups..."
                  className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-white/40 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-xs text-white/55 hover:text-white px-2 py-1"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.18] flex items-center justify-center text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {SEARCH_CATS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCat(c)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        cat === c
                          ? 'bg-[#E6B84D] border-[#E6B84D] text-[#050507]'
                          : 'bg-white/[0.04] border-white/12 text-white/75 hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-white/45">
                  {matches.length} {matches.length === 1 ? 'result' : 'results'} · ESC to close
                </span>
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2.5">
              {matches.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 text-center space-y-3">
                  <Sparkles className="w-6 h-6 text-[#E6B84D] mx-auto" />
                  <p className="text-xs text-white/75">
                    No catalog items matched &ldquo;{query}&rdquo;. Ask Brew Buddy AI for custom recommendations!
                  </p>
                  {onAskBuddy && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose && onClose();
                        onAskBuddy(query);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6B84D] text-[#050507] text-xs font-bold"
                    >
                      <Bot className="w-3.5 h-3.5" /> Ask Brew Buddy about &ldquo;{query}&rdquo;
                    </button>
                  )}
                </div>
              ) : (
                matches.map((item) => {
                  const cartPayload = {
                    id: item.id,
                    variantKey: `${item.id}::${item.title}`,
                    title: item.title,
                    subtitle: item.subtitle,
                    priceValue: item.priceValue,
                    image: item.image,
                  };
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#111523] hover:bg-[#161C2E] border border-white/10 hover:border-[#E6B84D]/45 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose && onClose();
                          onInspectItem && onInspectItem({ mode: 'collection', collectionIdx: 0 });
                        }}
                        className="flex items-center gap-3.5 min-w-0 text-left flex-1"
                      >
                        <div className="w-14 h-14 rounded-xl bg-black/70 border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-auto object-contain"
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-white truncate">
                              {item.title}
                            </span>
                            <span className="font-condensed text-lg text-[#E6B84D] leading-none">
                              {item.priceLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-white/65 truncate">
                            {item.details || item.subtitle}
                          </div>
                        </div>
                      </button>

                      {onAddToCart && (
                        <div className="shrink-0">
                          <AddToCartControl
                            item={cartPayload}
                            cartItems={cartItems}
                            onAddToCart={onAddToCart}
                            onUpdateQty={onUpdateQty}
                            label="ADD TO BAG"
                            variant="gold"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
