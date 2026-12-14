import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Check,
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Truck,
  Store,
  MapPin,
  MessageSquare,
  LogIn,
  Smartphone,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import { CovaPillButton, SectionEyebrow } from './MotionPrimitives';

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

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

const PAYMENT_MODES = [
  { id: 'upi', label: 'UPI', sub: 'GPay / PhonePe', icon: Smartphone },
  { id: 'card', label: 'Card', sub: 'Credit / Debit', icon: CreditCard },
  { id: 'netbanking', label: 'NetBanking', sub: 'HDFC / ICICI / SBI', icon: Landmark },
  { id: 'cod', label: 'Cash / QR', sub: 'Pay on Delivery', icon: Banknote },
];

const NETBANKING_BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Bank'];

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
  onOpenProfile,
  onOpenLogin,
}) {
  const savedAddresses = Array.isArray(currentUser?.addresses) ? currentUser.addresses : [];
  const defaultAddrObj = savedAddresses.find((a) => a.is_default) || savedAddresses[0] || null;

  const [fulfillment, setFulfillment] = useState('delivery');
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddrObj?.id || null);
  const [deliveryAddress, setDeliveryAddress] = useState(
    defaultAddrObj?.address || currentUser?.address || ''
  );
  const [pincode, setPincode] = useState(defaultAddrObj?.pincode || currentUser?.pincode || '560001');
  const [paymentMode, setPaymentMode] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [checkoutNote, setCheckoutNote] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoError, setPromoError] = useState('');

  const [orderPlaced, setOrderPlaced] = useState(null);
  const [postOrderNote, setPostOrderNote] = useState('');
  const [savingPostNote, setSavingPostNote] = useState(false);
  const [postNoteSavedMsg, setPostNoteSavedMsg] = useState('');
  const [postNoteError, setPostNoteError] = useState('');
  const [orderError, setOrderError] = useState('');
  const [placing, setPlacing] = useState(false);

  const handleCloseBag = () => {
    setOrderError('');
    setOrderPlaced(null);
    setPostNoteSavedMsg('');
    setPostNoteError('');
    onClose && onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const list = Array.isArray(currentUser?.addresses) ? currentUser.addresses : [];
    const def = list.find((a) => a.is_default) || list[0] || null;
    if (def) {
      setSelectedAddressId(def.id);
      setDeliveryAddress(def.address);
      setPincode(def.pincode);
    } else {
      setSelectedAddressId(null);
      setDeliveryAddress(currentUser?.address || '');
      if (currentUser?.pincode) setPincode(currentUser.pincode);
    }
    if (items.length > 0 && orderPlaced) {
      setOrderPlaced(null);
    }
  }, [isOpen, currentUser, items.length]);

  useEffect(() => {
    if (items.length > 0) {
      setOrderError('');
    }
  }, [items]);

  useEffect(() => {
    if (!isOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.__lenis?.stop?.();

    const onKey = (e) => {
      if (e.key === 'Escape') handleCloseBag();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.__lenis?.start?.();
    };
  }, [isOpen]);

  const subtotal = items.reduce((acc, item) => acc + item.priceValue * item.qty, 0);
  const promoDiscount =
    appliedPromo === 'BREW15'
      ? Math.min(300, Math.round(subtotal * 0.15))
      : appliedPromo === 'DAILY10'
      ? Math.min(150, Math.round(subtotal * 0.1))
      : 0;
  const discountedSubtotal = Math.max(0, subtotal - promoDiscount);
  const totalCount = items.reduce((acc, item) => acc + item.qty, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal);
  const shippingProgress = Math.min(
    100,
    Math.round((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );
  const deliveryFee =
    items.length === 0 || fulfillment === 'pickup' || remainingForFree === 0 ? 0 : 49;
  const grandTotal = Math.max(0, discountedSubtotal + deliveryFee);

  const handleApplyPromo = (rawCode) => {
    const code = (rawCode ?? promoInput).trim().toUpperCase();
    setPromoError('');
    if (!code) {
      setPromoError('Enter BREW15 or DAILY10 to apply a discount.');
      return;
    }
    if (code === 'BREW15' || code === 'DAILY10') {
      setAppliedPromo(code);
      setPromoInput(code);
      return;
    }
    setPromoError(`"${code}" is not valid. Try BREW15 (15% off) or DAILY10 (10% off).`);
  };

  const resolvePaymentSummary = () => {
    if (paymentMode === 'upi') {
      const cleanUpi = upiId.trim();
      if (!cleanUpi || !cleanUpi.includes('@')) {
        return { error: 'Enter a valid UPI ID (e.g. yourname@okicici) or choose Cash / Card.' };
      }
      return { value: `UPI · ${cleanUpi}` };
    }
    if (paymentMode === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        return { error: 'Enter a valid card number (at least 12 digits) to continue.' };
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        return { error: 'Enter card expiry as MM/YY (e.g. 08/29).' };
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        return { error: 'Enter a valid 3 or 4 digit CVV.' };
      }
      return { value: `Card · •••• ${digits.slice(-4)}` };
    }
    if (paymentMode === 'netbanking') {
      return { value: `NetBanking · ${selectedBank}` };
    }
    return { value: fulfillment === 'pickup' ? 'Pay at Café Counter' : 'Cash on Delivery' };
  };

  const handleCheckout = async () => {
    if (items.length === 0 || placing) return;
    setOrderError('');

    const paymentCheck = resolvePaymentSummary();
    if (paymentCheck.error) {
      setOrderError(paymentCheck.error);
      return;
    }

    setPlacing(true);
    const fullSummary = items.map((i) => `${i.title} x${i.qty}`).join(', ');
    const itemsSummary = fullSummary.length > 1950 ? `${fullSummary.slice(0, 1940)}...` : fullSummary;
    const activeCsrf = csrfToken || readCsrfCookieClient();
    const chosenPin =
      fulfillment === 'pickup'
        ? 'PICKUP'
        : pincode.replace(/\D/g, '').slice(0, 6) || currentUser?.pincode || '560001';
    const chosenAddr =
      fulfillment === 'pickup'
        ? 'Daily Brew Roastery Café Counter'
        : deliveryAddress.trim() || currentUser?.address || '';
    const promoTag = appliedPromo ? `Promo ${appliedPromo} (-${formatINR(promoDiscount)})` : '';
    const cleanNote = [checkoutNote.trim(), promoTag].filter(Boolean).join(' · ').slice(0, 300);

    if (currentUser) {
      try {
        const res = await fetch('/api/v1/auth/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({
            items: itemsSummary,
            total: Math.round(grandTotal),
            pincode: chosenPin,
            delivery_address: chosenAddr,
            payment_method: paymentCheck.value,
            customer_note: cleanNote,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.order?.order_id) {
          const msg =
            data?.detail ||
            (res.status === 401 || res.status === 403
              ? 'Your session expired. Please refresh or sign in again to place your order.'
              : 'Could not save order to PostgreSQL. Your bag items are safe — please try again.');
          setOrderError(msg);
          setPlacing(false);
          return;
        }
        onOrderSaved && onOrderSaved(data.order);
        setPostOrderNote(data.order.customer_note || cleanNote);
        setPostNoteSavedMsg('');
        setPostNoteError('');
        setCheckoutNote('');
        setAppliedPromo('');
        setPromoInput('');
        setCardNumber('');
        setCardCvv('');
        setOrderPlaced({
          code: data.order.order_id,
          total: data.order.total ?? grandTotal,
          count: totalCount,
          mode: fulfillment,
          paymentMethod: data.order.payment_method || paymentCheck.value,
          pincode: data.order.pincode || chosenPin,
          address: data.order.delivery_address || chosenAddr,
          persisted: true,
        });
        setPlacing(false);
        onClearBag && onClearBag();
        return;
      } catch {
        setOrderError(
          'Unable to reach the Daily Brew backend server on port 8000. Your bag items are safe — please retry.'
        );
        setPlacing(false);
        return;
      }
    }

    const previewCode = `DB${String(Math.floor(11300 + Math.random() * 8600))}`;
    setPostOrderNote(cleanNote);
    setOrderPlaced({
      code: previewCode,
      total: grandTotal,
      count: totalCount,
      mode: fulfillment,
      paymentMethod: paymentCheck.value,
      pincode: chosenPin,
      address: chosenAddr,
      persisted: false,
    });
    setPlacing(false);
    onClearBag && onClearBag();
  };

  const handleSavePostOrderNote = async (e) => {
    e.preventDefault();
    if (!orderPlaced?.code || savingPostNote) return;
    setPostNoteError('');
    setPostNoteSavedMsg('');

    if (!orderPlaced.persisted) {
      setPostNoteSavedMsg('Note captured on your preview receipt.');
      return;
    }

    setSavingPostNote(true);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderPlaced.code)}/note`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ customer_note: postOrderNote.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.updated) {
        setPostNoteError(data?.detail || 'Could not update your order note right now.');
        return;
      }
      onOrderSaved && onOrderSaved(data.order);
      setPostNoteSavedMsg('Additional request saved to your order!');
    } catch {
      setPostNoteError('Backend offline — unable to save note.');
    } finally {
      setSavingPostNote(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Daily Brew Full-Window Order Bag"
          data-lenis-prevent
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#050507] text-[#F4F4F5] overflow-y-auto overflow-x-hidden overscroll-contain"
        >
          <FluidShaderBackground className="fixed inset-0 z-0 pointer-events-none" variant="hero" showBeans={false} intensity={0.9} />
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-50" />

          <div className="relative z-10 min-h-full flex flex-col px-4 sm:px-8 py-5 sm:py-7">
            {/* Top Full-Window Bar */}
            <header className="relative z-20 max-w-[1320px] mx-auto w-full rounded-full bg-[#090A0F]/90 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_50px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCloseBag}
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
                      handleCloseBag();
                      onViewOrders();
                    }}
                    className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-[#E6B84D] transition-colors"
                  >
                    Order History
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCloseBag}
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

                <div className="rounded-2xl bg-black/55 border border-white/10 px-5 py-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#D9D9D9]/65">Total Settled (INR)</span>
                    <span className="font-condensed text-4xl text-[#E6B84D]">
                      {formatINR(orderPlaced.total)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D9D9D9]/75">
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <Clock className="w-3.5 h-3.5" /> 10-Min Express Prep Window Active
                    </span>
                    <span className="font-mono text-[#E6B84D]">{orderPlaced.paymentMethod}</span>
                  </div>
                  {orderPlaced.address && (
                    <div className="text-[11px] text-white/70 text-left flex items-start gap-1.5 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#E6B84D] shrink-0 mt-0.5" />
                      <span>
                        {orderPlaced.address}
                        {orderPlaced.pincode && orderPlaced.pincode !== 'PICKUP'
                          ? ` · PIN ${orderPlaced.pincode}`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>

                {/* Mandatory Post-Order Additional Request Prompt (Editable within 2 Min) */}
                <form
                  onSubmit={handleSavePostOrderNote}
                  className="rounded-2xl bg-[#10131D]/90 border border-[#E6B84D]/35 p-4 text-left space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="post-order-note"
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#E6B84D]"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Anything Additional You Want?
                    </label>
                    <span className="text-[10px] font-mono text-white/55">2-min edit window</span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="post-order-note"
                      type="text"
                      maxLength={300}
                      value={postOrderNote}
                      onChange={(e) => {
                        setPostOrderNote(e.target.value);
                        setPostNoteSavedMsg('');
                        setPostNoteError('');
                      }}
                      placeholder="e.g. Less ice, extra coffee shot, call before arrival..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#090B10] border border-white/15 focus:border-[#E6B84D] text-xs text-white placeholder:text-white/35 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingPostNote}
                      className="px-4 py-2.5 rounded-xl bg-[#E6B84D] hover:bg-[#f0c766] disabled:opacity-50 text-[#050507] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingPostNote ? 'Saving...' : 'Save Note'}</span>
                    </button>
                  </div>
                  {postNoteSavedMsg && (
                    <p className="text-[11px] text-emerald-400">{postNoteSavedMsg}</p>
                  )}
                  {postNoteError && (
                    <p className="text-[11px] text-[#ff8f94]">{postNoteError}</p>
                  )}
                </form>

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
                    <div className="rounded-2xl bg-[#0B0D14]/90 border border-white/12 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#E6B84D]">
                          <MapPin className="w-3.5 h-3.5" /> Delivery Destination
                        </span>
                        {currentUser && onOpenProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              handleCloseBag();
                              onOpenProfile();
                            }}
                            className="text-[10px] font-semibold text-[#E6B84D] hover:underline uppercase tracking-wider"
                          >
                            {savedAddresses.length > 0 ? 'Manage Addresses →' : 'Add Saved Address →'}
                          </button>
                        )}
                      </div>

                      {/* Multi-Address Picker for Logged-In Users */}
                      {currentUser && savedAddresses.length > 0 && (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                          {savedAddresses.map((addr) => {
                            const active = selectedAddressId === addr.id;
                            return (
                              <button
                                key={addr.id}
                                type="button"
                                onClick={() => {
                                  setSelectedAddressId(addr.id);
                                  setDeliveryAddress(addr.address);
                                  setPincode(addr.pincode);
                                }}
                                className={`w-full text-left rounded-xl p-2.5 border transition-colors flex items-start justify-between gap-2 ${
                                  active
                                    ? 'bg-[#E6B84D]/12 border-[#E6B84D]/60 text-white'
                                    : 'bg-black/35 border-white/10 text-[#D9D9D9]/75 hover:border-white/25'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase">
                                    <span className="text-[#E6B84D] font-bold">{addr.label}</span>
                                    {addr.is_default && (
                                      <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-300 text-[9px]">
                                        Default
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] truncate mt-0.5">{addr.address}</p>
                                </div>
                                <span className="font-mono text-[11px] font-bold text-[#E6B84D] shrink-0">
                                  {addr.pincode}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <input
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => {
                            setDeliveryAddress(e.target.value);
                            setSelectedAddressId(null);
                          }}
                          placeholder="Street / Flat / Landmark"
                          className="sm:col-span-2 px-3 py-2 rounded-xl bg-black/50 border border-white/12 focus:border-[#E6B84D] text-xs text-white placeholder:text-white/30 focus:outline-none"
                        />
                        <input
                          id="bag-pincode"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="560001"
                          className="px-3 py-2 text-center font-mono text-xs font-bold text-[#E6B84D] bg-black/50 border border-white/12 focus:border-[#E6B84D] rounded-xl focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Payment Method Selector */}
                  <div className="rounded-2xl bg-[#0B0D14]/90 border border-white/12 p-4 space-y-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#E6B84D]">
                      <CreditCard className="w-3.5 h-3.5" /> Payment Method
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {PAYMENT_MODES.map((pm) => {
                        const Icon = pm.icon;
                        const active = paymentMode === pm.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => {
                              setPaymentMode(pm.id);
                              setOrderError('');
                            }}
                            className={`rounded-xl p-2.5 border text-left transition-all flex items-center gap-2 ${
                              active
                                ? 'bg-[#E6B84D]/15 border-[#E6B84D]/70 text-white'
                                : 'bg-black/40 border-white/10 text-[#D9D9D9]/75 hover:border-white/25'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E6B84D]' : 'text-white/50'}`} />
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold leading-tight">{pm.label}</div>
                              <div className="text-[9px] text-white/50 truncate">{pm.sub}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {paymentMode === 'upi' && (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="Enter UPI ID (e.g. asha@okicici)"
                          className="w-full px-3 py-2 rounded-xl bg-black/55 border border-white/12 focus:border-[#E6B84D] text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {['@okicici', '@oksbi', '@ybl', '@paytm'].map((suffix) => (
                            <button
                              key={suffix}
                              type="button"
                              onClick={() => {
                                const handle = (upiId.split('@')[0] || currentUser?.email?.split('@')[0] || 'dailybrew').replace(/[^a-zA-Z0-9._-]/g, '');
                                setUpiId(`${handle}${suffix}`);
                              }}
                              className="px-2 py-0.5 rounded-full bg-white/[0.05] hover:bg-[#E6B84D]/20 border border-white/10 text-[10px] font-mono text-[#E6B84D]"
                            >
                              {suffix}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMode === 'card' && (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={19}
                          value={cardNumber}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                            setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                          }}
                          placeholder="4242 4242 4242 4242"
                          className="w-full px-3 py-2 rounded-xl bg-black/55 border border-white/12 focus:border-[#E6B84D] text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => {
                              const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                              setCardExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                            }}
                            placeholder="MM/YY"
                            className="px-3 py-2 rounded-xl bg-black/55 border border-white/12 focus:border-[#E6B84D] text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                          />
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="CVV"
                            className="px-3 py-2 rounded-xl bg-black/55 border border-white/12 focus:border-[#E6B84D] text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {paymentMode === 'netbanking' && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {NETBANKING_BANKS.map((bank) => (
                          <button
                            key={bank}
                            type="button"
                            onClick={() => setSelectedBank(bank)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
                              selectedBank === bank
                                ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                                : 'bg-black/45 border-white/12 text-white/75 hover:border-white/30'
                            }`}
                          >
                            {bank}
                          </button>
                        ))}
                      </div>
                    )}

                    {paymentMode === 'cod' && (
                      <p className="text-[11px] text-[#D9D9D9]/65 pt-0.5">
                        Pay by cash or scan UPI QR when your cold brew order arrives.
                      </p>
                    )}
                  </div>

                  {/* Promo Code & Additional Note */}
                  <div className="rounded-2xl bg-[#0B0D14]/90 border border-white/12 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#E6B84D]">
                        <Sparkles className="w-3 h-3" /> Promo Code
                      </span>
                      {!appliedPromo && (
                        <button
                          type="button"
                          onClick={() => handleApplyPromo('BREW15')}
                          className="text-[10px] font-mono text-emerald-300 hover:underline"
                        >
                          Tap to apply BREW15 (15% off)
                        </button>
                      )}
                    </div>

                    {appliedPromo ? (
                      <div className="flex items-center justify-between rounded-xl bg-emerald-500/12 border border-emerald-400/40 px-3 py-2 text-xs">
                        <span className="text-emerald-200 font-mono">
                          <strong>{appliedPromo}</strong> applied (-{formatINR(promoDiscount)})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromo('');
                            setPromoInput('');
                          }}
                          className="text-[10px] uppercase font-bold text-white/75 hover:text-white"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value.toUpperCase());
                            setPromoError('');
                          }}
                          placeholder="BREW15 or DAILY10"
                          className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-[#E6B84D] text-xs font-mono uppercase text-white placeholder:text-white/30 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyPromo()}
                          className="px-3.5 py-2 rounded-xl bg-[#E6B84D]/20 hover:bg-[#E6B84D] text-[#E6B84D] hover:text-[#050507] border border-[#E6B84D]/45 text-xs font-bold transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    )}
                    {promoError && <p className="text-[11px] text-[#ff8f94]">{promoError}</p>}

                    <label htmlFor="checkout-note" className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#E6B84D] pt-1">
                      <MessageSquare className="w-3 h-3" /> Additional Request (Optional)
                    </label>
                    <input
                      id="checkout-note"
                      type="text"
                      maxLength={300}
                      value={checkoutNote}
                      onChange={(e) => setCheckoutNote(e.target.value)}
                      placeholder="e.g. Less ice, leave with security, extra sleeves..."
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-[#E6B84D] text-xs text-white placeholder:text-white/30 focus:outline-none"
                    />
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="space-y-2 text-sm border-t border-white/10 pt-4">
                    <div className="flex justify-between text-[#D9D9D9]/70">
                      <span>Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})</span>
                      <span>{formatINR(subtotal)}</span>
                    </div>
                    {promoDiscount > 0 && (
                      <div className="flex justify-between text-emerald-300 text-xs font-mono">
                        <span>Promo ({appliedPromo})</span>
                        <span>-{formatINR(promoDiscount)}</span>
                      </div>
                    )}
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

                  {orderError && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-[#DF020B]/15 border border-[#DF020B]/45 px-4 py-3 text-xs text-[#ff9aa0] flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#ff5c63] mt-0.5" />
                      <span>{orderError}</span>
                    </div>
                  )}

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

                  {!currentUser && onOpenLogin && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseBag();
                        onOpenLogin();
                      }}
                      className="w-full py-2.5 px-4 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/40 text-xs font-semibold text-[#E6B84D] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In with Email OTP to Save to Order History</span>
                    </button>
                  )}

                  <p className="text-[11px] text-[#D9D9D9]/55 text-center leading-relaxed">
                    {currentUser
                      ? `Orders automatically save to PostgreSQL under ${currentUser.email}.`
                      : 'Guest checkouts generate an instant receipt preview only.'}
                  </p>
                </aside>
              </div>
            )}
          </main>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
