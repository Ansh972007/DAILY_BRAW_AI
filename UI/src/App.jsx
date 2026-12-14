import { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import FloatingPillNavbar from './components/FloatingPillNavbar';
import CovaHeroSection from './components/CovaHeroSection';
import FavoritesAndBannerSection from './components/FavoritesAndBannerSection';
import BeansShowcaseSection from './components/BeansShowcaseSection';
import CraftAndOriginsSection from './components/CraftAndOriginsSection';
import StickyMenuSection from './components/StickyMenuSection';
import ExperienceAndSpotlightSection from './components/ExperienceAndSpotlightSection';
import ReviewsLocationsFooterSection from './components/ReviewsLocationsFooterSection';
import ProductInspectorModal from './components/ProductInspectorModal';
import OrderBagDrawer, { formatINR } from './components/OrderBagDrawer';
import BrandIntroCurtain from './components/BrandIntroCurtain';
import SectionChapterRail from './components/SectionChapterRail';
import CustomerLoginPage from './components/CustomerLoginPage';
import CustomerProfilePage from './components/CustomerProfilePage';
import CustomerOrdersPage from './components/CustomerOrdersPage';
import NotificationBanner from './components/NotificationBanner';
import BrewBuddyPage from './components/BrewBuddyPage';
import CatalogSearchModal from './components/CatalogSearchModal';

function readCsrfCookie() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

const CART_STORAGE_KEY = 'db_cart_items_v1';

function loadPersistedCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [page, setPage] = useState('landing'); // 'landing' | 'login' | 'signup' | 'profile' | 'orders' | 'chat'
  const [currentUser, setCurrentUser] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [inspectedPayload, setInspectedPayload] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [chatInitialPrompt, setChatInitialPrompt] = useState('');
  const [cartItems, setCartItems] = useState(loadPersistedCart);
  const [bagToast, setBagToast] = useState(null);
  const [authNotice, setAuthNotice] = useState(null);
  const [orderRefreshKey, setOrderRefreshKey] = useState(0);
  const [notifRefreshKey, setNotifRefreshKey] = useState(0);
  const [latestSavedOrder, setLatestSavedOrder] = useState(null);
  const progressRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    if (page !== 'landing' || !authNotice) return;
    const id = setTimeout(() => setAuthNotice(null), 4600);
    return () => clearTimeout(id);
  }, [page, authNotice]);

  useEffect(() => {
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (data && data.authenticated) {
          setCurrentUser(data.customer);
          setCsrfToken(data.csrf_token || readCsrfCookie());
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (page !== 'landing') return;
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
  }, [page]);

  const openInspector = (payload = { mode: 'collection', collectionIdx: 0 }) => {
    if (typeof payload === 'number') {
      setInspectedPayload({ mode: 'collection', collectionIdx: payload });
    } else {
      setInspectedPayload(payload);
    }
  };

  const openChatPage = (promptText = '') => {
    setChatInitialPrompt(typeof promptText === 'string' ? promptText : '');
    setPage('chat');
    window.scrollTo({ top: 0, behavior: 'auto' });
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

  const handleAuthSuccess = (user, nextCsrf = '', meta = {}) => {
    setCurrentUser(user);
    setCsrfToken(nextCsrf || readCsrfCookie());
    setAuthNotice({
      id: `auth-ok-${Date.now()}`,
      type: 'success',
      title: meta.isNewCustomer ? 'Account Created & Logged In' : 'Verified & Logged In',
      message: `Signed in as ${user.full_name ? `${user.full_name} (${user.email})` : user.email}. Offer BREW15 unlocked!`,
    });
    setPage('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = async () => {
    const token = csrfToken || readCsrfCookie();
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: token ? { 'X-CSRF-Token': token } : {},
      });
    } catch {
      // clear client view state cleanly
    }
    setCurrentUser(null);
    setCsrfToken('');
    setAuthNotice({
      id: `logout-${Date.now()}`,
      type: 'info',
      title: 'Signed Out',
      message: 'You have been securely logged out of Daily Brew.',
    });
    setPage('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const cartSubtotal = cartItems.reduce((acc, item) => acc + item.priceValue * item.qty, 0);

  const handleOrderSaved = (order) => {
    setLatestSavedOrder(order || null);
    setOrderRefreshKey((k) => k + 1);
    setNotifRefreshKey((k) => k + 1);
  };

  const sharedBagAndToast = (
    <>
      <OrderBagDrawer
        isOpen={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cartItems}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onClearBag={clearCart}
        onQuickAdd={(pick) => addToCart(pick, false)}
        currentUser={currentUser}
        csrfToken={csrfToken || readCsrfCookie()}
        onOrderSaved={handleOrderSaved}
        onViewOrders={() => {
          setPage(currentUser ? 'orders' : 'login');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenProfile={() => {
          setPage(currentUser ? 'profile' : 'login');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenLogin={() => {
          setPage('login');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      <AnimatePresence>
        {cartCount > 0 && !bagOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
          >
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="w-full px-5 py-3 rounded-full bg-[#0A0B0F]/95 hover:bg-[#13151E] border border-[#E6B84D]/55 backdrop-blur-2xl shadow-[0_16px_45px_rgba(0,0,0,0.85)] flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.45, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                  className="w-8 h-8 rounded-full bg-[#DF020B] text-white font-mono text-xs font-bold flex items-center justify-center shadow-[0_0_16px_rgba(223,2,11,0.5)]"
                >
                  {cartCount}
                </motion.span>
                <div className="text-left">
                  <div className="text-xs font-bold uppercase tracking-wider text-white">
                    {cartCount} {cartCount === 1 ? 'Item' : 'Items'} Added ·{' '}
                    <span className="text-[#E6B84D]">{formatINR(cartSubtotal)}</span>
                  </div>
                  <div className="text-[11px] font-mono text-emerald-300">
                    {cartSubtotal >= 499
                      ? 'Free Cold-Chain Delivery Unlocked!'
                      : `Add ${formatINR(499 - cartSubtotal)} more for Free Delivery`}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E6B84D] text-[#050507] text-[11px] font-bold uppercase tracking-wider">
                <span>View Bag</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {bagToast && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-40 px-4 py-2.5 rounded-full bg-[#0D0F16]/95 border border-[#E6B84D]/50 text-xs font-medium text-white shadow-2xl flex items-center gap-3 backdrop-blur-xl"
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
            <ShoppingBag className="w-3.5 h-3.5 inline mr-1" />
            View Bag
          </button>
        </div>
      )}
    </>
  );

  if (page === 'chat') {
    return (
      <>
        <BrewBuddyPage
          currentUser={currentUser}
          csrfToken={csrfToken || readCsrfCookie()}
          notifRefreshKey={notifRefreshKey}
          initialPrompt={chatInitialPrompt}
          cartItems={cartItems}
          cartCount={cartCount}
          cartSubtotal={cartSubtotal}
          onAddToCart={addToCart}
          onUpdateQty={updateCartQty}
          onOrderSaved={handleOrderSaved}
          onOpenLogin={() => {
            setPage('login');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onPromptConsumed={() => setChatInitialPrompt('')}
          onOpenProfile={() => {
            setPage(currentUser ? 'profile' : 'login');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenOrders={() => {
            setPage(currentUser ? 'orders' : 'login');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenBag={() => setBagOpen(true)}
          onBack={() => {
            setPage('landing');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onLogout={handleLogout}
        />
        {sharedBagAndToast}
      </>
    );
  }

  if (page === 'login' || page === 'signup') {
    return (
      <CustomerLoginPage
        initialMode={page === 'signup' ? 'signup' : 'login'}
        onBack={() => {
          setPage('landing');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (page === 'profile' && currentUser) {
    return (
      <>
        <CustomerProfilePage
          user={currentUser}
          csrfToken={csrfToken || readCsrfCookie()}
          notifRefreshKey={notifRefreshKey}
          cartCount={cartCount}
          cartSubtotal={cartSubtotal}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onOpenOrders={() => {
            setPage('orders');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenChat={() => openChatPage('')}
          onOpenBag={() => setBagOpen(true)}
          onBack={() => {
            setPage('landing');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onLogout={handleLogout}
        />
        {sharedBagAndToast}
      </>
    );
  }

  if (page === 'orders' && currentUser) {
    return (
      <>
        <CustomerOrdersPage
          user={currentUser}
          csrfToken={csrfToken || readCsrfCookie()}
          cartItems={cartItems}
          refreshOrdersKey={orderRefreshKey}
          notifRefreshKey={notifRefreshKey}
          latestSavedOrder={latestSavedOrder}
          onNotificationAdded={() => setNotifRefreshKey((k) => k + 1)}
          onAddToCart={addToCart}
          onUpdateQty={updateCartQty}
          onOpenBag={() => setBagOpen(true)}
          onOpenProfile={() => {
            setPage('profile');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenChat={(q) => openChatPage(q)}
          onBack={() => {
            setPage('landing');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onLogout={handleLogout}
        />
        {sharedBagAndToast}
      </>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-[#050507] text-[#F4F4F5] overflow-x-hidden">
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#DF020B] origin-left z-50 pointer-events-none"
        style={{ transform: 'scaleX(0)' }}
      />

      <BrandIntroCurtain />
      <NotificationBanner notification={authNotice} onDismiss={() => setAuthNotice(null)} />
      <FloatingPillNavbar
        onOpenInspector={(payload) => openInspector(payload || { mode: 'collection', collectionIdx: 0 })}
        onOpenSearch={() => setSearchOpen(true)}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenBag={() => setBagOpen(true)}
        onOpenLogin={(mode = 'login') => setPage(currentUser ? 'profile' : mode === 'signup' ? 'signup' : 'login')}
        onOpenProfile={() => setPage(currentUser ? 'profile' : 'login')}
        onOpenOrders={() => setPage(currentUser ? 'orders' : 'login')}
        onOpenChat={() => openChatPage('')}
        currentUser={currentUser}
        csrfToken={csrfToken || readCsrfCookie()}
        notifRefreshKey={notifRefreshKey}
        onLogout={handleLogout}
      />
      <SectionChapterRail onOpenInspector={() => openInspector({ mode: 'collection', collectionIdx: 0 })} />

      <main>
        <CovaHeroSection
          onOpenInspector={openInspector}
          currentUser={currentUser}
          onOpenProfile={() => setPage('profile')}
          onOpenOrders={() => setPage('orders')}
          onOpenChat={() => openChatPage('')}
          onLogout={handleLogout}
        />
        <FavoritesAndBannerSection
          onInspect={openInspector}
          onAddToCart={addToCart}
          cartItems={cartItems}
          onUpdateQty={updateCartQty}
        />
        <BeansShowcaseSection
          onInspect={openInspector}
          onAddToCart={addToCart}
          cartItems={cartItems}
          onUpdateQty={updateCartQty}
        />
        <CraftAndOriginsSection
          onInspect={openInspector}
          onAddToCart={addToCart}
          cartItems={cartItems}
          onUpdateQty={updateCartQty}
        />
        <StickyMenuSection
          onInspect={openInspector}
          onAddToCart={addToCart}
          cartItems={cartItems}
          onUpdateQty={updateCartQty}
        />
        <ExperienceAndSpotlightSection
          onInspect={openInspector}
          onAddToCart={addToCart}
          cartItems={cartItems}
          onUpdateQty={updateCartQty}
        />
        <ReviewsLocationsFooterSection
          onInspect={openInspector}
          currentUser={currentUser}
          csrfToken={csrfToken || readCsrfCookie()}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onOpenLogin={(mode = 'login') => {
            setPage(mode === 'signup' ? 'signup' : 'login');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenOrders={() => {
            setPage(currentUser ? 'orders' : 'login');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenChat={(q = '') => openChatPage(q)}
          onNotify={(type, title, message) =>
            setAuthNotice({
              id: `club-${Date.now()}`,
              type,
              title,
              message,
            })
          }
          onNotificationAdded={() => setNotifRefreshKey((k) => k + 1)}
        />
      </main>

      <CatalogSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        cartItems={cartItems}
        onAddToCart={addToCart}
        onUpdateQty={updateCartQty}
        onInspectItem={openInspector}
        onAskBuddy={(q) => openChatPage(q)}
      />

      <ProductInspectorModal
        initialPayload={inspectedPayload}
        onClose={() => setInspectedPayload(null)}
        onAddToCart={(item) => {
          addToCart(item, true);
          setInspectedPayload(null);
        }}
      />

      {sharedBagAndToast}
    </div>
  );
}
