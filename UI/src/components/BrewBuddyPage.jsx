import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  Calendar,
  Check,
  Coffee,
  Copy,
  Database,
  Flame,
  History,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Sparkles,
  Trash2,
  User,
  Zap,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import SubpageHeader from './SubpageHeader';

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
  'What cup colors do you offer?',
  'Cold brew prices',
  'Shipping & cancellation rules',
  'Track my recent order',
  'Suggest a bold espresso roast',
];

const AMBIENT_EMBERS = [
  { left: '14%', top: '22%', size: 6, delay: 0, dur: 6.5, color: '#E6B84D' },
  { left: '84%', top: '18%', size: 8, delay: 1.1, dur: 7.4, color: '#DF020B' },
  { left: '72%', top: '76%', size: 5, delay: 2.0, dur: 5.8, color: '#E6B84D' },
  { left: '24%', top: '74%', size: 7, delay: 0.7, dur: 7.0, color: '#38BDF8' },
  { left: '52%', top: '14%', size: 4, delay: 1.6, dur: 6.2, color: '#E6B84D' },
];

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
  initialPrompt = '',
  cartCount = 0,
  cartSubtotal = 0,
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
  const [toast, setToast] = useState(null);
  const scrollRef = useRef(null);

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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#DF020B] to-[#b80209] hover:from-[#ff1f29] hover:to-[#DF020B] text-[11px] font-bold uppercase text-white shadow-[0_6px_18px_rgba(223,2,11,0.35)] transition-all"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>New</span>
                </motion.button>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 min-h-0">
                {loadingSessions ? (
                  <div className="space-y-2 py-2">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-14 rounded-2xl bg-white/[0.04] animate-pulse border border-white/[0.05]"
                      />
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
                            ? 'bg-gradient-to-r from-[#E6B84D]/15 to-[#DF020B]/10 border-[#E6B84D]/55 shadow-[0_8px_24px_rgba(230,184,77,0.14)]'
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
        <section className="relative flex-1 flex flex-col justify-between rounded-3xl bg-[#0A0B11]/82 backdrop-blur-2xl border border-white/[0.13] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.86),inset_0_1px_0_rgba(255,255,255,0.08)] min-h-[76svh]">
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
              <div className="relative w-9 h-9 rounded-2xl bg-gradient-to-br from-[#DF020B] to-[#E6B84D] p-[1px] shrink-0">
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
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-10 py-6 space-y-5 max-h-[62svh]">
            {loadingHistory ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-[#D9D9D9]/65">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  className="w-8 h-8 rounded-full border-2 border-[#E6B84D]/25 border-t-[#E6B84D]"
                />
                <span>Restoring chat memory from PostgreSQL...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="max-w-3xl mx-auto my-2 sm:my-6 space-y-8">
                {/* Floating Orbital Emblem */}
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative flex items-center justify-center w-36 h-36">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-1 rounded-full border border-dashed border-[#E6B84D]/35"
                    />
                    <motion.div
                      animate={{ rotate: -360 }}
                      transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-4 rounded-full border border-[#DF020B]/40"
                    />
                    <motion.div
                      aria-hidden="true"
                      animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] }}
                      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-6 rounded-full blur-2xl"
                      style={{ background: 'radial-gradient(circle, #E6B84D 0%, #DF020B 65%, transparent 80%)' }}
                    />
                    <motion.img
                      src="/assets/collection/cup-kofee.png"
                      alt="Daily Brew Signature Cup"
                      animate={{ y: [-5, 5, -5], rotate: [-1.5, 1.5, -1.5] }}
                      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="relative z-10 h-24 w-auto object-contain drop-shadow-[0_20px_32px_rgba(0,0,0,0.95)]"
                    />
                  </div>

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
                  {messages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 14, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      {m.role === 'user' ? (
                        <div className="max-w-xl rounded-3xl rounded-br-md bg-gradient-to-br from-[#DF020B] via-[#c4030c] to-[#8f0208] px-5 py-3.5 text-sm text-white shadow-[0_14px_36px_rgba(223,2,11,0.32),inset_0_1px_0_rgba(255,255,255,0.2)]">
                          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-white/80 mb-1">
                            <User className="w-3 h-3" />
                            <span>{currentUser?.full_name || 'You'}</span>
                          </div>
                          <p className="leading-relaxed">{m.content}</p>
                        </div>
                      ) : (
                        <div className="group relative w-full max-w-2xl rounded-3xl rounded-bl-md bg-gradient-to-br from-[#141724]/96 to-[#0E1018]/96 border border-white/[0.12] border-l-2 border-l-[#E6B84D] px-5 py-4 text-sm text-[#F4F4F5] shadow-[0_18px_45px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-[#D9D9D9]/65">
                            <span className="inline-flex items-center gap-2 font-semibold text-[#E6B84D]">
                              <span className="w-5 h-5 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 flex items-center justify-center">
                                <Bot className="w-3 h-3" />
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
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] hover:text-[#E6B84D] transition-colors"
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
                  ))}
                </AnimatePresence>
              </div>
            )}

            <AnimatePresence>
              {sending && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="max-w-4xl mx-auto"
                >
                  <div className="relative overflow-hidden inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#141724] border border-[#E6B84D]/45 text-xs text-[#E6B84D] shadow-[0_10px_30px_rgba(230,184,77,0.14)]">
                    <motion.span
                      aria-hidden="true"
                      animate={{ x: ['-100%', '220%'] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#E6B84D]/15 to-transparent"
                    />
                    <span className="flex items-end gap-1 h-3.5 relative z-10">
                      {[0, 0.14, 0.28, 0.42].map((delay, idx) => (
                        <motion.span
                          key={idx}
                          animate={{ height: ['30%', '100%', '30%'] }}
                          transition={{ duration: 0.72, repeat: Infinity, delay }}
                          className="w-1 rounded-full bg-gradient-to-t from-[#DF020B] to-[#E6B84D]"
                        />
                      ))}
                    </span>
                    <span className="relative z-10 font-medium">
                      Brewing answer from Live Catalog &amp; History...
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quick Suggestion Chips + Glowing Glass Composer */}
          <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 border-t border-white/[0.08] bg-black/45 space-y-3">
            <div className="max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto pb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-[#E6B84D]/75 shrink-0 pr-1">
                <Sparkles className="w-3 h-3" /> Try:
              </span>
              {QUICK_CHIPS.map((chip) => (
                <motion.button
                  key={chip}
                  type="button"
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={sending}
                  onClick={() => sendQuestion(chip)}
                  className="shrink-0 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-[#E6B84D]/15 border border-white/10 hover:border-[#E6B84D]/45 text-[11px] text-[#D9D9D9] hover:text-[#E6B84D] transition-colors disabled:opacity-45"
                >
                  {chip}
                </motion.button>
              ))}
            </div>

            <div className="max-w-4xl mx-auto relative">
              <motion.div
                aria-hidden="true"
                animate={{
                  opacity: inputFocused ? 0.9 : 0.25,
                  scale: inputFocused ? 1 : 0.995,
                }}
                transition={{ duration: 0.25 }}
                className="pointer-events-none -inset-[1px] absolute rounded-full bg-gradient-to-r from-[#DF020B]/70 via-[#E6B84D]/70 to-[#DF020B]/70 blur-[3px]"
              />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuestion();
                }}
                className="relative flex items-center gap-2 rounded-full bg-[#07080D] border border-white/15 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.75)]"
              >
                <input
                  type="text"
                  value={input}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about our coffee cups, vessel colors, beans, today's date, or your orders..."
                  className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.94 }}
                  disabled={sending || !input.trim()}
                  aria-label="Send message to Brew Buddy"
                  className="group px-5 py-2.5 rounded-full bg-gradient-to-r from-[#DF020B] to-[#b80209] hover:from-[#ff1f29] hover:to-[#DF020B] disabled:opacity-45 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-2 transition-all shrink-0 shadow-[0_6px_20px_rgba(223,2,11,0.35)]"
                >
                  <span>Ask Buddy</span>
                  <Send className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </motion.button>
              </form>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
