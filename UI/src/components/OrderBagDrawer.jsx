import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Truck,
  Store,
  MapPin,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import { CovaPillButton, SectionEyebrow } from './MotionPrimitives';

export function formatINR(amount) {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

const FREE_SHIPPING_THRESHOLD = 499;

const QUICK_PICKS = [
  {
    id: 'classic-cold-brew-6pk',
    title: 'DAILY BREW CLASSIC COLD BREW',
    subtitle: '200 ml × 6 Pack · Zero Sugar',
    priceValue: 540,
    image: '/assets/collection/cup-iced-noir.png',
    badge: 'Bestseller · MRP ₹600',
  },
  {
    id: 'hazelnut-cold-brew-6pk',
    title: 'DAILY BREW HAZELNUT COLD BREW',
    subtitle: '200 ml × 6 Pack · Nut-Free Aroma',
    priceValue: 570,
    image: '/assets/beans/can-boss.png',
    badge: 'Hazelnut Drop',
  },
  {
    id: 'roasted-beans-250g',
    title: 'DAILY BREW ROASTED BEANS',
    subtitle: '250g · 100% Arabica',
    priceValue: 399,
    image: '/assets/beans/packet-yellow.png',
    badge: 'Fresh Batch',
  },
  {
    id: 'instant-coffee-pack',
    title: 'DAILY BREW INSTANT COFFEE',
    subtitle: '60 mg Caffeine / Cup · Hot or Iced',
    priceValue: 249,
    image: '/assets/cups/cutout-1.png',
    badge: 'Daily Essential',
  },
];

export default function OrderBagDrawer({
  isOpen,
  onClose,
  items = [],
  onUpdateQty,
  onRemoveItem,
  onClearBag,
  onQuickAdd,
  currentUser = null,
  csrfToken = '',
  onOrderSaved,
  onViewOrders,
}) {
  const [fulfillment, setFulfillment] = useState('delivery');
  const [pincode, setPincode] = useState('560001');
  const [orderPlaced, setOrderPlaced] = useState(null);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const subtotal = items.reduce((acc, item) => acc + item.priceValue * item.qty, 0);
  const totalCount = items.reduce((acc, item) => acc + item.qty, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const deliveryFee =
    items.length === 0 || fulfillment === 'pickup' || remainingForFree === 0 ? 0 : 49;
  const grandTotal = subtotal + deliveryFee;

  const handleCheckout = async () => {
    if (items.length === 0 || placing) return;
    setPlacing(true);
    const itemsSummary = items.map((i) => `${i.title} x${i.qty}`).join(', ');
    let orderCode = `DB${String(Math.floor(11300 + Math.random() * 8600))}`;
    let persisted = false;

    if (currentUser) {
      try {
        const res = await fetch('/api/v1/auth/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({
            items: itemsSummary,
            total: Math.round(grandTotal),
            pincode: fulfillment === 'pickup' ? 'PICKUP' : pincode.replace(/\D/g, '').slice(0, 6) || '560001',
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.order?.order_id) {
          orderCode = data.order.order_id;
          persisted = true;
          onOrderSaved && onOrderSaved(data.order);
        }
      } catch {
        // fallback cleanly to receipt preview
      }
    }

    setOrderPlaced({
      code: orderCode,
      total: grandTotal,
      count: totalCount,
      mode: fulfillment,
      persisted,
    });
    setPlacing(false);
    onClearBag && onClearBag();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Daily Brew Full-Window Order Bag"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#050507] text-[#F4F4F5] overflow-y-auto flex flex-col px-4 sm:px-8 py-5 sm:py-7"
        >
          <FluidShaderBackground className="fixed inset-0 z-0" variant="hero" showBeans={false} intensity={0.9} />
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-50" />

          {/* Top Full-Window Bar */}
          <header className="relative z-20 max-w-[1320px] mx-auto w-full rounded-full bg-[#0A0B0F]/88 backdrop-blur-2xl border border-white/10 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
              <span>Back to Store</span>
            </button>

            <div className="font-condensed uppercase text-xl sm:text-2xl tracking-tight text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#DF020B]" />
              <span>DAILY BREW</span>
              <span className="text-[#E6B84D]">ORDER BAG</span>
              <span className="ml-1 px-2.5 py-0.5 rounded-full bg-[#DF020B] text-white font-mono text-xs">
                {totalCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {currentUser && onViewOrders && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-[#E6B84D] transition-colors"
                >
                  Order History
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close full-window order bag"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#D9D9D9] hover:text-white hover:border-[#DF020B] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Full-Window Container */}
          <main className="relative z-20 max-w-[1320px] mx-auto w-full flex-1 mt-8 pb-10">
            {orderPlaced ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="max-w-xl mx-auto my-8 rounded-3xl bg-[#0C0D12]/88 backdrop-blur-2xl border border-emerald-400/35 p-8 sm:p-10 text-center space-y-6 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
              >
                <span className="mx-auto w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </span>
                <div>
                  <span className="text-xs font-mono uppercase tracking-[0.22em] text-emerald-400">
                    ROAST QUEUED · {orderPlaced.code}
                  </span>
                  <h2 className="mt-2 font-condensed uppercase text-5xl text-white">
                    ORDER CONFIRMED
                  </h2>
                  <p className="mt-2 text-sm text-[#D9D9D9]/75 leading-relaxed">
                    Your {orderPlaced.count} Daily Brew {orderPlaced.count === 1 ? 'selection is' : 'selections are'} locked in (
                    {orderPlaced.mode === 'pickup' ? 'Ready for Express Roastery Pickup' : 'Dispatches in 1–2 Business Days'}).
                    {orderPlaced.persisted && ' Saved directly into your PostgreSQL Order History!'}
                  </p>
                </div>

                <div className="rounded-2xl bg-black/55 border border-white/10 px-5 py-4 flex items-center justify-between text-sm">
                  <span className="text-[#D9D9D9]/65">Total Settled (INR)</span>
                  <span className="font-condensed text-4xl text-[#E6B84D]">
                    {formatINR(orderPlaced.total)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {orderPlaced.persisted && onViewOrders && (
                    <CovaPillButton
                      label="VIEW ORDER HISTORY"
                      variant="crimson"
                      onClick={() => {
                        setOrderPlaced(null);
                        onClose();
                        onViewOrders();
                      }}
                      className="w-full justify-between"
                    />
                  )}
                  <CovaPillButton
                    label="CONTINUE SHOPPING"
                    variant="gold"
                    onClick={() => {
                      setOrderPlaced(null);
                      onClose();
                    }}
                    className={`w-full justify-between ${!(orderPlaced.persisted && onViewOrders) ? 'sm:col-span-2' : ''}`}
                  />
                </div>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Bag Items + Quick Add Top-Ups */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="rounded-3xl bg-[#0C0D12]/80 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                      <div>
                        <SectionEyebrow label="BATCH 088 · ACTIVE SELECTION" dotColor="#DF020B" />
                        <h1 className="mt-2 font-condensed uppercase text-4xl text-white">
                          YOUR COFFEE BAG ({totalCount})
                        </h1>
                      </div>
                      {items.length > 0 && onClearBag && (
                        <button
                          type="button"
                          onClick={onClearBag}
                          className="text-xs font-semibold text-[#D9D9D9]/65 hover:text-[#ff8f94] underline"
                        >
                          Clear all items
                        </button>
                      )}
                    </div>

                    {items.length === 0 ? (
                      <div className="py-10 text-center space-y-3">
                        <ShoppingBag className="w-10 h-10 text-[#E6B84D] mx-auto opacity-85" />
                        <h2 className="font-condensed uppercase text-3xl text-white">
                          YOUR BAG IS EMPTY
                        </h2>
                        <p className="text-xs text-[#D9D9D9]/65 max-w-sm mx-auto">
                          Explore our 12 cup editions or grab a bestseller below to unlock free cold-chain shipping above ₹499.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <AnimatePresence initial={false}>
                          {items.map((item) => (
                            <motion.div
                              key={item.variantKey}
                              layout
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 40 }}
                              transition={{ duration: 0.22 }}
                              className="rounded-2xl bg-[#11131B] border border-white/[0.09] p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-4 min-w-0 flex-1">
                                <div className="w-16 h-16 rounded-2xl bg-black/65 border border-white/10 flex items-center justify-center shrink-0 p-2">
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    className="h-full w-auto object-contain"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-condensed uppercase text-2xl text-white leading-tight truncate">
                                    {item.title}
                                  </h4>
                                  <p className="text-xs text-[#D9D9D9]/60 truncate">{item.subtitle}</p>
                                  <p className="text-[11px] font-mono text-[#E6B84D] mt-0.5">
                                    {formatINR(item.priceValue)} per unit
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 ml-auto">
                                <div className="inline-flex items-center rounded-full bg-black/60 border border-white/15 p-1">
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.82 }}
                                    aria-label={`Decrease quantity of ${item.title}`}
                                    onClick={() => onUpdateQty(item.variantKey, item.qty - 1)}
                                    className="w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </motion.button>
                                  <div className="min-w-[28px] text-center overflow-hidden">
                                    <AnimatePresence mode="popLayout" initial={false}>
                                      <motion.span
                                        key={item.qty}
                                        initial={{ x: 10, opacity: 0, filter: 'blur(3px)' }}
                                        animate={{ x: 0, opacity: 1, filter: 'blur(0px)' }}
                                        exit={{ x: -10, opacity: 0, filter: 'blur(3px)' }}
                                        transition={{ duration: 0.18 }}
                                        className="inline-block px-1.5 text-sm font-mono font-bold text-[#E6B84D] tabular-nums"
                                      >
                                        {item.qty}
                                      </motion.span>
                                    </AnimatePresence>
                                  </div>
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.82 }}
                                    aria-label={`Increase quantity of ${item.title}`}
                                    onClick={() => onUpdateQty(item.variantKey, item.qty + 1)}
                                    className="w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </motion.button>
                                </div>

                                <div className="text-right min-w-[78px]">
                                  <div className="font-condensed text-3xl text-white leading-none">
                                    {formatINR(item.priceValue * item.qty)}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  aria-label={`Remove ${item.title}`}
                                  onClick={() => onRemoveItem(item.variantKey)}
                                  className="text-white/40 hover:text-[#DF020B] transition-colors p-1.5"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Quick Add Top-Ups */}
                  <div className="rounded-3xl bg-[#0C0D12]/72 backdrop-blur-xl border border-white/[0.1] p-6 space-y-4">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-[#E6B84D]">
                      <Sparkles className="w-3.5 h-3.5" /> QUICK ADD FLAGSHIP DROPS
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {QUICK_PICKS.map((pick) => (
                        <div
                          key={pick.id}
                          className="rounded-2xl bg-black/50 border border-white/10 hover:border-[#E6B84D]/45 p-3.5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={pick.image}
                              alt={pick.title}
                              className="w-11 h-12 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{pick.title}</div>
                              <div className="text-[11px] text-[#D9D9D9]/55 truncate">{pick.badge}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAdd && onQuickAdd(pick)}
                            className="shrink-0 px-3 py-1.5 rounded-full bg-[#DF020B] hover:bg-[#ff1620] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" /> {formatINR(pick.priceValue)}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Sticky Full-Window Checkout Summary */}
                <aside className="lg:col-span-5 lg:sticky lg:top-6 rounded-3xl bg-[#0C0D12]/85 backdrop-blur-2xl border border-white/[0.14] p-6 sm:p-8 space-y-6 shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
                  <div>
                    <SectionEyebrow label="DISPATCH & SETTLEMENT" dotColor="#E6B84D" />
                    <h2 className="mt-2 font-condensed uppercase text-3xl text-white">
                      CHECKOUT SUMMARY
                    </h2>
                  </div>

                  {/* Free Shipping Progress Meter */}
                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#D9D9D9]/85">
                        {remainingForFree === 0 && subtotal > 0 ? (
                          <span className="text-emerald-400 font-semibold">
                            Free Cold-Chain Delivery Unlocked!
                          </span>
                        ) : (
                          <>
                            Add <strong className="text-[#E6B84D]">{formatINR(remainingForFree)}</strong> more for free dispatch
                          </>
                        )}
                      </span>
                      <span className="font-mono text-white/60">{shippingProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${shippingProgress}%` }}
                        transition={{ duration: 0.45 }}
                        className="h-full rounded-full bg-gradient-to-r from-[#DF020B] via-[#E6B84D] to-emerald-400"
                      />
                    </div>
                  </div>

                  {/* Fulfillment Toggle */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFulfillment('delivery')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        fulfillment === 'delivery'
                          ? 'bg-white text-[#050507] border-white'
                          : 'bg-white/[0.03] text-[#D9D9D9]/75 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" /> Express Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment('pickup')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        fulfillment === 'pickup'
                          ? 'bg-white text-[#050507] border-white'
                          : 'bg-white/[0.03] text-[#D9D9D9]/75 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" /> Café Pickup
                    </button>
                  </div>

                  {fulfillment === 'delivery' && (
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-black/50 border border-white/12 px-4 py-3">
                      <label htmlFor="bag-pincode" className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#D9D9D9]/70">
                        <MapPin className="w-3.5 h-3.5 text-[#E6B84D]" />
                        <span>Delivery Pincode</span>
                      </label>
                      <input
                        id="bag-pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="560001"
                        className="w-24 text-right font-mono text-sm font-bold text-[#E6B84D] bg-transparent focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Pricing Breakdown */}
                  <div className="space-y-2 text-sm border-t border-white/10 pt-4">
                    <div className="flex justify-between text-[#D9D9D9]/70">
                      <span>Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})</span>
                      <span>{formatINR(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-[#D9D9D9]/70">
                      <span>{fulfillment === 'pickup' ? 'Café Pickup Fee' : 'Cold-Chain Dispatch'}</span>
                      <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
                    </div>
                    <div className="pt-3 border-t border-white/10 flex items-baseline justify-between">
                      <span className="font-condensed uppercase text-2xl text-white">TOTAL (INR)</span>
                      <span className="font-condensed text-4xl text-[#E6B84D]">
                        {formatINR(grandTotal)}
                      </span>
                    </div>
                  </div>

                  <CovaPillButton
                    label={
                      items.length === 0
                        ? 'ADD ITEMS TO ORDER'
                        : placing
                        ? 'SAVING ORDER...'
                        : `PLACE ORDER — ${formatINR(grandTotal)}`
                    }
                    variant="crimson"
                    loading={placing}
                    disabled={placing || items.length === 0}
                    onClick={handleCheckout}
                    className="w-full justify-between"
                  />

                  <p className="text-[11px] text-[#D9D9D9]/55 text-center leading-relaxed">
                    {currentUser
                      ? `Orders automatically save to PostgreSQL under ${currentUser.email}.`
                      : 'Sign in with Email OTP to persist orders into your Order History.'}
                  </p>
                </aside>
              </div>
            )}
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
