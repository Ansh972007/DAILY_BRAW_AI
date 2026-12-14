import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Receipt,
  Search,
  ShoppingBag,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import AddToCartControl from './AddToCartControl';
import { SectionEyebrow } from './MotionPrimitives';

const STATUS_FILTERS = ['all', 'packed', 'shipped', 'delivered', 'returned', 'cancelled'];

function statusProgressPercent(status) {
  const s = (status || '').toLowerCase();
  if (s === 'delivered') return 100;
  if (s === 'shipped') return 68;
  if (s === 'packed') return 34;
  return 0;
}

function formatDateTime(isoString) {
  if (!isoString) return 'N/A';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString).slice(0, 16);
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseOrderLineItems(order) {
  const rawSegments = String(order.items || 'Daily Brew Coffee Pack x1')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const totalUnits = rawSegments.reduce((acc, seg) => {
    const match = seg.match(/(?:x|×)\s*(\d+)\s*$/i);
    return acc + (match ? Math.max(1, Number(match[1])) : 1);
  }, 0);

  const approxUnitPrice = Math.max(
    149,
    Math.round((Number(order.total) || 540) / Math.max(1, totalUnits))
  );

  return rawSegments.map((seg, index) => {
    const qtyMatch = seg.match(/(?:x|×)\s*(\d+)\s*$/i);
    const qty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 1;
    const title = seg.replace(/\s*(?:x|×)\s*\d+\s*$/i, '').trim() || `Item ${index + 1}`;
    const lower = title.toLowerCase();
    const image = lower.includes('bean')
      ? '/assets/beans/packet-yellow.png'
      : lower.includes('hazelnut')
      ? '/assets/beans/can-boss.png'
      : lower.includes('instant')
      ? '/assets/cups/cutout-1.png'
      : '/assets/collection/cup-iced-noir.png';

    return {
      key: `${order.order_id}-${index}`,
      qty,
      itemPayload: {
        id: `reorder-${order.order_id}-${index}`,
        variantKey: `reorder-${order.order_id}-${index}::${title}`,
        title,
        subtitle: `From Order ${order.order_id}`,
        priceValue: approxUnitPrice,
        image,
      },
    };
  });
}

function getStatusGuidance(order) {
  const s = (order.status || '').toLowerCase();
  if (order.late_shipment_flag) {
    return 'In transit for more than 7 days. Escalate immediately using Ask Brew Buddy or support@dailybrew.in.';
  }
  if (s === 'packed') {
    return 'Roasted & packed at Daily Brew facility. Awaiting courier handoff — still eligible for one-click cancellation.';
  }
  if (s === 'shipped') {
    return `Dispatched via ${order.courier || 'assigned courier'}. Use AWB ${order.awb || 'pending'} to monitor transit.`;
  }
  if (s === 'delivered') {
    return 'Delivered cleanly to your pincode. Reorder any item below with a single tap.';
  }
  if (s === 'returned') {
    return 'Return recorded. Prepaid refunds process within 5–7 business days.';
  }
  if (s === 'cancelled') {
    return 'Cancelled before dispatch. Prepaid amounts refund within 5–7 business days.';
  }
  return 'Order status synced live from PostgreSQL.';
}

export default function CustomerOrdersPage({
  user,
  csrfToken = '',
  cartItems = [],
  onAddToCart,
  onUpdateQty,
  onOpenBag,
  onOpenProfile,
  onOpenChat,
  onBack,
  onLogout,
}) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [expandedIds, setExpandedIds] = useState({});
  const [copiedText, setCopiedText] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, type, title, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/my-orders', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Could not load order history.');
        if (active) {
          const list = data.orders || [];
          setOrders(list);
          if (list.length > 0) {
            setExpandedIds({ [list[0].order_id]: true });
          }
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          notify('error', 'Order History Error', err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleExpand = (orderId) => {
    setExpandedIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const handleCopy = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedText(String(value));
      notify('success', `${label} Copied`, `Copied "${value}" to clipboard.`);
      setTimeout(() => setCopiedText(''), 1800);
    } catch {
      notify('info', label, String(value));
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (cancellingId) return;
    setCancellingId(orderId);
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.cancelled) {
        notify('error', 'Cannot Cancel Order', data?.detail || 'Order could not be cancelled.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.order_id === orderId ? data.order : o))
      );
      notify('info', 'Order Cancelled', `Order ${orderId} was cancelled in PostgreSQL.`);
    } catch {
      notify('error', 'Connection Error', 'Unable to reach backend to cancel order.');
    } finally {
      setCancellingId('');
    }
  };

  const filtered = orders.filter((order) => {
    if (statusFilter !== 'all' && order.status?.toLowerCase() !== statusFilter) return false;
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    return (
      order.order_id.toLowerCase().includes(q) ||
      (order.items || '').toLowerCase().includes(q) ||
      (order.awb || '').toLowerCase().includes(q) ||
      (order.pincode || '').toLowerCase().includes(q)
    );
  });

  const lateCount = orders.filter((o) => o.late_shipment_flag).length;
  const shippedCount = orders.filter((o) => o.status === 'shipped').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
    .reduce((acc, o) => acc + (Number(o.total) || 0), 0);
  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-hidden flex flex-col px-4 sm:px-8 py-6 sm:py-8">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      <FluidShaderBackground className="fixed inset-0 z-0" variant="hero" showBeans={false} intensity={1.0} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-50" />

      <header className="relative z-20 max-w-[1260px] mx-auto w-full rounded-full bg-[#0A0B0F]/85 backdrop-blur-2xl border border-white/10 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
          <span>Storefront</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors inline-flex items-center gap-1.5"
          >
            <User className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span>User Info</span>
          </button>
          <span className="px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 text-[11px] font-semibold text-[#E6B84D]">
            Order History
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => onOpenBag && onOpenBag()}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-[11px] font-semibold text-white transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#E6B84D]" />
            <motion.span
              key={cartCount}
              initial={{ scale: 1.35, color: '#E6B84D' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ type: 'spring', stiffness: 440, damping: 20 }}
              className="tabular-nums"
            >
              Bag ({cartCount})
            </motion.span>
          </motion.button>
          <button
            type="button"
            onClick={() => onOpenChat && onOpenChat('Where is my latest order?')}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span>Ask Brew Buddy</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#DF020B]/20 hover:bg-[#DF020B] border border-[#DF020B]/40 text-xs font-semibold text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Log Out</span>
        </button>
      </header>

      <main className="relative z-20 max-w-[1260px] mx-auto w-full mt-8 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[#0C0D12]/80 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div>
            <SectionEyebrow label="POSTGRESQL ORDER & SLA TRACKING" dotColor="#E6B84D" />
            <h1 className="mt-2 font-condensed uppercase text-4xl sm:text-5xl text-white">
              ORDER HISTORY &amp; DETAILS
            </h1>
            <p className="mt-1 text-xs text-[#D9D9D9]/70">
              Linked account: <span className="text-[#E6B84D] font-mono">{user.email}</span>
              {user.phone_e164 ? ` · ${user.phone_e164}` : ' (add your phone in User Info to see legacy SMS orders)'}.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total Orders', value: orders.length, color: 'text-white' },
              { label: 'In Transit', value: shippedCount, color: 'text-[#E6B84D]' },
              { label: 'Delivered', value: deliveredCount, color: 'text-emerald-400' },
              { label: 'Delayed >7d', value: lateCount, color: lateCount > 0 ? 'text-[#ff6b72]' : 'text-white/60' },
              { label: 'Total Spent', value: `₹${totalSpent.toLocaleString('en-IN')}`, color: 'text-[#E6B84D]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-black/50 border border-white/10 px-4 py-3 text-center"
              >
                <div className="text-[10px] uppercase tracking-wider text-[#D9D9D9]/55">{stat.label}</div>
                <div className={`mt-1 font-condensed text-2xl ${stat.color}`}>{stat.value}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <section className="rounded-3xl bg-[#0C0D12]/80 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                    statusFilter === st
                      ? 'bg-[#E6B84D] text-[#050507]'
                      : 'bg-white/[0.05] text-[#D9D9D9]/75 hover:text-white border border-white/10'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#D9D9D9]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search Order ID, item, AWB, pincode..."
                className="w-full pl-9 pr-4 py-2 rounded-full bg-black/55 border border-white/15 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#E6B84D]"
              />
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[#D9D9D9]/65 py-6">Loading your order history from PostgreSQL...</p>
          ) : error ? (
            <p className="text-sm text-[#ff8f94] py-6">{error}</p>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-black/45 border border-white/10 p-6 text-center space-y-3">
              <Package className="w-8 h-8 text-[#E6B84D] mx-auto" />
              <p className="text-sm text-[#D9D9D9]/80">
                {orders.length === 0
                  ? 'No orders found on your account yet. Place an order from the storefront Bag or link your phone in User Info.'
                  : 'No orders match the current filter.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-full bg-[#DF020B] text-xs font-semibold text-white"
                >
                  Browse Storefront
                </button>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="px-4 py-2 rounded-full bg-white/10 text-xs font-semibold text-white"
                >
                  Link Mobile in User Info
                </button>
              </div>
            </div>
          ) : (
            <motion.div layout className="space-y-4">
              <AnimatePresence>
                {filtered.map((order, idx) => {
                  const pct = statusProgressPercent(order.status);
                  const isCancelled = order.status === 'cancelled';
                  const isReturned = order.status === 'returned';
                  const isExpanded = Boolean(expandedIds[order.order_id]);
                  const lineItems = parseOrderLineItems(order);
                  const unitTotalCount = lineItems.reduce((a, l) => a + l.qty, 0);
                  const inferredShipping = Number(order.total) >= 499 ? 0 : 49;
                  const inferredSubtotal = Math.max(0, Number(order.total) - inferredShipping);

                  return (
                    <motion.div
                      key={order.order_id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.2) }}
                      className="rounded-3xl bg-black/55 border border-white/12 p-5 sm:p-6 space-y-4 hover:border-[#E6B84D]/45 transition-colors"
                    >
                      {/* Top Summary Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleCopy('Order ID', order.order_id)}
                            className="inline-flex items-center gap-2 font-condensed text-3xl text-white hover:text-[#E6B84D] transition-colors"
                            title="Copy Order ID"
                          >
                            <span>{order.order_id}</span>
                            {copiedText === order.order_id ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-white/40" />
                            )}
                          </button>

                          <span
                            className={`px-3 py-1 rounded-full border text-[11px] uppercase font-semibold ${
                              isCancelled || isReturned
                                ? 'bg-[#DF020B]/15 border-[#DF020B]/45 text-[#ff8f94]'
                                : order.status === 'delivered'
                                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                : 'bg-[#E6B84D]/15 border-[#E6B84D]/35 text-[#E6B84D]'
                            }`}
                          >
                            {order.status}
                          </span>

                          <span className="inline-flex items-center gap-1.5 text-xs text-[#D9D9D9]/65">
                            <Calendar className="w-3.5 h-3.5 text-[#E6B84D]" />
                            {formatDateTime(order.created_at)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4">
                          <div className="text-right">
                            <div className="text-[10px] uppercase tracking-wider text-[#D9D9D9]/50">
                              {unitTotalCount} {unitTotalCount === 1 ? 'Unit' : 'Units'} · Settled
                            </div>
                            <div className="font-condensed text-3xl text-[#E6B84D] leading-none">
                              ₹{Number(order.total).toLocaleString('en-IN')}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpand(order.order_id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white transition-colors"
                          >
                            <span>{isExpanded ? 'Hide Details' : 'Order Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#E6B84D]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#E6B84D]" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      {!isCancelled && !isReturned && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-mono uppercase text-[#D9D9D9]/55">
                            <span className={pct >= 34 ? 'text-[#E6B84D] font-bold' : ''}>1. Packed</span>
                            <span className={pct >= 68 ? 'text-[#E6B84D] font-bold' : ''}>2. Shipped</span>
                            <span className={pct >= 100 ? 'text-emerald-400 font-bold' : ''}>3. Delivered</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                              className={`h-full rounded-full ${
                                pct === 100
                                  ? 'bg-emerald-400'
                                  : 'bg-gradient-to-r from-[#DF020B] to-[#E6B84D]'
                              }`}
                            />
                          </div>
                        </div>
                      )}

                      {order.late_shipment_flag && (
                        <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 px-4 py-2.5 text-xs text-amber-300 flex items-center gap-2.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Shipped over 7 days ago — escalate via Ask Brew Buddy or support@dailybrew.in</span>
                        </div>
                      )}

                      {/* Expandable Detailed Breakdown */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="pt-4 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-5">
                              {/* Itemized Line Items + Reorder Steppers */}
                              <div className="lg:col-span-7 space-y-3">
                                <div className="text-[11px] font-mono uppercase tracking-wider text-[#E6B84D] flex items-center gap-1.5">
                                  <Package className="w-3.5 h-3.5" /> Itemized Order Contents ({lineItems.length})
                                </div>
                                <div className="space-y-2.5">
                                  {lineItems.map((line) => (
                                    <div
                                      key={line.key}
                                      className="rounded-2xl bg-[#10121A] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-11 h-11 rounded-xl bg-black/60 border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                                          <img
                                            src={line.itemPayload.image}
                                            alt={line.itemPayload.title}
                                            className="h-full w-auto object-contain"
                                          />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-white truncate">
                                            {line.itemPayload.title}
                                          </div>
                                          <div className="text-[11px] text-[#D9D9D9]/60 mt-0.5">
                                            Ordered Qty: <strong className="text-[#E6B84D]">×{line.qty}</strong> · Est. ₹{line.itemPayload.priceValue}/unit
                                          </div>
                                        </div>
                                      </div>

                                      {onAddToCart && (
                                        <AddToCartControl
                                          item={line.itemPayload}
                                          cartItems={cartItems}
                                          onAddToCart={onAddToCart}
                                          onUpdateQty={onUpdateQty}
                                          label="REORDER"
                                          variant="gold"
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Logistics, Billing & Guidance */}
                              <div className="lg:col-span-5 space-y-3">
                                <div className="rounded-2xl bg-[#10121A] border border-white/10 p-4 space-y-2.5 text-xs">
                                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#E6B84D] flex items-center gap-1.5">
                                    <Receipt className="w-3.5 h-3.5" /> Logistics &amp; Billing Summary
                                  </div>

                                  <div className="flex justify-between text-[#D9D9D9]/75">
                                    <span className="inline-flex items-center gap-1.5 text-[#D9D9D9]/55">
                                      <Truck className="w-3.5 h-3.5 text-[#E6B84D]" /> Courier
                                    </span>
                                    <span className="text-white font-medium">
                                      {order.courier || 'Assigning Courier'}
                                    </span>
                                  </div>

                                  <div className="flex justify-between items-center text-[#D9D9D9]/75">
                                    <span className="text-[#D9D9D9]/55">AWB Tracking</span>
                                    {order.awb ? (
                                      <button
                                        type="button"
                                        onClick={() => handleCopy('AWB', order.awb)}
                                        className="inline-flex items-center gap-1 font-mono text-[#E6B84D] hover:underline"
                                      >
                                        <span>{order.awb}</span>
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    ) : (
                                      <span className="text-white/50">Pending dispatch</span>
                                    )}
                                  </div>

                                  <div className="flex justify-between text-[#D9D9D9]/75">
                                    <span className="inline-flex items-center gap-1.5 text-[#D9D9D9]/55">
                                      <MapPin className="w-3.5 h-3.5 text-[#E6B84D]" /> Delivery Pincode
                                    </span>
                                    <span className="font-mono text-white">{order.pincode || '560001'}</span>
                                  </div>

                                  <div className="pt-2 border-t border-white/10 space-y-1">
                                    <div className="flex justify-between text-[#D9D9D9]/60">
                                      <span>Items Subtotal</span>
                                      <span>₹{inferredSubtotal.toLocaleString('en-IN')}</span>
                                    </div>
                                    <div className="flex justify-between text-[#D9D9D9]/60">
                                      <span>Cold-Chain Shipping</span>
                                      <span>{inferredShipping === 0 ? 'FREE' : `₹${inferredShipping}`}</span>
                                    </div>
                                    <div className="flex justify-between text-white font-bold pt-1">
                                      <span className="inline-flex items-center gap-1">
                                        <CreditCard className="w-3.5 h-3.5 text-[#E6B84D]" /> Total Settled
                                      </span>
                                      <span className="text-[#E6B84D]">₹{Number(order.total).toLocaleString('en-IN')}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 text-[11px] leading-relaxed text-[#D9D9D9]/80">
                                  <strong className="text-[#E6B84D]">Status Note:</strong> {getStatusGuidance(order)}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Action Footer */}
                      <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenChat && onOpenChat(`Where is order ${order.order_id}?`)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6B84D] hover:underline"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Ask Brew Buddy about {order.order_id}</span>
                          </button>

                          {order.status === 'packed' && (
                            <button
                              type="button"
                              disabled={cancellingId === order.order_id}
                              onClick={() => handleCancelOrder(order.order_id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff8f94] hover:underline disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{cancellingId === order.order_id ? 'Cancelling...' : 'Cancel Packed Order'}</span>
                            </button>
                          )}

                          {order.status === 'delivered' && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Fulfilled
                            </span>
                          )}
                        </div>

                        {!isExpanded && onAddToCart && lineItems[0] && (
                          <AddToCartControl
                            item={lineItems[0].itemPayload}
                            cartItems={cartItems}
                            onAddToCart={onAddToCart}
                            onUpdateQty={onUpdateQty}
                            label="REORDER"
                            variant="gold"
                          />
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </main>
    </div>
  );
}
