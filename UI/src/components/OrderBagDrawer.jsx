import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Truck,
  Store,
} from 'lucide-react';
import { CovaPillButton } from './MotionPrimitives';

export function formatINR(amount) {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

const FREE_SHIPPING_THRESHOLD = 1999;

const QUICK_PICKS = [
  {
    id: 'house-black',
    title: 'HOUSE BLACK ROAST',
    subtitle: '350ml · Matte Lid',
    priceValue: 1499,
    image: '/assets/cups/cutout-1.png',
    badge: 'Flagship Cup',
  },
  {
    id: 'suntory-boss',
    title: 'SUNTORY BOSS GOLD CAN',
    subtitle: 'Luxe Micro-Sugar · Chilled',
    priceValue: 249,
    image: '/assets/beans/can-boss.png',
    badge: 'Tokyo Drop',
  },
  {
    id: 'menu-flash-iced-black',
    title: 'FLASH ICED BLACK',
    subtitle: 'Brewed hot over crystal ice',
    priceValue: 349,
    image: '/assets/collection/cup-iced-noir.png',
    badge: 'Bestseller',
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
}) {
  const [fulfillment, setFulfillment] = useState('delivery'); // 'delivery' | 'pickup'
  const [orderPlaced, setOrderPlaced] = useState(null);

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
    items.length === 0 || fulfillment === 'pickup' || remainingForFree === 0 ? 0 : 99;
  const grandTotal = subtotal + deliveryFee;

  const handleCheckout = () => {
    if (items.length === 0) return;
    const code = `CR-088-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setOrderPlaced({
      code,
      total: grandTotal,
      count: totalCount,
      mode: fulfillment,
    });
    onClearBag && onClearBag();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex justify-end"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Coffee Rise Order Bag"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md h-full bg-[#090A0F] border-l border-white/12 flex flex-col justify-between shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#DF020B]/20 border border-[#DF020B]/50 flex items-center justify-center text-[#DF020B]">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-condensed uppercase text-2xl text-white leading-none">
                    ORDER BAG
                  </h3>
                  <p className="text-[11px] text-[#D9D9D9]/60 mt-0.5">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'} · Batch 088 Storefront (INR)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close order bag"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#D9D9D9] hover:text-white hover:border-[#DF020B] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Priority Free Shipping Progress */}
            {!orderPlaced && (
              <div className="px-6 py-3 bg-[#0E1017] border-b border-white/[0.06]">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="text-[#D9D9D9]/80">
                    {remainingForFree === 0 && items.length > 0 ? (
                      <span className="text-emerald-400 font-semibold">
                        Unlocked Free Express Dispatch across India
                      </span>
                    ) : (
                      <>
                        Add{' '}
                        <span className="text-[#E6B84D] font-semibold">
                          {formatINR(remainingForFree)}
                        </span>{' '}
                        for free dispatch
                      </>
                    )}
                  </span>
                  <span className="font-mono text-white/50">{shippingProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${shippingProgress}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full rounded-full bg-gradient-to-r from-[#DF020B] via-[#E6B84D] to-emerald-400"
                  />
                </div>
              </div>
            )}

            {/* Main Scroll Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {orderPlaced ? (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="my-6 rounded-3xl bg-white/[0.03] border border-emerald-400/30 p-6 text-center space-y-4"
                >
                  <span className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </span>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                      ROAST QUEUED · {orderPlaced.code}
                    </span>
                    <h4 className="mt-2 font-condensed uppercase text-3xl text-white">
                      ORDER CONFIRMED
                    </h4>
                    <p className="mt-1 text-xs text-[#D9D9D9]/70 leading-relaxed">
                      Your {orderPlaced.count} Coffee Rise {orderPlaced.count === 1 ? 'selection is' : 'selections are'} locked in ({orderPlaced.mode === 'pickup' ? 'Ready for Express Café Pickup' : 'Priority Dispatch Activated'}).
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/50 border border-white/10 px-4 py-3 flex items-center justify-between text-xs">
                    <span className="text-[#D9D9D9]/65">Total Settled</span>
                    <span className="font-condensed text-2xl text-[#E6B84D]">
                      {formatINR(orderPlaced.total)}
                    </span>
                  </div>
                  <CovaPillButton
                    label="KEEP EXPLORING 360°"
                    variant="gold"
                    onClick={() => {
                      setOrderPlaced(null);
                      onClose();
                    }}
                    className="w-full justify-between"
                  />
                </motion.div>
              ) : items.length === 0 ? (
                <div className="py-6 space-y-6">
                  <div className="text-center space-y-2 py-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#E6B84D]">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h4 className="font-condensed uppercase text-2xl text-white">
                      YOUR BAG IS EMPTY
                    </h4>
                    <p className="text-xs text-[#D9D9D9]/60 max-w-xs mx-auto">
                      Spin any 360° designer cup or add a chilled can, pour-over, or 1 KG whole bean bag to start your morning ritual.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D9D9D9]/55">
                      QUICK ADD SIGNATURES
                    </div>
                    {QUICK_PICKS.map((pick) => (
                      <div
                        key={pick.id}
                        className="rounded-2xl bg-[#11131B] border border-white/[0.08] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-black/60 border border-white/10 flex items-center justify-center shrink-0 p-1">
                            <img
                              src={pick.image}
                              alt={pick.title}
                              className="h-full w-auto object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono text-[#E6B84D] uppercase">
                              {pick.badge}
                            </div>
                            <div className="font-condensed uppercase text-lg text-white leading-tight truncate">
                              {pick.title}
                            </div>
                            <div className="text-[11px] text-[#D9D9D9]/55 truncate">
                              {pick.subtitle}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAdd && onQuickAdd(pick)}
                          className="shrink-0 px-3 py-1.5 rounded-full bg-[#DF020B] hover:bg-[#b80209] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" /> {formatINR(pick.priceValue)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.variantKey}
                    className="rounded-2xl bg-[#11131B] border border-white/[0.09] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-black/65 border border-white/10 flex items-center justify-center shrink-0 p-1.5">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-auto object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-condensed uppercase text-xl text-white leading-tight truncate">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-[#D9D9D9]/60 truncate">{item.subtitle}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="inline-flex items-center rounded-full bg-black/60 border border-white/12">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.title}`}
                              onClick={() => onUpdateQty(item.variantKey, item.qty - 1)}
                              className="w-6 h-6 flex items-center justify-center text-white/75 hover:text-white"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-mono text-white">{item.qty}</span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.title}`}
                              onClick={() => onUpdateQty(item.variantKey, item.qty + 1)}
                              className="w-6 h-6 flex items-center justify-center text-white/75 hover:text-white"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => onRemoveItem(item.variantKey)}
                            className="text-white/40 hover:text-[#DF020B] transition-colors p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-condensed text-2xl text-white">
                        {formatINR(item.priceValue * item.qty)}
                      </div>
                      {item.qty > 1 && (
                        <div className="text-[10px] text-[#D9D9D9]/45">
                          {formatINR(item.priceValue)} ea
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Checkout Controls */}
            {items.length > 0 && !orderPlaced && (
              <div className="px-6 py-5 border-t border-white/[0.08] bg-[#0B0C12] space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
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
                    className={`py-2 px-3 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      fulfillment === 'pickup'
                        ? 'bg-white text-[#050507] border-white'
                        : 'bg-white/[0.03] text-[#D9D9D9]/75 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" /> Café Pickup
                  </button>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#D9D9D9]/65">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#D9D9D9]/65">
                    <span>{fulfillment === 'pickup' ? 'Café Pickup Fee' : 'Cold-Chain Dispatch'}</span>
                    <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
                  </div>
                  <div className="pt-2 border-t border-white/[0.08] flex items-baseline justify-between">
                    <span className="font-condensed uppercase text-xl text-white">TOTAL (INR)</span>
                    <span className="font-condensed text-3xl text-[#E6B84D]">
                      {formatINR(grandTotal)}
                    </span>
                  </div>
                </div>

                <CovaPillButton
                  label={`PLACE ORDER — ${formatINR(grandTotal)}`}
                  variant="crimson"
                  onClick={handleCheckout}
                  className="w-full justify-between"
                />
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
