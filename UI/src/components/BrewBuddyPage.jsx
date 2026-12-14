import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Database,
  Flame,
  History,
  MessageSquarePlus,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import SubpageHeader from './SubpageHeader';
import AddToCartControl from './AddToCartControl';
import { getMemberInitials } from './UserAccountMenu';
import {
  extractCatalogMatchesFromChat,
  parseOrderLineItems,
} from '../utils/catalogResolver';

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

const CURATED_DECK = [
  {
    category: 'CUPS & VESSELS',
    prompt: 'Tell me about your coffee cups and designer vessels with prices',
    accent: '#E6B84D',
    icon: Coffee,
  },
  {
    category: 'COFFEE LINEUP',
    prompt: 'How many coffees and beans do you have in total?',
    accent: '#DF020B',
    icon: Flame,
  },
  {
    category: 'LIVE ORDERS',
    prompt: 'Where is my latest order?',
    accent: '#10B981',
    icon: Database,
  },
  {
    category: 'TODAY & SLA',
    prompt: "What is today's date?",
    accent: '#38BDF8',
    icon: Calendar,
  },
];

const QUICK_CHIPS = [
  { label: 'Order Cold Brew', query: 'Order Classic Cold Brew 6-pack' },
  { label: 'Cup colors', query: 'What cup colors do you offer?' },
  { label: 'Cold brew prices', query: 'Cold brew prices' },
  { label: 'Cancel rules', query: 'Shipping & cancellation rules' },
  { label: 'My orders', query: 'Track my recent order' },
  { label: 'Espresso pick', query: 'Suggest a bold espresso roast' },
];

const AMBIENT_EMBERS = [
  { left: '14%', top: '22%', size: 6, delay: 0, dur: 6.5, color: '#E6B84D' },
  { left: '84%', top: '18%', size: 8, delay: 1.1, dur: 7.4, color: '#DF020B' },
  { left: '72%', top: '76%', size: 5, delay: 2.0, dur: 5.8, color: '#E6B84D' },
  { left: '24%', top: '74%', size: 7, delay: 0.7, dur: 7.0, color: '#38BDF8' },
  { left: '52%', top: '14%', size: 4, delay: 1.6, dur: 6.2, color: '#E6B84D' },
];

const LATTICE_NODES = [
  { cx: 30, cy: 30, color: '#E6B84D', delay: 0 },
  { cx: 60, cy: 20, color: '#38BDF8', delay: 0.15 },
  { cx: 90, cy: 30, color: '#DF020B', delay: 0.3 },
  { cx: 24, cy: 62, color: '#38BDF8', delay: 0.45 },
  { cx: 60, cy: 60, color: '#E6B84D', delay: 0.2 },
  { cx: 96, cy: 62, color: '#10B981', delay: 0.55 },
  { cx: 34, cy: 92, color: '#DF020B', delay: 0.35 },
  { cx: 60, cy: 100, color: '#E6B84D', delay: 0.5 },
  { cx: 86, cy: 92, color: '#38BDF8', delay: 0.1 },
];

/**
 * Unique animated geometric SVG telemetry & neural lattice emblem (zero cups).
 */
function AnimatedSignalCore({ compact = false }) {
  const sizeClass = compact ? 'w-20 h-20' : 'w-36 h-36';
  return (
    <div className={`relative flex items-center justify-center ${sizeClass}`}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 rounded-full border border-dashed border-[#E6B84D]/40"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-2.5 rounded-full border border-sky-400/35"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [0.92, 1.18, 0.92], opacity: [0.28, 0.55, 0.28] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-4 rounded-full blur-xl"
        style={{
          background:
            'radial-gradient(circle, rgba(230,184,77,0.45) 0%, rgba(56,189,248,0.28) 55%, transparent 80%)',
        }}
      />
      <svg viewBox="0 0 120 120" className="relative z-10 w-full h-full p-3">
        <motion.path
          d="M30,30 L60,20 L90,30 L96,62 L86,92 L60,100 L34,92 L24,62 Z"
          fill="rgba(12,15,24,0.65)"
          stroke="rgba(230,184,77,0.35)"
          strokeWidth="1.2"
          animate={{ opacity: [0.55, 0.95, 0.55] }}
          transition={{ duration: 2.8, repeat: Infinity }}
        />
        <line x1="30" y1="30" x2="60" y2="60" stroke="rgba(56,189,248,0.32)" strokeWidth="1" />
        <line x1="90" y1="30" x2="60" y2="60" stroke="rgba(223,2,11,0.35)" strokeWidth="1" />
        <line x1="24" y1="62" x2="96" y2="62" stroke="rgba(230,184,77,0.28)" strokeWidth="1" />
        <line x1="60" y1="20" x2="60" y2="100" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <line x1="34" y1="92" x2="60" y2="60" stroke="rgba(223,2,11,0.32)" strokeWidth="1" />
        <line x1="86" y1="92" x2="60" y2="60" stroke="rgba(16,185,129,0.35)" strokeWidth="1" />
        {LATTICE_NODES.map((node, i) => (
          <motion.circle
            key={i}
            cx={node.cx}
            cy={node.cy}
            r={i === 4 ? 5.5 : 3.4}
            fill={node.color}
            animate={{
              scale: [0.85, 1.35, 0.85],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{ duration: 1.9, repeat: Infinity, delay: node.delay }}
          />
        ))}
      </svg>
    </div>
  );
}

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
    const content = isBullet ? trimmed.slice(2) : line;
    const parts = content.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-[#E6B84D]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-2.5 pl-1 my-1">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E6B84D] shrink-0" />
          <span>{renderedParts}</span>
        </div>
      );
    }

    return (
      <div key={lineIdx} className={trimmed ? 'my-0.5' : 'h-2'}>
        {renderedParts}
      </div>
    );
  });
}

function getSessionPrefix(currentUser) {
  if (currentUser?.email) {
    return `user:${currentUser.email.toLowerCase()}`;
  }
  const key = 'db_chat_guest_prefix';
  try {
    let existing = window.localStorage.getItem(key) || '';
    if (!existing) {
      existing = `guest:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'guest:local';
  }
}

export default function BrewBuddyPage({
  currentUser = null,
  csrfToken = '',
  notifRefreshKey = 0,
  initialPrompt = '',
  cartItems = [],
  cartCount = 0,
  cartSubtotal = 0,
  onAddToCart,
  onUpdateQty,
  onOrderSaved,
  onOpenLogin,
  onPromptConsumed,
  onOpenProfile,
  onOpenOrders,
  onOpenBag,
  onBack,
  onLogout,
}) {
  const sessionPrefix = getSessionPrefix(currentUser);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(sessionPrefix);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [orderingKey, setOrderingKey] = useState('');
  const [placedOrderByMsg, setPlacedOrderByMsg] = useState({});
  const [toast, setToast] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const userInitials = currentUser ? getMemberInitials(currentUser) : 'U';

  const notify = (type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, type, title, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  };

  const refreshSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch(
        `/api/chat/sessions?prefix=${encodeURIComponent(sessionPrefix)}&limit=15`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        setSessions(Array.isArray(data?.sessions) ? data.sessions : []);
      }
    } catch {
      // ignore offline session list
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    refreshSessions();
  }, [sessionPrefix]);

  useEffect(() => {
    if (!currentUser) {
      setUserOrders([]);
      return;
    }
    let active = true;
    fetch('/api/v1/auth/my-orders', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.orders)) {
          setUserOrders(data.orders);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser?.email, notifRefreshKey]);

  const handlePlaceOrderFromChat = async (msgId, item, qty = 1) => {
    const busyKey = `${msgId}-${item.id}`;
    if (orderingKey) return;
    if (!currentUser) {
      notify('info', 'Log In to Order', 'Please sign in first so we can save your order & address.');
      onOpenLogin && onOpenLogin();
      return;
    }

    const defaultSaved =
      Array.isArray(currentUser.addresses) && currentUser.addresses.length > 0
        ? currentUser.addresses.find((a) => a.is_default) || currentUser.addresses[0]
        : null;
    const deliveryAddress = (defaultSaved?.address || currentUser.address || '').trim();
    const deliveryPin = (defaultSaved?.pincode || currentUser.pincode || '560001').trim();

    if (!deliveryAddress) {
      notify('info', 'Add Delivery Address', 'Save a delivery address in User Info or checkout via Bag.');
      onOpenProfile && onOpenProfile();
      return;
    }

    setOrderingKey(busyKey);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    const count = Math.max(1, Number(qty) || 1);
    const subtotal = (Number(item.priceValue) || 499) * count;
    const shipping = subtotal >= 499 ? 0 : 49;
    const total = subtotal + shipping;

    try {
      const res = await fetch('/api/v1/auth/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          items: `${item.title} x${count}`,
          total,
          pincode: deliveryPin,
          delivery_address: deliveryAddress,
          payment_method: 'Cash on Delivery',
          customer_note: 'Ordered directly via Brew Buddy Chat',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.order) {
        notify('error', 'Order Failed', data?.detail || 'Could not place order from Brew Buddy.');
        return;
      }
      setPlacedOrderByMsg((prev) => ({ ...prev, [msgId]: data.order }));
      setUserOrders((prev) => [data.order, ...prev.filter((o) => o.order_id !== data.order.order_id)]);
      onOrderSaved && onOrderSaved(data.order);
      notify(
        'success',
        `Order ${data.order.order_id} Placed`,
        `${item.title} ×${count} saved to PostgreSQL Order History.`
      );
    } catch {
      notify('error', 'Connection Error', 'Unable to place order right now.');
    } finally {
      setOrderingKey('');
    }
  };

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    fetch(`/api/chat/history?session_id=${encodeURIComponent(activeSessionId)}`, {
      credentials: 'include',
    })
      .then(async (res) => (res.ok ? res.json() : { messages: [] }))
      .then((data) => {
        if (!active) return;
        const rows = Array.isArray(data?.messages) ? data.messages : [];
        setMessages(
          rows.map((m) => ({
            id: m.id || `${m.role}-${m.created_at}`,
            role: m.role,
            content: m.content,
            model_used: m.model_used,
            created_at: m.created_at,
          }))
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [activeSessionId]);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onPromptConsumed && onPromptConsumed();
    }
  }, [initialPrompt, onPromptConsumed]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, sending]);

  const handleNewChat = () => {
    const freshId = `${sessionPrefix}:${Date.now().toString(36)}`;
    setActiveSessionId(freshId);
    setMessages([]);
    notify('info', 'Fresh Thread Started', 'New PostgreSQL Brew Buddy chat session is ready.');
  };

  const handleClearSession = async (targetSessionId = activeSessionId) => {
    try {
      const res = await fetch(
        `/api/chat/history?session_id=${encodeURIComponent(targetSessionId)}`,
        { method: 'DELETE', credentials: 'include' }
      );
      if (res.ok) {
        if (targetSessionId === activeSessionId) setMessages([]);
        await refreshSessions();
        notify('success', 'Conversation Cleared', 'Chat history for this thread was removed.');
      }
    } catch {
      notify('error', 'Clear Failed', 'Could not clear session history right now.');
    }
  };

  const sendQuestion = async (rawText) => {
    const question = (rawText ?? input).trim();
    if (!question || sending) return;
    setInput('');

    const optimisticUser = {
      id: `local-u-${Date.now()}`,
      role: 'user',
      content: question,
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          session_id: activeSessionId,
          question,
          customer_phone: currentUser?.phone_e164 || null,
          customer_email: currentUser?.email || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.answer) {
        notify('error', 'Brew Buddy Unavailable', data?.detail || 'Brew Buddy could not respond right now.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `local-a-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          promptText: question,
          model_used: data.model_used,
          preferred_tier: data.preferred_tier,
          sources_used: data.sources_used,
        },
      ]);
      refreshSessions();
    } catch {
      notify('error', 'Backend Offline', 'Unable to reach Brew Buddy API on port 8000.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuestion();
    }
  };

  const todayDisplay = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-x-clip flex flex-col">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      {/* Warm Roastery Fluid Shader & Animated Ambient Auras */}
      <FluidShaderBackground className="fixed inset-0 z-0 pointer-events-none" variant="crimson" showBeans={false} intensity={0.85} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-45" />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [0.16, 0.25, 0.16] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed -top-24 right-1/4 w-[620px] h-[620px] rounded-full blur-[180px] z-0"
        style={{ background: 'radial-gradient(circle, #E6B84D 0%, #DF020B 48%, transparent 72%)' }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1.08, 0.96, 1.08], opacity: [0.12, 0.2, 0.12] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed -bottom-32 left-1/4 w-[520px] h-[520px] rounded-full blur-[170px] z-0"
        style={{ background: 'radial-gradient(circle, #DF020B 0%, #38BDF8 55%, transparent 78%)' }}
      />

      {/* Floating Subtle Aroma Light Particles */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {AMBIENT_EMBERS.map((orb, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0.2, y: 0 }}
            animate={{
              opacity: [0.15, 0.65, 0.15],
              y: [-16, 16, -16],
              x: [-8, 8, -8],
            }}
            transition={{
              duration: orb.dur,
              delay: orb.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute rounded-full blur-[1px]"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              backgroundColor: orb.color,
              boxShadow: `0 0 18px ${orb.color}`,
            }}
          />
        ))}
      </div>

      {/* Unified Floating Subpage Header */}
      <div className="relative z-30 w-full px-3 sm:px-6 pt-3">
        <SubpageHeader
          activePage="chat"
          user={currentUser}
          csrfToken={csrfToken}
          notifRefreshKey={notifRefreshKey}
          cartCount={cartCount}
          cartSubtotal={cartSubtotal}
          maxWidthClass="max-w-[1480px]"
          onBack={onBack}
          onOpenProfile={onOpenProfile}
          onOpenOrders={onOpenOrders}
          onOpenBag={onOpenBag}
          onOpenChat={() => {}}
          onLogout={onLogout}
          leftSlot={
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle history rail"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 text-xs text-white/80 transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-3.5 h-3.5 text-[#E6B84D]" />
              ) : (
                <PanelLeftOpen className="w-3.5 h-3.5 text-[#E6B84D]" />
              )}
              <span>{sidebarOpen ? 'Hide Threads' : 'Show Threads'}</span>
            </button>
          }
          rightSlot={
            <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-mono text-[#E6B84D]">
              <Calendar className="w-3 h-3" /> {todayDisplay}
            </span>
          }
        />
      </div>

      {/* Main Split Studio */}
      <div className="relative z-20 max-w-[1480px] mx-auto w-full flex-1 flex flex-col lg:flex-row gap-5 p-4 sm:p-6 min-h-0">
        {/* Sleek Animated Left Thread History Rail */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ opacity: 0, x: -16, width: 0 }}
              animate={{ opacity: 1, x: 0, width: 310 }}
              exit={{ opacity: 0, x: -16, width: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="hidden lg:flex flex-col shrink-0 rounded-3xl bg-[#0A0B11]/86 backdrop-blur-2xl border border-white/[0.11] p-5 overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.7)]"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#E6B84D]" />
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E6B84D]">
                    Saved Threads
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleNewChat}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#E6B84D] to-[#D99B26] hover:from-[#f3ca68] hover:to-[#E6B84D] text-[11px] font-bold uppercase text-[#050507] shadow-[0_6px_18px_rgba(230,184,77,0.28)] transition-all"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>New</span>
                </motion.button>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 min-h-0">
                {loadingSessions ? (
                  <div className="space-y-2.5 py-2">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="relative overflow-hidden h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06] p-3 space-y-2"
                      >
                        <motion.span
                          aria-hidden="true"
                          animate={{ x: ['-100%', '200%'] }}
                          transition={{ duration: 1.5, repeat: Infinity, delay: n * 0.15 }}
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent"
                        />
                        <div className="h-2 w-20 rounded-full bg-white/10" />
                        <div className="h-2.5 w-40 rounded-full bg-white/[0.08]" />
                      </div>
                    ))}
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-black/35 p-4 text-xs text-[#D9D9D9]/60 leading-relaxed">
                    No saved threads yet. Start asking about coffee cups, beans, or your orders!
                  </div>
                ) : (
                  sessions.map((s, idx) => {
                    const isActive = s.session_id === activeSessionId;
                    return (
                      <motion.div
                        key={s.session_id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.04, 0.24) }}
                        whileHover={{ x: 2 }}
                        onClick={() => setActiveSessionId(s.session_id)}
                        className={`group rounded-2xl border p-3 cursor-pointer transition-all flex items-start justify-between gap-2 ${
                          isActive
                            ? 'bg-gradient-to-r from-[#E6B84D]/14 to-[#E6B84D]/[0.04] border-[#E6B84D]/55 shadow-[0_8px_24px_rgba(230,184,77,0.14)]'
                            : 'bg-white/[0.02] border-white/[0.08] hover:border-white/25 hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-[10px] font-mono text-[#E6B84D]">
                            <span>{s.message_count} msgs</span>
                            <span className="text-white/40">{String(s.last_at).slice(11, 16)}</span>
                          </div>
                          <p className="mt-1 text-xs text-white/90 truncate">{s.preview}</p>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete thread"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearSession(s.session_id);
                          }}
                          className="p-1.5 rounded-full text-white/35 hover:text-[#ff6b72] hover:bg-white/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-white/55">
                <span className="truncate">{currentUser ? currentUser.email : 'Guest Preview'}</span>
                <span className="inline-flex items-center gap-1 text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Synced
                </span>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Animated Conversation Stage */}
        <section className="relative flex-1 flex flex-col justify-between rounded-3xl bg-[#0A0B11]/84 backdrop-blur-2xl border border-white/[0.13] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.86),inset_0_1px_0_rgba(255,255,255,0.08)] min-h-[76svh]">
          {/* Animated Top Specular Beam */}
          <motion.div
            aria-hidden="true"
            animate={{ x: ['-40%', '140%'] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/3 bg-gradient-to-r from-transparent via-[#E6B84D]/80 to-transparent"
          />

          {/* Top Bar inside Chat Panel */}
          <div className="px-5 sm:px-8 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-black/35">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-2xl bg-gradient-to-br from-[#38BDF8] to-[#E6B84D] p-[1px] shrink-0">
                <div className="w-full h-full rounded-[15px] bg-[#0B0C12] flex items-center justify-center">
                  <Bot className="w-4 h-4 text-[#E6B84D]" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B0C12] shadow-[0_0_8px_#10B981]" />
              </div>
              <div>
                <div className="font-condensed uppercase text-lg tracking-wide text-white flex items-center gap-2 leading-none">
                  <span>BREW BUDDY AI</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/35 text-[9px] font-mono text-[#E6B84D]">
                    LIVE RAG + SQL
                  </span>
                </div>
                <p className="text-[11px] text-[#D9D9D9]/65 mt-0.5">
                  Coffee cups, roasts, live order tracking &amp; instant answers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-[11px] font-semibold text-white"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#E6B84D]" /> New Chat
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearSession(activeSessionId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-[#DF020B]/20 border border-white/12 hover:border-[#DF020B]/40 text-[11px] text-[#D9D9D9] hover:text-white transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Thread</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Message Viewport */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-10 py-6 space-y-5 max-h-[60svh]">
            {loadingHistory ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl mx-auto py-8 space-y-6"
              >
                {/* Unique Animated Lattice Studio Loader (No Cups) */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#131622]/90 to-[#0B0D14]/95 border border-white/[0.12] p-6 sm:p-8 flex flex-col items-center text-center gap-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                  <motion.div
                    aria-hidden="true"
                    animate={{ x: ['-100%', '220%'] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent"
                  />
                  <AnimatedSignalCore compact />
                  <div className="space-y-1.5 relative z-10">
                    <div className="font-condensed uppercase text-2xl tracking-wide text-white">
                      SYNCHRONIZING BREW MEMORY
                    </div>
                    <p className="text-xs font-mono text-[#E6B84D]/85">
                      Indexing chat history, vessel specs &amp; live SQL telemetry...
                    </p>
                  </div>
                  <div className="w-56 h-1.5 rounded-full bg-white/[0.08] overflow-hidden relative z-10">
                    <motion.div
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#DF020B] via-[#E6B84D] to-sky-400"
                    />
                  </div>
                </div>

                {/* Shimmering Skeleton Bubbles */}
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <div className="relative overflow-hidden w-64 sm:w-80 h-16 rounded-3xl rounded-br-md bg-[#1D1710]/85 border border-[#E6B84D]/25 p-4 space-y-2">
                      <motion.span
                        animate={{ x: ['-100%', '220%'] }}
                        transition={{ duration: 1.4, repeat: Infinity }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#E6B84D]/12 to-transparent"
                      />
                      <div className="h-2.5 w-20 rounded-full bg-[#E6B84D]/20" />
                      <div className="h-3 w-48 rounded-full bg-white/10" />
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="relative overflow-hidden w-full max-w-xl h-24 rounded-3xl rounded-bl-md bg-[#121622]/85 border border-white/[0.1] p-4 space-y-2.5">
                      <motion.span
                        animate={{ x: ['-100%', '220%'] }}
                        transition={{ duration: 1.4, repeat: Infinity, delay: 0.25 }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-400/12 to-transparent"
                      />
                      <div className="h-2.5 w-28 rounded-full bg-sky-400/20" />
                      <div className="h-3 w-11/12 rounded-full bg-white/10" />
                      <div className="h-3 w-3/4 rounded-full bg-white/[0.07]" />
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : messages.length === 0 ? (
              <div className="max-w-3xl mx-auto my-2 sm:my-6 space-y-8">
                {/* Unique Animated Geometric Neural Hero Emblem (No Cups) */}
                <div className="flex flex-col items-center text-center space-y-4">
                  <AnimatedSignalCore />

                  <motion.h1
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="font-hero-display uppercase text-3xl sm:text-5xl text-white leading-none"
                  >
                    YOUR DAILY BREW{' '}
                    <span className="font-hero-serif italic lowercase text-[#E6B84D] font-normal">
                      coffee assistant.
                    </span>
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                    className="text-sm text-[#D9D9D9]/72 max-w-xl leading-relaxed"
                  >
                    Ask anything about our 14 designer coffee cups, 5 bespoke sleeves, cold brews,
                    roasted beans, today&apos;s date, or live order tracking.
                  </motion.p>
                </div>

                {/* Staggered Spotlight Prompt Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {CURATED_DECK.map((card, idx) => {
                    const CardIcon = card.icon;
                    return (
                      <motion.button
                        key={card.category}
                        type="button"
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.1 + idx * 0.06 }}
                        whileHover={{ y: -4, scale: 1.015 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => sendQuestion(card.prompt)}
                        className="group relative overflow-hidden text-left rounded-2xl bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-black/40 hover:from-[#E6B84D]/14 hover:to-[#DF020B]/12 border border-white/12 hover:border-[#E6B84D]/55 p-4 transition-colors flex items-start justify-between gap-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full opacity-75 group-hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: card.accent }}
                        />
                        <div className="pl-2">
                          <span
                            className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] font-bold"
                            style={{ color: card.accent }}
                          >
                            <CardIcon className="w-3 h-3" />
                            {card.category}
                          </span>
                          <p className="mt-1.5 text-xs sm:text-sm font-medium text-white group-hover:text-[#E6B84D] transition-colors">
                            {card.prompt}
                          </p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-[#E6B84D] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-5">
                <AnimatePresence initial={false}>
                  {messages.map((m, msgIdx) => {
                    const prevUserText =
                      m.promptText ||
                      (msgIdx > 0 && messages[msgIdx - 1]?.role === 'user'
                        ? messages[msgIdx - 1].content
                        : '');
                    const chatMatches =
                      m.role === 'assistant'
                        ? extractCatalogMatchesFromChat(prevUserText, m.content)
                        : { isOrderIntent: false, requestedQty: 1, products: [], orderIds: [] };
                    const chatPlacedOrder = m.role === 'assistant' ? placedOrderByMsg[m.id] : null;
                    const mentionedOrders =
                      m.role === 'assistant' && chatMatches.orderIds.length > 0
                        ? userOrders.filter((o) =>
                            chatMatches.orderIds.includes(String(o.order_id || '').toUpperCase())
                          )
                        : [];
                    const cardOrders = [
                      ...(chatPlacedOrder ? [chatPlacedOrder] : []),
                      ...mentionedOrders.filter(
                        (o) => !chatPlacedOrder || o.order_id !== chatPlacedOrder.order_id
                      ),
                    ];

                    return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 14, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      {m.role === 'user' ? (
                        <div className="max-w-xl rounded-3xl rounded-br-md bg-gradient-to-br from-[#231A11]/96 via-[#17120D]/97 to-[#100D0A]/98 border border-[#E6B84D]/45 border-r-2 border-r-[#E6B84D] px-5 py-3.5 text-sm text-[#FBF7EF] shadow-[0_14px_38px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(230,184,77,0.28)]">
                          <div className="flex items-center justify-between gap-4 text-[10px] uppercase tracking-widest text-[#F0D284] mb-1.5">
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#E6B84D] to-[#DF020B] text-[#050507] text-[8px] font-extrabold flex items-center justify-center">
                                {userInitials}
                              </span>
                              <span>{currentUser?.full_name || 'You'}</span>
                            </span>
                            {m.created_at && (
                              <span className="font-mono text-[#E6B84D]/65 text-[9px]">
                                {String(m.created_at).slice(11, 16)}
                              </span>
                            )}
                          </div>
                          <p className="leading-relaxed text-[#FAF5EB] whitespace-pre-wrap">{m.content}</p>
                        </div>
                      ) : (
                        <div className="group relative w-full max-w-2xl rounded-3xl rounded-bl-md bg-gradient-to-br from-[#121623]/96 via-[#0E111A]/96 to-[#090B11]/98 border border-white/[0.12] border-l-2 border-l-sky-400/80 px-5 py-4 text-sm text-[#F4F4F5] shadow-[0_18px_45px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-[#D9D9D9]/65">
                            <span className="inline-flex items-center gap-2 font-semibold text-sky-300">
                              <span className="w-5 h-5 rounded-full bg-sky-500/15 border border-sky-400/40 flex items-center justify-center">
                                <Bot className="w-3 h-3 text-sky-300" />
                              </span>
                              <span>Brew Buddy AI</span>
                            </span>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.9 }}
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(m.content || '');
                                  setCopiedId(m.id);
                                  setTimeout(() => setCopiedId(null), 1600);
                                } catch {
                                  // ignore clipboard permissions
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] hover:text-[#E6B84D] transition-colors"
                            >
                              {copiedId === m.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </motion.button>
                          </div>

                          <div className="leading-relaxed">{renderFormattedText(m.content)}</div>

                          {/* Matched Products / Chat Ordering Cards with Item Images & Details */}
                          {chatMatches.products.length > 0 && (
                            <div className="pt-2 space-y-2.5">
                              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#E6B84D]">
                                <span className="inline-flex items-center gap-1.5">
                                  <ShoppingBag className="w-3 h-3" />
                                  {chatMatches.isOrderIntent
                                    ? `Ready to Order (${chatMatches.requestedQty}x qty)`
                                    : 'Featured Daily Brew Items'}
                                </span>
                                <span className="text-white/45">Click Order Now or Add to Bag</span>
                              </div>
                              <div className="grid grid-cols-1 gap-2.5">
                                {chatMatches.products.map((item) => {
                                  const cartPayload = {
                                    id: item.id,
                                    variantKey: `${item.id}::${item.title}`,
                                    title: item.title,
                                    subtitle: item.subtitle,
                                    priceValue: item.priceValue,
                                    image: item.image,
                                  };
                                  const busyOrder = orderingKey === `${m.id}-${item.id}`;
                                  return (
                                    <div
                                      key={item.id}
                                      className="rounded-2xl bg-black/55 border border-white/[0.12] hover:border-[#E6B84D]/55 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors"
                                    >
                                      <div className="flex items-start gap-3.5 min-w-0">
                                        <div className="w-16 h-16 rounded-2xl bg-[#0B0D14] border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                                          <img
                                            src={item.image}
                                            alt={item.title}
                                            className="h-full w-auto object-contain"
                                          />
                                        </div>
                                        <div className="min-w-0 space-y-1">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="px-2 py-0.5 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/35 text-[9px] font-mono uppercase text-[#E6B84D]">
                                              {item.category}
                                            </span>
                                            <span className="font-condensed text-lg text-[#E6B84D] leading-none">
                                              {item.priceLabel}
                                            </span>
                                          </div>
                                          <div className="text-xs font-bold text-white leading-snug">
                                            {item.title}
                                          </div>
                                          <p className="text-[11px] text-[#D9D9D9]/75 leading-relaxed line-clamp-2">
                                            {item.details || item.subtitle}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        {onAddToCart && (
                                          <AddToCartControl
                                            item={cartPayload}
                                            cartItems={cartItems}
                                            onAddToCart={onAddToCart}
                                            onUpdateQty={onUpdateQty}
                                            label="ADD TO BAG"
                                            variant="dark"
                                          />
                                        )}
                                        <button
                                          type="button"
                                          disabled={Boolean(orderingKey)}
                                          onClick={() =>
                                            handlePlaceOrderFromChat(m.id, item, chatMatches.requestedQty)
                                          }
                                          className="px-3.5 py-2 rounded-full bg-[#E6B84D] hover:bg-[#f2c864] text-[#050507] text-[10px] font-bold uppercase tracking-wider disabled:opacity-50 transition-colors"
                                        >
                                          {busyOrder
                                            ? 'Placing...'
                                            : `Order ${chatMatches.requestedQty > 1 ? `${chatMatches.requestedQty}×` : 'Now'}`}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Placed or Mentioned Order Cards with Ordered Item Images & Details */}
                          {cardOrders.length > 0 && (
                            <div className="pt-2 space-y-2.5">
                              {cardOrders.map((ord) => {
                                const ordLines = parseOrderLineItems(ord);
                                return (
                                  <div
                                    key={ord.order_id}
                                    className="rounded-2xl bg-gradient-to-br from-emerald-500/[0.12] via-[#101420] to-black/80 border border-emerald-400/40 p-3.5 space-y-2.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                        <span className="font-mono text-xs font-bold text-white">
                                          Order {ord.order_id}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-[#E6B84D]/20 border border-[#E6B84D]/40 text-[9px] font-mono uppercase text-[#E6B84D]">
                                          {ord.status}
                                        </span>
                                      </div>
                                      <span className="font-condensed text-xl text-[#E6B84D]">
                                        ₹{Number(ord.total).toLocaleString('en-IN')}
                                      </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                      {ordLines.map((line) => (
                                        <div
                                          key={line.key}
                                          className="flex items-center gap-2.5 rounded-xl bg-black/55 border border-white/12 px-2.5 py-2 pr-3"
                                        >
                                          <div className="relative w-12 h-12 rounded-xl bg-black/80 border border-white/10 p-1 flex items-center justify-center shrink-0">
                                            <img
                                              src={line.itemPayload.image}
                                              alt={line.itemPayload.title}
                                              className="h-full w-auto object-contain"
                                            />
                                            <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#E6B84D] text-[#050507] text-[9px] font-mono font-bold leading-none">
                                              ×{line.qty}
                                            </span>
                                          </div>
                                          <div className="min-w-0">
                                            <div className="text-[11px] font-bold text-white truncate max-w-[190px]">
                                              {line.itemPayload.title}
                                            </div>
                                            <div className="text-[10px] text-[#D9D9D9]/70 truncate max-w-[190px]">
                                              {line.itemPayload.subtitle || `₹${line.itemPayload.priceValue}`}
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-white/65 pt-1 border-t border-white/10">
                                      <span className="inline-flex items-center gap-1.5">
                                        <Truck className="w-3 h-3 text-[#E6B84D]" />
                                        {ord.courier || 'Preparing Dispatch'}
                                        {ord.awb ? ` · AWB ${ord.awb}` : ''}
                                      </span>
                                      {onOpenOrders && (
                                        <button
                                          type="button"
                                          onClick={onOpenOrders}
                                          className="text-[#E6B84D] hover:underline font-semibold"
                                        >
                                          View in Order History →
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {(m.sources_used || m.model_used) && (
                            <div className="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#D9D9D9]/65">
                              {m.model_used && (
                                <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80">
                                  {m.model_used}
                                </span>
                              )}
                              {m.sources_used?.store_sql && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300">
                                  <Zap className="w-2.5 h-2.5" /> Cups &amp; Orders SQL
                                </span>
                              )}
                              {m.sources_used?.kb_ids?.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/30 text-[#E6B84D]">
                                  KB: {m.sources_used.kb_ids.join(', ')}
                                </span>
                              )}
                              {(m.sources_used?.recent_history_turns > 0 ||
                                m.sources_used?.rag_history_turns > 0) && (
                                <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/25 text-sky-300">
                                  Memory: {m.sources_used.recent_history_turns}+{m.sources_used.rag_history_turns}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Animated Assistant Thinking Card */}
            <AnimatePresence>
              {sending && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="max-w-4xl mx-auto"
                >
                  <div className="relative overflow-hidden w-full max-w-xl rounded-3xl rounded-bl-md bg-gradient-to-br from-[#131826]/95 to-[#0B0D14]/96 border border-sky-400/35 border-l-2 border-l-[#E6B84D] p-4 sm:p-5 space-y-3 shadow-[0_18px_45px_rgba(0,0,0,0.58)]">
                    <motion.span
                      aria-hidden="true"
                      animate={{ x: ['-100%', '220%'] }}
                      transition={{ duration: 1.45, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#E6B84D]/12 to-transparent"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="relative w-6 h-6 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/45 flex items-center justify-center">
                          <motion.span
                            animate={{ scale: [1, 1.65, 1], opacity: [0.6, 0, 0.6] }}
                            transition={{ duration: 1.3, repeat: Infinity }}
                            className="absolute inset-0 rounded-full bg-[#E6B84D]"
                          />
                          <Bot className="w-3.5 h-3.5 text-[#E6B84D]" />
                        </span>
                        <span className="text-xs font-semibold text-[#E6B84D]">
                          Analyzing Catalog, Orders &amp; Thread Memory...
                        </span>
                      </div>
                      <span className="flex items-end gap-1 h-4">
                        {[0, 0.12, 0.24, 0.36, 0.48].map((delay, idx) => (
                          <motion.span
                            key={idx}
                            animate={{ height: ['28%', '100%', '28%'] }}
                            transition={{ duration: 0.7, repeat: Infinity, delay }}
                            className="w-1 rounded-full bg-gradient-to-t from-[#DF020B] via-[#E6B84D] to-sky-400"
                          />
                        ))}
                      </span>
                    </div>
                    <div className="relative z-10 space-y-2 pt-1">
                      <div className="h-2.5 w-11/12 rounded-full bg-white/[0.08] animate-pulse" />
                      <div className="h-2.5 w-3/4 rounded-full bg-white/[0.05] animate-pulse" />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Old-Style Clean Single-Row Chat Bar with Refined Professional Colors */}
          <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 border-t border-white/[0.08] bg-black/50 space-y-2.5">
            <div className="max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-[#E6B84D]/75 shrink-0 pr-1">
                <Sparkles className="w-3 h-3" /> Quick:
              </span>
              {QUICK_CHIPS.map((chip) => (
                <motion.button
                  key={chip.label}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={sending}
                  onClick={() => sendQuestion(chip.query)}
                  className="shrink-0 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] hover:border-[#E6B84D]/45 text-[11px] font-medium text-[#D4D4D8] hover:text-white transition-colors disabled:opacity-45"
                >
                  {chip.label}
                </motion.button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion();
              }}
              className={`max-w-4xl mx-auto flex items-center gap-2 rounded-full bg-[#0B0D14]/95 border p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-200 ${
                inputFocused
                  ? 'border-[#E6B84D]/70 ring-2 ring-[#E6B84D]/15 bg-[#0E111B]'
                  : 'border-white/[0.14] hover:border-white/25'
              }`}
            >
              <span
                aria-hidden="true"
                className="hidden sm:flex w-8 h-8 rounded-full bg-white/[0.04] border border-white/10 items-center justify-center shrink-0 ml-0.5"
              >
                <Bot className={`w-4 h-4 transition-colors ${inputFocused ? 'text-[#E6B84D]' : 'text-white/60'}`} />
              </span>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                onKeyDown={handleKeyDown}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about our coffee cups, vessel colors, beans, today's date, or your orders..."
                className="flex-1 bg-transparent px-3 sm:px-2 py-2.5 text-sm text-[#FAF7F0] placeholder:text-white/38 focus:outline-none"
              />

              {input && (
                <button
                  type="button"
                  aria-label="Clear message input"
                  onClick={() => {
                    setInput('');
                    inputRef.current?.focus();
                  }}
                  className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] flex items-center justify-center text-white/60 hover:text-white transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <motion.button
                type="submit"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                disabled={sending || !input.trim()}
                aria-label="Send message to Brew Buddy"
                className="group px-5 py-2.5 rounded-full bg-[#E6B84D] hover:bg-[#f0c766] disabled:bg-white/10 disabled:text-white/35 text-xs font-extrabold uppercase tracking-wider text-[#050507] inline-flex items-center gap-2 transition-all shrink-0 shadow-[0_6px_18px_rgba(230,184,77,0.22)] disabled:shadow-none"
              >
                <span>Ask Buddy</span>
                <Send className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
