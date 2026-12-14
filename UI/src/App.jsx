import { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import FloatingPillNavbar from './components/FloatingPillNavbar';
import CovaHeroSection from './components/CovaHeroSection';
import FavoritesAndBannerSection from './components/FavoritesAndBannerSection';
import BeansShowcaseSection from './components/BeansShowcaseSection';
import CraftAndOriginsSection from './components/CraftAndOriginsSection';
import StickyMenuSection from './components/StickyMenuSection';
import ExperienceAndSpotlightSection from './components/ExperienceAndSpotlightSection';
import ReviewsLocationsFooterSection from './components/ReviewsLocationsFooterSection';
import ProductInspectorModal from './components/ProductInspectorModal';
import OrderBagDrawer from './components/OrderBagDrawer';
import BrandIntroCurtain from './components/BrandIntroCurtain';
import SectionChapterRail from './components/SectionChapterRail';

export default function App() {
  const [inspectedPayload, setInspectedPayload] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [bagToast, setBagToast] = useState(null);
  const progressRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const updateProgress = () => {
      if (!progressRef.current) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      progressRef.current.style.transform = `scaleX(${pct})`;
    };

    if (reduced) {
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
      return () => window.removeEventListener('scroll', updateProgress);
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    window.__lenis = lenis;
    lenis.on('scroll', updateProgress);

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    updateProgress();

    const onAnchorClick = (e) => {
      const link = e.target?.closest?.('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { duration: 1.05 });
      }
    };
    document.addEventListener('click', onAnchorClick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('click', onAnchorClick);
      delete window.__lenis;
      lenis.destroy();
    };
  }, []);

  const openInspector = (payload = { mode: 'collection', collectionIdx: 0 }) => {
    if (typeof payload === 'number') {
      setInspectedPayload({ mode: 'collection', collectionIdx: payload });
    } else {
      setInspectedPayload(payload);
    }
  };

  const addToCart = (item, openDrawer = false) => {
    const variantKey = item.variantKey || `${item.id}::${item.subtitle || 'std'}`;
    setCartItems((prev) => {
      const idx = prev.findIndex((x) => x.variantKey === variantKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + (item.qty || 1) };
        return next;
      }
      return [
        ...prev,
        {
          id: item.id,
          variantKey,
          title: item.title,
          subtitle: item.subtitle || 'Signature Edition',
          priceValue: Number(item.priceValue) || 349,
          image: item.image || '/assets/cups/cutout-1.png',
          qty: item.qty || 1,
        },
      ];
    });
    if (openDrawer) {
      setBagOpen(true);
    } else {
      setBagToast(`${item.title} added to bag`);
      setTimeout(() => setBagToast(null), 2200);
    }
  };

  const updateCartQty = (variantKey, newQty) => {
    if (newQty <= 0) {
      setCartItems((prev) => prev.filter((x) => x.variantKey !== variantKey));
      return;
    }
    setCartItems((prev) =>
      prev.map((x) => (x.variantKey === variantKey ? { ...x, qty: newQty } : x))
    );
  };

  const removeFromCart = (variantKey) => {
    setCartItems((prev) => prev.filter((x) => x.variantKey !== variantKey));
  };

  const clearCart = () => setCartItems([]);

  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const cartSubtotal = cartItems.reduce((acc, item) => acc + item.priceValue * item.qty, 0);

  return (
    <div className="relative min-h-screen w-full bg-[#050507] text-[#F4F4F5] overflow-x-hidden">
      {/* Top Crimson Scroll Progress Hairline */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#DF020B] origin-left z-50 pointer-events-none"
        style={{ transform: 'scaleX(0)' }}
      />

      {/* Editorial Reveal Curtain, Floating Navbar & Right-Side Architectural Scroll Spine */}
      <BrandIntroCurtain />
      <FloatingPillNavbar
        onOpenInspector={(payload) => openInspector(payload || { mode: 'collection', collectionIdx: 0 })}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenBag={() => setBagOpen(true)}
      />
      <SectionChapterRail onOpenInspector={() => openInspector({ mode: 'collection', collectionIdx: 0 })} />

      <main>
        <CovaHeroSection onOpenInspector={openInspector} />
        <FavoritesAndBannerSection onInspect={openInspector} onAddToCart={addToCart} />
        <BeansShowcaseSection onInspect={openInspector} onAddToCart={addToCart} />
        <CraftAndOriginsSection onInspect={openInspector} />
        <StickyMenuSection onInspect={openInspector} onAddToCart={addToCart} />
        <ExperienceAndSpotlightSection onInspect={openInspector} onAddToCart={addToCart} />
        <ReviewsLocationsFooterSection onInspect={openInspector} />
      </main>

      <ProductInspectorModal
        initialPayload={inspectedPayload}
        onClose={() => setInspectedPayload(null)}
        onAddToCart={(item) => {
          addToCart(item, true);
          setInspectedPayload(null);
        }}
      />

      <OrderBagDrawer
        isOpen={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cartItems}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onClearBag={clearCart}
        onQuickAdd={(pick) => addToCart(pick, false)}
      />

      {bagToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#0D0F16]/95 border border-[#E6B84D]/50 text-xs font-medium text-white shadow-2xl flex items-center gap-3 backdrop-blur-xl"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>{bagToast}</span>
          <button
            type="button"
            onClick={() => {
              setBagToast(null);
              setBagOpen(true);
            }}
            className="text-[#E6B84D] font-bold uppercase text-[11px] hover:underline"
          >
            View Bag
          </button>
        </div>
      )}
    </div>
  );
}
