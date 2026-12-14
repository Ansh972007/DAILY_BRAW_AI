import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  Pencil,
  Receipt,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import AddToCartControl from './AddToCartControl';
import SubpageHeader from './SubpageHeader';
import { SectionEyebrow } from './MotionPrimitives';
import {
  formatNoticeTimestamp,
  formatRelativeTime,
  resolveNotificationTemplate,
} from '../utils/notificationTemplates';
import { parseOrderLineItems } from '../utils/catalogResolver';

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function formatMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const STATUS_FILTERS = ['all', 'packed', 'shipped', 'delivered', 'returned', 'cancelled'];

const RETURN_REASONS = [
  'Damaged package',
  'Wrong item delivered',
  'Taste / roast batch issue',
  'Leakage / temperature issue',
  'Other',
];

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

function getStatusGuidance(order) {
  const s = (order.status || '').toLowerCase();
  if (order.late_shipment_flag) {
    return 'In transit for more than 7 days. Escalate immediately using Ask Brew Buddy or support@dailybrew.in.';
  }
  if (s === 'packed') {
    return 'Roasted & packed at Daily Brew facility. Awaiting courier handoff — eligible for edits/cancellation within 2 minutes of placing.';
  }
  if (s === 'shipped') {
    return `Dispatched via ${order.courier || 'assigned courier'}. Use AWB ${order.awb || 'pending'} to monitor transit.`;
  }
  if (s === 'delivered') {
    return 'Delivered cleanly to your pincode. Reorder any item below or request a return if anything is off.';
  }
  if (s === 'returned') {
    const reasonText = order.return_reason ? ` Reason: "${order.return_reason}".` : '';
    return `Return recorded.${reasonText} Prepaid refunds process within 5–7 business days.`;
  }
  if (s === 'cancelled') {
    return 'Cancelled before dispatch. Prepaid amounts refund within 5–7 business days.';
  }
  return 'Order status synced live from PostgreSQL.';
}

function getStatusVisual(status) {
  const s = (status || '').toLowerCase();
  if (s === 'delivered') {
    return {
      pill: 'bg-emerald-500/18 border-emerald-400/50 text-emerald-300',
      dot: 'bg-emerald-400',
      rim: 'from-emerald-400/55 via-white/15 to-teal-500/35',
      wash: 'radial-gradient(120% 80% at 0% 0%, rgba(16,185,129,0.22) 0%, transparent 68%)',
    };
  }
  if (s === 'shipped') {
    return {
      pill: 'bg-sky-500/18 border-sky-400/50 text-sky-300',
      dot: 'bg-sky-400 animate-ping',
      rim: 'from-sky-400/55 via-white/15 to-cyan-500/35',
      wash: 'radial-gradient(120% 80% at 0% 0%, rgba(56,189,248,0.22) 0%, transparent 68%)',
    };
  }
  if (s === 'returned' || s === 'cancelled') {
    return {
      pill: 'bg-[#DF020B]/20 border-[#DF020B]/55 text-[#ff9ca0]',
      dot: 'bg-[#DF020B]',
      rim: 'from-[#DF020B]/60 via-white/15 to-rose-500/35',
      wash: 'radial-gradient(120% 80% at 0% 0%, rgba(223,2,11,0.22) 0%, transparent 68%)',
    };
  }
  return {
    pill: 'bg-[#E6B84D]/18 border-[#E6B84D]/55 text-[#FDE68A]',
    dot: 'bg-[#E6B84D] animate-pulse',
    rim: 'from-[#E6B84D]/60 via-white/15 to-[#DF020B]/35',
    wash: 'radial-gradient(120% 80% at 0% 0%, rgba(230,184,77,0.20) 0%, transparent 68%)',
  };
}

export default function CustomerOrdersPage({
  user,
  csrfToken = '',
  cartItems = [],
  refreshOrdersKey = 0,
  notifRefreshKey = 0,
  latestSavedOrder = null,
  onAddToCart,
  onUpdateQty,
  onOpenBag,
  onOpenProfile,
  onOpenChat,
  onBack,
  onLogout,
  onNotificationAdded,
}) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [copiedText, setCopiedText] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [shippingId, setShippingId] = useState('');
  const [deliveringId, setDeliveringId] = useState('');
  const [returningId, setReturningId] = useState('');
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnCustomReason, setReturnCustomReason] = useState('');
  const [submittingReturnId, setSubmittingReturnId] = useState('');
  const [editingNoteId, setEditingNoteId] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNoteId, setSavingNoteId] = useState('');
  const [orderNotices, setOrderNotices] = useState([]);
  const [unreadNotices, setUnreadNotices] = useState(0);
  const [showNoticesPanel, setShowNoticesPanel] = useState(true);
  const [noticesUnreadOnly, setNoticesUnreadOnly] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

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
          if (data.server_time) {
            const parsedServer = Date.parse(data.server_time);
            if (Number.isFinite(parsedServer)) {
              setServerOffsetMs(parsedServer - Date.now());
            }
          }
          const list = data.orders || [];
          setOrders(list);
          if (list.length > 0) {
            setSelectedOrderId((prev) =>
              prev && list.some((o) => o.order_id === prev) ? prev : list[0].order_id
            );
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
  }, [refreshOrdersKey]);

  useEffect(() => {
    if (!latestSavedOrder?.order_id) return;
    setOrders((prev) => {
      const rest = prev.filter((o) => o.order_id !== latestSavedOrder.order_id);
      return [latestSavedOrder, ...rest];
    });
    setSelectedOrderId(latestSavedOrder.order_id);
    notify(
      'success',
      `Order ${latestSavedOrder.order_id} Placed`,
      'Saved in PostgreSQL and spotlighted in your Brew Archive.'
    );
  }, [latestSavedOrder]);

  const fetchOrderNotices = async () => {
    try {
      const res = await fetch('/api/v1/auth/notifications?limit=25', { credentials: 'include' });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setOrderNotices(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadNotices(Number(data.unread_count || 0));
      }
    } catch {
      // ignore transient notice failures
    }
  };

  useEffect(() => {
    fetchOrderNotices();
  }, [refreshOrdersKey, notifRefreshKey, latestSavedOrder]);

  const handleMarkAllNoticesRead = async () => {
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/notifications/read-all', {
        method: 'POST',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      });
      if (res.ok) {
        setOrderNotices((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadNotices(0);
        onNotificationAdded && onNotificationAdded();
      }
    } catch {
      // silent
    }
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
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.cancelled) {
        notify('error', 'Cannot Cancel Order', data?.detail || 'Order could not be cancelled.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? data.order : o)));
      if (editingNoteId === orderId) setEditingNoteId('');
      onNotificationAdded && onNotificationAdded();
      fetchOrderNotices();
      notify('info', 'Order Cancelled', `Order ${orderId} was cancelled in PostgreSQL.`);
    } catch {
      notify('error', 'Connection Error', 'Unable to reach backend to cancel order.');
    } finally {
      setCancellingId('');
    }
  };

  const handleSaveOrderNote = async (orderId) => {
    if (savingNoteId) return;
    setSavingNoteId(orderId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/note`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ customer_note: noteDraft.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.updated) {
        notify('error', 'Cannot Update Note', data?.detail || '2-minute edit window has expired.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? data.order : o)));
      setEditingNoteId('');
      onNotificationAdded && onNotificationAdded();
      fetchOrderNotices();
      notify('success', 'Order Note Saved', `Updated custom instructions on ${orderId}.`);
    } catch {
      notify('error', 'Connection Error', 'Unable to save order note right now.');
    } finally {
      setSavingNoteId('');
    }
  };

  const handleShipOrder = async (orderId) => {
    if (shippingId) return;
    setShippingId(orderId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/ship`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.shipped) {
        notify('error', 'Cannot Dispatch Order', data?.detail || 'Order could not be marked shipped.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? data.order : o)));
      if (editingNoteId === orderId) setEditingNoteId('');
      onNotificationAdded && onNotificationAdded();
      fetchOrderNotices();
      notify(
        'success',
        `Order ${orderId} Shipped`,
        `Dispatched via ${data.order.courier} (AWB: ${data.order.awb}).`
      );
    } catch {
      notify('error', 'Connection Error', 'Unable to reach backend to mark order shipped.');
    } finally {
      setShippingId('');
    }
  };

  const handleDeliverOrder = async (orderId) => {
    if (deliveringId) return;
    setDeliveringId(orderId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/deliver`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.delivered) {
        notify('error', 'Cannot Mark Delivered', data?.detail || 'Order could not be marked delivered.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? data.order : o)));
      onNotificationAdded && onNotificationAdded();
      fetchOrderNotices();
      notify('success', `Order ${orderId} Delivered`, 'Order fulfilled! You can reorder or request a return anytime.');
    } catch {
      notify('error', 'Connection Error', 'Unable to reach backend to mark order delivered.');
    } finally {
      setDeliveringId('');
    }
  };

  const handleReturnOrder = async (orderId) => {
    if (submittingReturnId) return;
    const chosen =
      returnReason === 'Other'
        ? returnCustomReason.trim() || 'Other delivery/quality concern'
        : returnReason;
    setSubmittingReturnId(orderId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/orders/${encodeURIComponent(orderId)}/return`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ reason: chosen }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.returned) {
        notify('error', 'Cannot Submit Return', data?.detail || 'Return request could not be processed.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? data.order : o)));
      setReturningId('');
      setReturnCustomReason('');
      onNotificationAdded && onNotificationAdded();
      fetchOrderNotices();
      notify('info', `Return Requested · ${orderId}`, `Recorded (${chosen}). Refund processes in 5–7 business days.`);
    } catch {
      notify('error', 'Connection Error', 'Unable to reach backend to submit return.');
    } finally {
      setSubmittingReturnId('');
    }
  };

  const statusCounts = STATUS_FILTERS.reduce((acc, st) => {
    acc[st] =
      st === 'all'
        ? orders.length
        : orders.filter((o) => (o.status || '').toLowerCase() === st).length;
    return acc;
  }, {});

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

  const activeOrder =
    filtered.find((o) => o.order_id === selectedOrderId) || filtered[0] || null;

  const lateCount = orders.filter((o) => o.late_shipment_flag).length;
  const shippedCount = orders.filter((o) => o.status === 'shipped').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
    .reduce((acc, o) => acc + (Number(o.total) || 0), 0);
  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);

  // Metrics for Spotlight Stage
  const activeVisual = activeOrder ? getStatusVisual(activeOrder.status) : null;
  const activeLines = activeOrder ? parseOrderLineItems(activeOrder) : [];
  const activeUnitCount = activeLines.reduce((a, l) => a + l.qty, 0);
  const activeShipping = activeOrder ? (Number(activeOrder.total) >= 499 ? 0 : 49) : 0;
  const activeSubtotal = activeOrder ? Math.max(0, Number(activeOrder.total) - activeShipping) : 0;
  const activeCreatedMs = activeOrder ? Date.parse(activeOrder.created_at) : NaN;
  const activeElapsedSec = Number.isFinite(activeCreatedMs)
    ? Math.max(0, Math.floor((nowMs + serverOffsetMs - activeCreatedMs) / 1000))
    : 99999;
  const activePrepRemainingSec = Math.max(0, 600 - activeElapsedSec);
  const activePrepProgressPct = Math.min(100, Math.max(4, (activeElapsedSec / 600) * 100));
  const activeModRemainingSec =
    activeOrder?.status === 'packed' ? Math.max(0, 120 - activeElapsedSec) : 0;
  const activeCanModify = activeOrder?.status === 'packed' && activeModRemainingSec > 0;
  const activeIsCancelled = activeOrder?.status === 'cancelled';
  const activeIsReturned = activeOrder?.status === 'returned';
  const activeLifecyclePct = activeOrder
    ? activeOrder.status === 'delivered'
      ? 100
      : activeOrder.status === 'shipped'
      ? Math.min(94, 68 + Math.round((Math.min(activeElapsedSec, 86400) / 86400) * 26))
      : activeOrder.status === 'packed'
      ? Number((10 + Math.min(52, (activeElapsedSec / 600) * 52)).toFixed(1))
      : statusProgressPercent(activeOrder.status)
    : 0;

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-x-clip flex flex-col px-4 sm:px-8 py-6 sm:py-8">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      <FluidShaderBackground className="fixed inset-0 z-0 pointer-events-none" variant="hero" showBeans={false} intensity={0.95} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-45" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-12 right-1/4 w-[620px] h-[620px] rounded-full blur-[190px] opacity-20 z-0"
        style={{ background: 'radial-gradient(circle, #E6B84D 0%, #DF020B 55%, transparent 75%)' }}
      />

      <SubpageHeader
        activePage="orders"
        user={user}
        csrfToken={csrfToken}
        notifRefreshKey={notifRefreshKey}
        cartCount={cartCount}
        cartSubtotal={cartItems.reduce((acc, i) => acc + i.priceValue * i.qty, 0)}
        onBack={onBack}
        onOpenProfile={onOpenProfile}
        onOpenChat={() => onOpenChat && onOpenChat('Where is my latest order?')}
        onOpenBag={onOpenBag}
        onLogout={onLogout}
      />

      <main className="relative z-20 max-w-[1380px] mx-auto w-full mt-7 pb-20 space-y-6">
        {/* Cinematic Top Command Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[32px] p-[1px] bg-gradient-to-br from-[#E6B84D]/35 via-white/12 to-[#DF020B]/25 shadow-[0_32px_95px_rgba(0,0,0,0.86)]"
        >
          <div className="relative rounded-[31px] bg-gradient-to-br from-[#0F131F]/96 via-[#0A0D14]/96 to-[#06070B]/98 backdrop-blur-3xl p-6 sm:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            <div className="space-y-3">
              <SectionEyebrow label="LIVE POSTGRESQL BREW ARCHIVE & TELEMETRY" dotColor="#E6B84D" />
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="font-hero-display uppercase text-4xl sm:text-5xl text-white tracking-tight leading-none">
                  YOUR{' '}
                  <span className="font-hero-serif italic lowercase font-normal text-[#E6B84D]">
                    brew archive.
                  </span>
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/12 font-mono text-[#E6B84D]">
                  {user.email}
                </span>
                {user.phone_e164 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-white/75">
                    {user.phone_e164}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-[#E6B84D]/15 border border-white/12 hover:border-[#E6B84D]/45 text-white/85 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#E6B84D]" />
                  {user.address?.trim() ? (
                    <span className="truncate max-w-[300px]">
                      {user.address}
                      {user.pincode ? ` · ${user.pincode}` : ''}
                    </span>
                  ) : (
                    <span className="text-[#E6B84D]">Add saved address &amp; PIN →</span>
                  )}
                </button>
              </div>
            </div>

            {/* Clean Architectural Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 shrink-0">
              {[
                { label: 'Orders', value: orders.length, color: 'text-white', accent: 'from-white/50' },
                { label: 'Transit', value: shippedCount, color: 'text-sky-300', accent: 'from-sky-400' },
                { label: 'Delivered', value: deliveredCount, color: 'text-emerald-400', accent: 'from-emerald-400' },
                { label: 'Delayed >7d', value: lateCount, color: lateCount > 0 ? 'text-[#ff767c]' : 'text-white/55', accent: lateCount > 0 ? 'from-[#DF020B]' : 'from-white/20' },
                { label: 'Invested', value: `₹${totalSpent.toLocaleString('en-IN')}`, color: 'text-[#E6B84D]', accent: 'from-[#E6B84D]' },
              ].map((stat) => (
                <motion.div
                  key={stat.label}
                  whileHover={{ y: -3 }}
                  className="relative overflow-hidden rounded-2xl bg-black/55 border border-white/[0.1] px-4 py-3 text-center min-w-[96px]"
                >
                  <span className={`absolute top-0 inset-x-3 h-[2px] rounded-full bg-gradient-to-r ${stat.accent} to-transparent opacity-80`} />
                  <div className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-white/50">{stat.label}</div>
                  <div className={`mt-1 font-condensed text-2xl sm:text-3xl ${stat.color} leading-none`}>{stat.value}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Master-Detail Luxury Order Studio */}
        {loading ? (
          <div className="rounded-[30px] bg-[#0B0D14]/86 border border-white/[0.12] p-12 text-center space-y-3">
            <Sparkles className="w-7 h-7 text-[#E6B84D] mx-auto animate-pulse" />
            <p className="text-sm text-[#D9D9D9]/75">Loading your PostgreSQL order telemetry...</p>
          </div>
        ) : error ? (
          <div className="rounded-[30px] bg-[#18090B]/90 border border-[#DF020B]/40 p-8 text-center text-sm text-[#ff9ca0]">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-[30px] bg-[#0B0D14]/88 border border-white/[0.12] p-10 text-center space-y-4">
            <Package className="w-10 h-10 text-[#E6B84D] mx-auto" />
            <h2 className="font-condensed uppercase text-3xl text-white">NO ORDERS YET</h2>
            <p className="text-xs text-[#D9D9D9]/70 max-w-md mx-auto">
              Add signature cold brews, designer vessels, or roasted Arabica pouches to your Bag, or ask Brew Buddy to place your first order.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-full bg-[#DF020B] hover:bg-[#ef1a23] text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                Explore Storefront
              </button>
              <button
                type="button"
                onClick={() => onOpenChat && onOpenChat('Order Classic Cold Brew 6-pack')}
                className="px-5 py-2.5 rounded-full bg-[#E6B84D] hover:bg-[#f2c864] text-xs font-bold uppercase tracking-wider text-[#050507] transition-colors"
              >
                Order with Brew Buddy
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Filter Bar & Tactile Boarding-Pass Order List */}
            <div className="xl:col-span-5 rounded-[30px] bg-[#0A0C13]/90 backdrop-blur-2xl border border-white/[0.12] p-4 sm:p-5 space-y-4 shadow-[0_24px_75px_rgba(0,0,0,0.75)]">
              {/* Smoked Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#E6B84D]/75 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter by Order ID, item, AWB, pincode..."
                  className="w-full pl-9 pr-8 py-2.5 rounded-full bg-black/65 border border-white/[0.12] focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/15 text-xs text-white placeholder:text-white/35 focus:outline-none transition-all"
                />
                {searchText && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchText('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sliding Pill Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-black/55 border border-white/[0.08] p-1">
                {STATUS_FILTERS.map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`relative px-2.5 py-1.5 rounded-xl text-[10px] font-mono uppercase tracking-wider transition-colors ${
                        active ? 'text-[#050507] font-bold' : 'text-[#D9D9D9]/70 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="orders-filter-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#E6B84D] to-[#f4cf72] shadow-[0_4px_14px_rgba(230,184,77,0.3)]"
                        />
                      )}
                      <span className="relative z-10">
                        {st} <span className="opacity-70">({statusCounts[st] ?? 0})</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Order Pass Stack */}
              {filtered.length === 0 ? (
                <div className="rounded-2xl bg-black/45 border border-white/10 p-6 text-center text-xs text-white/60">
                  No orders match your filter.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
                  {filtered.map((order) => {
                    const isSelected = activeOrder?.order_id === order.order_id;
                    const vis = getStatusVisual(order.status);
                    const lines = parseOrderLineItems(order);
                    const units = lines.reduce((a, l) => a + l.qty, 0);
                    const pct = statusProgressPercent(order.status);

                    return (
                      <motion.button
                        key={order.order_id}
                        type="button"
                        whileHover={{ y: -2 }}
                        onClick={() => setSelectedOrderId(order.order_id)}
                        className={`relative w-full text-left overflow-hidden rounded-2xl border p-3.5 transition-all ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#171B2A] via-[#111521] to-[#0B0D14] border-[#E6B84D]/75 shadow-[0_14px_38px_rgba(230,184,77,0.18)]'
                            : 'bg-[#0F121B]/75 hover:bg-[#131723] border-white/[0.09] hover:border-white/25'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-gradient-to-b from-[#E6B84D] to-[#DF020B]" />
                        )}

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Stacked Overlapping Ordered Item Thumbnails */}
                            <div className="flex items-center -space-x-2.5 shrink-0 pl-1">
                              {lines.slice(0, 3).map((line) => (
                                <div
                                  key={line.key}
                                  className="w-11 h-11 rounded-xl bg-gradient-to-b from-white/[0.08] to-black/95 border border-white/20 ring-2 ring-[#0A0C13] p-1 flex items-center justify-center"
                                >
                                  <img
                                    src={line.itemPayload.image}
                                    alt={line.itemPayload.title}
                                    className="h-full w-auto object-contain"
                                  />
                                </div>
                              ))}
                              {lines.length > 3 && (
                                <div className="w-8 h-8 rounded-full bg-[#1C2133] border border-white/20 text-[9px] font-mono font-bold text-[#E6B84D] flex items-center justify-center">
                                  +{lines.length - 3}
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-condensed text-xl text-white leading-none">
                                  {order.order_id}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-mono uppercase font-bold ${vis.pill}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${vis.dot}`} />
                                  {order.status}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#D9D9D9]/75 truncate">
                                {lines.map((l) => `${l.itemPayload.title} ×${l.qty}`).join(', ')}
                              </div>
                              <div className="text-[9.5px] font-mono text-white/45">
                                {formatDateTime(order.created_at)}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-condensed text-2xl text-[#E6B84D] leading-none">
                              ₹{Number(order.total).toLocaleString('en-IN')}
                            </div>
                            <div className="text-[9.5px] font-mono text-white/45 mt-1">
                              {units} {units === 1 ? 'unit' : 'units'}
                            </div>
                          </div>
                        </div>

                        {order.status !== 'cancelled' && order.status !== 'returned' && (
                          <div className="mt-2.5 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                order.status === 'delivered'
                                  ? 'bg-emerald-400'
                                  : order.status === 'shipped'
                                  ? 'bg-sky-400'
                                  : 'bg-[#E6B84D]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Sticky Luxury Order Spotlight Command Deck */}
            <div className="xl:col-span-7 xl:sticky xl:top-24">
              {activeOrder && activeVisual ? (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeOrder.order_id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`rounded-[32px] p-[1.5px] bg-gradient-to-br ${activeVisual.rim} shadow-[0_32px_95px_rgba(0,0,0,0.88)]`}
                  >
                    <div className="relative overflow-hidden rounded-[30.5px] bg-[#090B12]/97 backdrop-blur-3xl p-5 sm:p-7 space-y-5">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{ background: activeVisual.wash }}
                      />

                      {/* Spotlight Top Header */}
                      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/[0.09]">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleCopy('Order ID', activeOrder.order_id)}
                              className="inline-flex items-center gap-2 font-condensed text-4xl sm:text-5xl text-white hover:text-[#E6B84D] transition-colors leading-none"
                              title="Copy Order ID"
                            >
                              <span>{activeOrder.order_id}</span>
                              {copiedText === activeOrder.order_id ? (
                                <Check className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Copy className="w-4 h-4 text-white/40" />
                              )}
                            </button>

                            <span
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs uppercase font-bold tracking-wider ${activeVisual.pill}`}
                            >
                              <span className={`w-2 h-2 rounded-full ${activeVisual.dot}`} />
                              {activeOrder.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-white/65">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#E6B84D]" />
                              {formatDateTime(activeOrder.created_at)}
                            </span>
                            {activeOrder.status === 'packed' && (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${
                                  activePrepRemainingSec > 0
                                    ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                                    : 'bg-white/[0.05] border-white/15 text-white/65'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                {activePrepRemainingSec > 0
                                  ? `10m Prep · ${formatMMSS(activePrepRemainingSec)}`
                                  : '10m Prep Complete'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/50">
                            {activeUnitCount} {activeUnitCount === 1 ? 'Unit' : 'Units'} · Settled Total
                          </div>
                          <div className="font-condensed text-4xl sm:text-5xl text-[#E6B84D] leading-none mt-0.5">
                            ₹{Number(activeOrder.total).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>

                      {/* 3-Node Connected Visual Milestone Route Track */}
                      {!activeIsCancelled && !activeIsReturned && (
                        <div className="relative z-10 rounded-2xl bg-black/50 border border-white/[0.09] p-4 space-y-4">
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { label: 'Packed', sub: 'Fresh Roast', threshold: 10, Icon: Package, cls: 'border-[#E6B84D] bg-[#E6B84D]/20 text-[#FDE68A]' },
                              { label: 'Shipped', sub: 'In Transit', threshold: 66, Icon: Truck, cls: 'border-sky-400 bg-sky-500/20 text-sky-300' },
                              { label: 'Delivered', sub: 'Fulfilled', threshold: 100, Icon: PackageCheck, cls: 'border-emerald-400 bg-emerald-500/20 text-emerald-300' },
                            ].map((step) => {
                              const reached = activeLifecyclePct >= step.threshold;
                              const StepIcon = step.Icon;
                              return (
                                <div key={step.label} className="flex items-center gap-2.5">
                                  <span
                                    className={`w-8 h-8 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
                                      reached ? step.cls : 'border-white/12 bg-white/[0.03] text-white/30'
                                    }`}
                                  >
                                    <StepIcon className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0 leading-tight">
                                    <div className={`text-xs font-bold ${reached ? 'text-white' : 'text-white/40'}`}>
                                      {step.label}
                                    </div>
                                    <div className="text-[9.5px] font-mono text-white/45 truncate">
                                      {step.sub}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="relative h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${activeLifecyclePct}%` }}
                              transition={{ duration: 0.75, ease: 'linear' }}
                              className={`relative h-full rounded-full ${
                                activeLifecyclePct >= 100
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                                  : activeOrder.status === 'shipped'
                                  ? 'bg-gradient-to-r from-[#E6B84D] via-sky-400 to-cyan-300'
                                  : 'bg-gradient-to-r from-[#DF020B] via-[#E6B84D] to-[#f8dca0]'
                              }`}
                            >
                              {activeLifecyclePct < 100 && (
                                <motion.span
                                  aria-hidden="true"
                                  animate={{ x: ['-100%', '200%'] }}
                                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                                  className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                                />
                              )}
                            </motion.div>
                          </div>

                          {/* 10-Min Prep + 2-Min Cutoff Sub-Bar */}
                          {activeOrder.status === 'packed' && (
                            <div className="pt-2.5 border-t border-white/[0.07] space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                                  <Sparkles className="w-3 h-3 text-[#E6B84D]" />
                                  {activePrepRemainingSec > 0
                                    ? `Roastery Prep · ${formatMMSS(activeElapsedSec)} / 10:00`
                                    : '10:00 Prep Complete'}
                                </span>
                                <span className={activeCanModify ? 'text-[#E6B84D] font-bold' : 'text-white/45'}>
                                  {activeCanModify
                                    ? `Edit & Cancel active · ${formatMMSS(activeModRemainingSec)}`
                                    : '2m Edit/Cancel Cutoff Passed'}
                                </span>
                              </div>
                              <div className="relative h-2 rounded-full bg-white/[0.07] overflow-hidden">
                                <span
                                  aria-hidden="true"
                                  title="2-minute edit & cancel cutoff"
                                  className="absolute top-0 bottom-0 left-[20%] w-[2px] bg-white/50 z-10"
                                />
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${activePrepProgressPct}%` }}
                                  transition={{ duration: 0.85, ease: 'linear' }}
                                  className={`relative h-full rounded-full ${
                                    activePrepRemainingSec <= 0
                                      ? 'bg-emerald-400'
                                      : activeCanModify
                                      ? 'bg-gradient-to-r from-[#DF020B] via-[#E6B84D] to-emerald-400'
                                      : 'bg-gradient-to-r from-[#E6B84D] to-emerald-400'
                                  }`}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Status Specific Banners */}
                      {activeOrder.status === 'shipped' && (
                        <div className="relative z-10 rounded-2xl bg-sky-500/[0.1] border border-sky-400/40 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-white">
                            <Truck className="w-4 h-4 text-sky-300 shrink-0" />
                            <div>
                              <span className="font-bold text-sky-200">
                                Dispatched via {activeOrder.courier || 'Delhivery Express'}
                              </span>
                              <span className="mx-2 text-white/30">·</span>
                              <button
                                type="button"
                                onClick={() => handleCopy('AWB', activeOrder.awb)}
                                className="inline-flex items-center gap-1 font-mono text-[#E6B84D] hover:underline"
                              >
                                AWB: {activeOrder.awb || 'Generating'}
                                {activeOrder.awb && <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          </div>
                          {activeOrder.status_updated_at && (
                            <span className="text-[10px] font-mono text-sky-200/75">
                              {formatDateTime(activeOrder.status_updated_at)}
                            </span>
                          )}
                        </div>
                      )}

                      {activeOrder.status === 'delivered' && (
                        <div className="relative z-10 rounded-2xl bg-emerald-500/[0.1] border border-emerald-400/40 px-4 py-3 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>
                              Delivered to PIN <strong className="font-mono text-white">{activeOrder.pincode || '560001'}</strong>
                            </span>
                          </span>
                          {activeOrder.status_updated_at && (
                            <span className="text-[10px] font-mono text-emerald-300/80">
                              {formatDateTime(activeOrder.status_updated_at)}
                            </span>
                          )}
                        </div>
                      )}

                      {activeOrder.status === 'returned' && (
                        <div className="relative z-10 rounded-2xl bg-[#DF020B]/12 border border-[#DF020B]/45 px-4 py-3 text-xs text-[#ffb8bb] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <RotateCcw className="w-4 h-4 text-[#ff8f94] shrink-0" />
                            <div>
                              <span className="font-bold text-white">Return Recorded &amp; Refund Queued</span>
                              {activeOrder.return_reason && (
                                <span className="ml-2 text-white/80">· {activeOrder.return_reason}</span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-[#ff9ca0]">
                            Refund ETA: 5–7 business days
                          </span>
                        </div>
                      )}

                      {activeOrder.late_shipment_flag && (
                        <div className="relative z-10 rounded-2xl bg-amber-500/12 border border-amber-400/45 px-4 py-3 text-xs text-amber-200 flex items-center gap-2.5">
                          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                          <span>Shipped over 7 days ago — escalate via Ask Brew Buddy or support@dailybrew.in</span>
                        </div>
                      )}

                      {/* Studio Ordered Items Showcase Pedestals */}
                      <div className="relative z-10 space-y-2.5">
                        <div className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#E6B84D] flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5" /> Ordered Items ({activeLines.length})
                        </div>
                        <div className="grid grid-cols-1 gap-2.5">
                          {activeLines.map((line) => (
                            <div
                              key={line.key}
                              className="group/item rounded-2xl bg-gradient-to-r from-[#131827]/95 via-[#0E121D]/95 to-black/90 border border-white/[0.11] hover:border-[#E6B84D]/50 p-3.5 flex flex-wrap items-center justify-between gap-3.5 transition-all"
                            >
                              <div className="flex items-center gap-4 min-w-0">
                                <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-b from-white/[0.08] to-black border border-white/15 p-2 flex items-center justify-center shrink-0 shadow-[0_12px_28px_rgba(0,0,0,0.65)]">
                                  <img
                                    src={line.itemPayload.image}
                                    alt={line.itemPayload.title}
                                    className="h-full w-auto object-contain group-hover/item:scale-105 transition-transform duration-200"
                                  />
                                  <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#E6B84D] to-[#f4cf72] text-[#050507] text-[10px] font-mono font-extrabold shadow">
                                    ×{line.qty}
                                  </span>
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[9px] font-mono uppercase text-[#E6B84D]">
                                      {line.itemPayload.category || 'Daily Brew'}
                                    </span>
                                    <span className="text-xs font-mono font-bold text-white/90">
                                      ₹{line.itemPayload.priceValue}/unit
                                    </span>
                                  </div>
                                  <div className="text-sm font-bold text-white leading-snug">
                                    {line.itemPayload.title}
                                  </div>
                                  <p className="text-[11px] text-[#D9D9D9]/70 line-clamp-1">
                                    {line.itemPayload.details || line.itemPayload.subtitle}
                                  </p>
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

                      {/* Additional Note + 2-Minute Edit Window */}
                      {(activeOrder.customer_note || activeCanModify) && (
                        <div className="relative z-10 rounded-2xl bg-black/50 border border-white/[0.09] p-3.5 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#E6B84D]">
                              <MessageSquare className="w-3.5 h-3.5" /> Order Instructions
                            </span>
                            {activeCanModify && editingNoteId !== activeOrder.order_id && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteId(activeOrder.order_id);
                                  setNoteDraft(activeOrder.customer_note || '');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[10px] font-semibold text-[#FDE68A] transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>
                                  {activeOrder.customer_note ? 'Edit Note' : 'Add Note'} ({formatMMSS(activeModRemainingSec)})
                                </span>
                              </button>
                            )}
                          </div>

                          {activeCanModify && editingNoteId === activeOrder.order_id ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                maxLength={300}
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                placeholder="e.g. Less ice, extra strong brew, ring bell once..."
                                className="flex-1 px-3 py-2 rounded-xl bg-black/75 border border-[#E6B84D]/50 text-xs text-white focus:outline-none"
                              />
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={savingNoteId === activeOrder.order_id}
                                  onClick={() => handleSaveOrderNote(activeOrder.order_id)}
                                  className="px-3.5 py-2 rounded-xl bg-[#E6B84D] hover:bg-[#f0c766] text-[#050507] text-xs font-bold"
                                >
                                  {savingNoteId === activeOrder.order_id ? 'Saving...' : 'Save Note'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteId('')}
                                  className="px-3 py-2 rounded-xl bg-white/[0.06] text-xs text-white/75 hover:text-white"
                                >
                                  Close
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-white/85">
                              {activeOrder.customer_note?.trim()
                                ? activeOrder.customer_note
                                : 'No extra instructions added — editable within 2 minutes of ordering.'}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Dashed Boarding-Pass Logistics & Billing Split */}
                      <div className="relative z-10 rounded-2xl bg-black/55 border border-dashed border-white/15 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-2 md:pr-4 md:border-r md:border-dashed md:border-white/12">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-[#E6B84D] flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" /> Logistics &amp; Destination
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45">Courier</span>
                            <span className="font-medium text-white">{activeOrder.courier || 'Assigning Courier'}</span>
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45">AWB</span>
                            {activeOrder.awb ? (
                              <button
                                type="button"
                                onClick={() => handleCopy('AWB', activeOrder.awb)}
                                className="inline-flex items-center gap-1 font-mono text-[#E6B84D] hover:underline"
                              >
                                {activeOrder.awb} <Copy className="w-3 h-3" />
                              </button>
                            ) : (
                              <span className="text-white/45">Pending dispatch</span>
                            )}
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45">Pincode</span>
                            <span className="font-mono text-white">{activeOrder.pincode || '560001'}</span>
                          </div>
                          {activeOrder.delivery_address && (
                            <div className="text-[11px] text-white/70 pt-1 leading-relaxed">
                              <span className="text-white/45">Address: </span>
                              {activeOrder.delivery_address}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-[#E6B84D] flex items-center gap-1.5">
                            <Receipt className="w-3.5 h-3.5" /> Billing Summary
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45 inline-flex items-center gap-1">
                              <CreditCard className="w-3 h-3" /> Payment
                            </span>
                            <span className="font-mono text-white">{activeOrder.payment_method || 'Cash on Delivery'}</span>
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45">Items Subtotal</span>
                            <span>₹{activeSubtotal.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between gap-2 text-white/75">
                            <span className="text-white/45">Cold-Chain Shipping</span>
                            <span>{activeShipping === 0 ? 'FREE' : `₹${activeShipping}`}</span>
                          </div>
                          <div className="flex justify-between gap-2 pt-2 border-t border-white/10 font-bold text-white">
                            <span>Total Settled</span>
                            <span className="text-[#E6B84D]">₹{Number(activeOrder.total).toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Guidance Note */}
                      <div className="relative z-10 rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-2.5 text-[11px] text-white/75">
                        <strong className="text-[#E6B84D]">Status Note:</strong> {getStatusGuidance(activeOrder)}
                      </div>

                      {/* Spotlight Action Bar */}
                      <div className="relative z-10 pt-2 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {activeOrder.status === 'packed' && (
                            <button
                              type="button"
                              disabled={shippingId === activeOrder.order_id}
                              onClick={() => handleShipOrder(activeOrder.order_id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#E6B84D] to-[#f4cf72] hover:brightness-105 text-[#050507] text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-all shadow-[0_6px_20px_rgba(230,184,77,0.3)]"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>
                                {shippingId === activeOrder.order_id ? 'Dispatching...' : 'Dispatch / Mark Shipped'}
                              </span>
                            </button>
                          )}

                          {activeOrder.status === 'shipped' && (
                            <button
                              type="button"
                              disabled={deliveringId === activeOrder.order_id}
                              onClick={() => handleDeliverOrder(activeOrder.order_id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-105 text-[#050507] text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-all shadow-[0_6px_20px_rgba(16,185,129,0.3)]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {deliveringId === activeOrder.order_id ? 'Confirming...' : 'Mark Delivered'}
                              </span>
                            </button>
                          )}

                          {activeOrder.status === 'delivered' && (
                            <button
                              type="button"
                              onClick={() => {
                                if (returningId === activeOrder.order_id) {
                                  setReturningId('');
                                } else {
                                  setReturningId(activeOrder.order_id);
                                  setReturnReason(RETURN_REASONS[0]);
                                  setReturnCustomReason('');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DF020B]/15 hover:bg-[#DF020B]/28 border border-[#DF020B]/50 text-xs font-bold text-[#ff9ca0] transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{returningId === activeOrder.order_id ? 'Close Return Form' : 'Request Return'}</span>
                            </button>
                          )}

                          {activeCanModify && (
                            <button
                              type="button"
                              disabled={cancellingId === activeOrder.order_id}
                              onClick={() => handleCancelOrder(activeOrder.order_id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DF020B]/15 hover:bg-[#DF020B]/28 border border-[#DF020B]/50 text-xs font-semibold text-[#ff9ca0] disabled:opacity-50 transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>
                                {cancellingId === activeOrder.order_id
                                  ? 'Cancelling...'
                                  : `Cancel (${formatMMSS(activeModRemainingSec)})`}
                              </span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenChat && onOpenChat(`Where is order ${activeOrder.order_id}?`)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-[#E6B84D]/15 border border-white/15 hover:border-[#E6B84D]/50 text-xs font-semibold text-[#E6B84D] transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Ask Brew Buddy</span>
                        </button>
                      </div>

                      {/* Inline Return Request Card */}
                      {activeOrder.status === 'delivered' && returningId === activeOrder.order_id && (
                        <div className="relative z-10 rounded-2xl bg-[#160A0F] border border-[#DF020B]/45 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono uppercase tracking-wider text-[#ff9ca0] flex items-center gap-1.5">
                              <RotateCcw className="w-3.5 h-3.5" /> Return Request · {activeOrder.order_id}
                            </span>
                            <span className="text-[10px] font-mono text-white/50">Refund within 5–7 business days</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {RETURN_REASONS.map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setReturnReason(r)}
                                className={`px-3 py-1 rounded-full border text-[11px] transition-colors ${
                                  returnReason === r
                                    ? 'bg-[#DF020B] border-[#DF020B] text-white font-semibold'
                                    : 'bg-white/[0.04] border-white/15 text-[#D9D9D9]/80 hover:text-white'
                                }`}
                              >
                                {r}
                              </button>
                            ))}
                          </div>
                          {returnReason === 'Other' && (
                            <input
                              type="text"
                              maxLength={240}
                              value={returnCustomReason}
                              onChange={(e) => setReturnCustomReason(e.target.value)}
                              placeholder="Describe what happened with your delivery..."
                              className="w-full px-3.5 py-2 rounded-xl bg-black/70 border border-[#DF020B]/45 text-xs text-white focus:outline-none"
                            />
                          )}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={submittingReturnId === activeOrder.order_id}
                              onClick={() => handleReturnOrder(activeOrder.order_id)}
                              className="px-4 py-2 rounded-xl bg-[#DF020B] hover:bg-[#ef1a23] text-xs font-bold text-white disabled:opacity-50"
                            >
                              {submittingReturnId === activeOrder.order_id ? 'Submitting Return...' : 'Confirm Return Request'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setReturningId('')}
                              className="px-3 py-2 rounded-xl bg-white/[0.06] text-xs text-white/75 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              ) : null}
            </div>
          </div>
        )}

        {/* Timestamped Live Order Activity & Notices Dock */}
        <section className="rounded-[30px] bg-[#0A0C13]/90 backdrop-blur-2xl border border-white/[0.12] p-5 sm:p-6 shadow-[0_24px_75px_rgba(0,0,0,0.75)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowNoticesPanel((v) => !v)}
              className="flex items-center gap-3 text-left"
            >
              <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E6B84D]/25 to-[#DF020B]/15 border border-[#E6B84D]/45 flex items-center justify-center text-[#E6B84D] shadow-[0_0_20px_rgba(230,184,77,0.18)]">
                <Bell className="w-4.5 h-4.5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-condensed uppercase text-2xl text-white tracking-wider leading-none">
                    ORDER ACTIVITY &amp; NOTICES
                  </span>
                  {unreadNotices > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DF020B] text-[9.5px] font-mono font-bold text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      {unreadNotices} NEW
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-white/50 mt-0.5">
                  Click any order alert to inspect it live in the Spotlight Stage above
                </p>
              </div>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {showNoticesPanel && orderNotices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setNoticesUnreadOnly((v) => !v)}
                  className={`px-3.5 py-1.5 rounded-full border text-[10.5px] font-mono uppercase transition-colors ${
                    noticesUnreadOnly
                      ? 'bg-[#E6B84D] border-[#E6B84D] text-[#050507] font-bold'
                      : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/12 text-white/75'
                  }`}
                >
                  {noticesUnreadOnly ? `Unread (${unreadNotices})` : `All (${orderNotices.length})`}
                </button>
              )}
              {unreadNotices > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllNoticesRead}
                  className="px-3.5 py-1.5 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[10.5px] font-mono uppercase font-bold text-[#FDE68A] transition-colors"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowNoticesPanel((v) => !v)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] text-white/80"
              >
                <span>{showNoticesPanel ? 'Collapse' : `Show (${orderNotices.length})`}</span>
                {showNoticesPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {showNoticesPanel && (
            <div className="max-h-80 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pr-1">
              {(noticesUnreadOnly ? orderNotices.filter((n) => !n.is_read) : orderNotices).length === 0 ? (
                <div className="md:col-span-2 lg:col-span-3 rounded-2xl bg-white/[0.02] border border-white/[0.07] px-4 py-6 text-center text-xs text-white/55">
                  {noticesUnreadOnly
                    ? 'All caught up — zero unread notices right now.'
                    : 'No order notices recorded yet. Place, update, ship, deliver, or return an order to see live timestamped logs here.'}
                </div>
              ) : (
                (noticesUnreadOnly ? orderNotices.filter((n) => !n.is_read) : orderNotices).map((n) => {
                  const tpl = resolveNotificationTemplate(n);
                  const CatIcon = tpl.Icon;
                  const rel = formatRelativeTime(n.created_at);
                  const canJump = Boolean(n.order_id && orders.some((o) => o.order_id === n.order_id));

                  return (
                    <motion.button
                      key={n.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      onClick={() => {
                        if (canJump) {
                          setStatusFilter('all');
                          setSelectedOrderId(n.order_id);
                          window.scrollTo({ top: 140, behavior: 'smooth' });
                        }
                      }}
                      className={`group relative text-left overflow-hidden rounded-2xl ${tpl.shellBg} border p-3.5 pl-4 flex items-start gap-3 transition-all ${
                        n.is_read
                          ? 'border-white/[0.1] opacity-85 hover:opacity-100'
                          : `${tpl.border} ${tpl.glow}`
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{ background: tpl.meshStyle }}
                      />
                      <span
                        className={`relative z-10 mt-0.5 w-9 h-9 rounded-2xl bg-gradient-to-br ${tpl.iconRing} border flex items-center justify-center shrink-0`}
                      >
                        <CatIcon className="w-4 h-4" />
                      </span>
                      <div className="relative z-10 min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[8.5px] font-mono uppercase tracking-wider font-bold ${tpl.tagClass}`}
                            >
                              {tpl.tag}
                            </span>
                            {n.order_id && (
                              <span className="px-1.5 py-0.5 rounded-full bg-white/[0.1] border border-white/15 font-mono text-[9px] text-white">
                                {n.order_id}
                              </span>
                            )}
                          </div>
                          {!n.is_read && (
                            <span className={`w-2 h-2 rounded-full ${tpl.dotColor} shadow-[0_0_8px_currentColor]`} />
                          )}
                        </div>
                        <div className="text-xs font-bold text-white leading-snug">{n.title}</div>
                        <p className="text-[11px] text-[#E4E4E7]/85 leading-relaxed line-clamp-2">
                          {n.message}
                        </p>
                        <div className="flex items-center justify-between text-[9.5px] font-mono text-white/60 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 text-[#E6B84D]" />
                            {rel ? `${rel} · ` : ''}
                            {formatNoticeTimestamp(n.created_at)}
                          </span>
                          {canJump && (
                            <span className="inline-flex items-center gap-0.5 text-[#E6B84D] font-bold opacity-80 group-hover:opacity-100">
                              Open <ArrowUpRight className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
