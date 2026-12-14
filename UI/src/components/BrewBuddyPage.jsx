import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Calendar,
  Check,
  Coffee,
  Copy,
  Database,
  History,
  LogOut,
  MessageSquarePlus,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';

const CURATED_DECK = [
  {
    category: 'CUPS & VESSELS',
    prompt: 'Tell me about your coffee cups and designer vessels with prices',
    accent: '#E6B84D',
  },
  {
    category: 'COFFEE LINEUP',
    prompt: 'How many coffees and beans do you have in total?',
    accent: '#DF020B',
  },
  {
    category: 'LIVE ORDERS',
    prompt: 'Where is my latest order?',
    accent: '#10B981',
  },
  {
    category: 'TODAY & SLA',
    prompt: "What is today's date?",
    accent: '#38BDF8',
  },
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
  onPromptConsumed,
  onOpenProfile,
  onOpenOrders,
  onBack,
  onLogout,
}) {
  const sessionPrefix = getSessionPrefix(currentUser);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(sessionPrefix);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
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
      // ignore offline session fetch cleanly
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    setActiveSessionId(sessionPrefix);
    refreshSessions();
  }, [sessionPrefix]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    fetch(`/api/chat/history?session_id=${encodeURIComponent(activeSessionId)}&limit=60`, {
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
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending]);

  const handleNewChat = () => {
    const freshId = `${sessionPrefix}:${Date.now().toString(36)}`;
    setActiveSessionId(freshId);
    setMessages([]);
    notify('info', 'New Concierge Session', 'Started a clean conversation backed by PostgreSQL.');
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
        notify('success', 'Conversation Cleared', 'Real chat history for this thread was deleted.');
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
      if (!res.ok) {
        notify('error', 'Concierge Unavailable', data?.detail || 'Brew Buddy could not respond right now.');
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
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-hidden flex flex-col">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      {/* Warm Roastery Fluid Shader & Radial Crema Aura */}
      <FluidShaderBackground className="fixed inset-0 z-0" variant="crimson" showBeans={false} intensity={0.75} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-45" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-1/4 w-[620px] h-[620px] rounded-full blur-[180px] opacity-20 z-0"
        style={{ background: 'radial-gradient(circle, #E6B84D 0%, #DF020B 48%, transparent 72%)' }}
      />

      {/* Editorial Studio Header */}
      <header className="relative z-20 w-full border-b border-white/[0.08] bg-[#07080C]/85 backdrop-blur-2xl px-4 sm:px-8 py-3">
        <div className="max-w-[1480px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
              <span>Storefront</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle history rail"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 text-xs text-white/80 transition-colors"
            >
              {sidebarOpen ? <PanelLeftClose className="w-3.5 h-3.5 text-[#E6B84D]" /> : <PanelLeftOpen className="w-3.5 h-3.5 text-[#E6B84D]" />}
              <span>{sidebarOpen ? 'Hide Rail' : 'Show Rail'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_#10B981]" />
            <div className="font-hero-display uppercase text-lg sm:text-xl tracking-tight text-white">
              BREW BUDDY <span className="font-hero-serif italic lowercase text-[#E6B84D] font-normal">concierge</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-mono text-[#E6B84D]">
              <Calendar className="w-3 h-3" /> {todayDisplay}
            </span>
            {currentUser && (
              <>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-[#E6B84D]" />
                  <span>User Info</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors"
                >
                  <Package className="w-3.5 h-3.5 text-[#E6B84D]" />
                  <span>Orders</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DF020B]/20 hover:bg-[#DF020B] border border-[#DF020B]/40 text-xs font-semibold text-white transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Studio */}
      <div className="relative z-20 max-w-[1480px] mx-auto w-full flex-1 flex gap-6 p-4 sm:p-6 min-h-0">
        {/* Sleek Left History Rail */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 310 }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.24 }}
              className="hidden lg:flex flex-col justify-between shrink-0 rounded-3xl bg-[#0B0C11]/82 backdrop-blur-2xl border border-white/[0.1] p-5 overflow-hidden"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E6B84D]">
                    Saved Threads
                  </span>
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#DF020B] to-[#b80209] hover:from-[#ff1f29] hover:to-[#DF020B] text-[11px] font-bold uppercase text-white shadow-lg transition-all"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>New</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-[42svh] overflow-y-auto pr-1">
                  {loadingSessions ? (
                    <p className="text-xs text-[#D9D9D9]/50 py-3">Syncing PostgreSQL sessions...</p>
                  ) : sessions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-black/30 p-4 text-xs text-[#D9D9D9]/60 leading-relaxed">
                      No saved threads yet. Ask about cups, beans, or your orders below.
                    </div>
                  ) : (
                    sessions.map((s) => {
                      const isActive = s.session_id === activeSessionId;
                      return (
                        <div
                          key={s.session_id}
                          onClick={() => setActiveSessionId(s.session_id)}
                          className={`group rounded-2xl border p-3 cursor-pointer transition-all flex items-start justify-between gap-2 ${
                            isActive
                              ? 'bg-[#E6B84D]/12 border-[#E6B84D]/50 shadow-[0_6px_24px_rgba(230,184,77,0.12)]'
                              : 'bg-white/[0.02] border-white/[0.08] hover:border-white/25'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-[10px] font-mono text-[#E6B84D]">
                              <span>{s.message_count} messages</span>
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
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-[#14151E] to-[#0A0B0F] border border-white/10 p-4 space-y-2.5 text-[11px]">
                <div className="font-bold uppercase tracking-widest text-[#E6B84D] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Concierge Scope
                </div>
                <div className="space-y-1.5 text-[#D9D9D9]/75">
                  <div className="flex items-center gap-2">
                    <Coffee className="w-3.5 h-3.5 text-[#E6B84D] shrink-0" />
                    <span>14 Cup Editions &amp; 5 Color Sleeves</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Live Orders, Coffees &amp; Stock SQL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Session History + BM25 KB RAG</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/10 text-[10px] font-mono text-white/50 truncate">
                  {currentUser ? `Member: ${currentUser.email}` : 'Guest Preview Mode'}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Editorial Conversation Stage */}
        <section className="flex-1 flex flex-col justify-between rounded-3xl bg-[#0A0B10]/78 backdrop-blur-2xl border border-white/[0.12] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
          {/* Sub-bar */}
          <div className="px-5 sm:px-8 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-black/30">
            <div className="flex items-center gap-2.5 text-xs text-[#D9D9D9]/75">
              <Coffee className="w-4 h-4 text-[#E6B84D]" />
              <span>Ask about coffee cups, cold brews, beans, today&apos;s date, or live orders</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="lg:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-[11px] font-semibold text-white"
              >
                <MessageSquarePlus className="w-3 h-3 text-[#E6B84D]" /> New
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearSession(activeSessionId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-[#DF020B]/20 border border-white/12 hover:border-[#DF020B]/40 text-[11px] text-[#D9D9D9] hover:text-white transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear Thread</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Thread */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-10 py-6 space-y-6 max-h-[65svh]">
            {loadingHistory ? (
              <div className="py-12 text-center text-xs text-[#D9D9D9]/60">
                Restoring conversation history from PostgreSQL...
              </div>
            ) : messages.length === 0 ? (
              <div className="max-w-3xl mx-auto my-4 sm:my-8 space-y-8">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full blur-2xl opacity-45"
                      style={{ background: 'radial-gradient(circle, #E6B84D 0%, #DF020B 60%, transparent 75%)' }}
                    />
                    <img
                      src="/assets/collection/cup-kofee.png"
                      alt="Daily Brew Signature Cup"
                      className="relative z-10 h-24 w-auto object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.9)]"
                    />
                  </div>
                  <h1 className="font-hero-display uppercase text-3xl sm:text-5xl text-white leading-none">
                    YOUR DAILY BREW{' '}
                    <span className="font-hero-serif italic lowercase text-[#E6B84D] font-normal">
                      coffee concierge.
                    </span>
                  </h1>
                  <p className="text-sm text-[#D9D9D9]/70 max-w-xl leading-relaxed">
                    Get instant prices and details on all 14 designer coffee cups, 5 bespoke color sleeves,
                    cold brew packs, roasted beans, and your real-time order tracking.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {CURATED_DECK.map((card) => (
                    <button
                      key={card.category}
                      type="button"
                      onClick={() => sendQuestion(card.prompt)}
                      className="group text-left rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.01] hover:from-[#E6B84D]/12 hover:to-[#DF020B]/10 border border-white/12 hover:border-[#E6B84D]/45 p-4 transition-all flex items-start justify-between gap-3"
                    >
                      <div>
                        <span
                          className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold"
                          style={{ color: card.accent }}
                        >
                          {card.category}
                        </span>
                        <p className="mt-1.5 text-xs sm:text-sm font-medium text-white group-hover:text-[#E6B84D] transition-colors">
                          {card.prompt}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-[#E6B84D] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-5">
                {messages.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    {m.role === 'user' ? (
                      <div className="max-w-xl rounded-3xl rounded-br-md bg-gradient-to-br from-[#DF020B] to-[#9E030B] px-5 py-3.5 text-sm text-white shadow-[0_14px_34px_rgba(223,2,11,0.28)]">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-white/75 mb-1">
                          <User className="w-3 h-3" />
                          <span>{currentUser?.full_name || 'You'}</span>
                        </div>
                        <p className="leading-relaxed">{m.content}</p>
                      </div>
                    ) : (
                      <div className="w-full max-w-2xl rounded-3xl rounded-bl-md bg-[#12141E]/95 border border-white/12 border-l-2 border-l-[#E6B84D] px-5 py-4 text-sm text-[#F4F4F5] shadow-[0_14px_36px_rgba(0,0,0,0.45)] space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-[#D9D9D9]/65">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#E6B84D]">
                            <Bot className="w-3.5 h-3.5" />
                            Brew Buddy Concierge
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(m.content || '');
                                setCopiedId(m.id);
                                setTimeout(() => setCopiedId(null), 1600);
                              } catch {
                                // ignore clipboard permissions
                              }
                            }}
                            className="inline-flex items-center gap-1 hover:text-[#E6B84D] transition-colors"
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
                          </button>
                        </div>

                        <div className="leading-relaxed">{renderFormattedText(m.content)}</div>

                        {(m.sources_used || m.model_used) && (
                          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#D9D9D9]/55">
                            {m.model_used && (
                              <span className="px-2 py-0.5 rounded-full bg-white/[0.05] text-white/75">
                                {m.model_used}
                              </span>
                            )}
                            {m.sources_used?.store_sql && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-300">
                                Cups &amp; Orders SQL
                              </span>
                            )}
                            {m.sources_used?.kb_ids?.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-[#E6B84D]/12 text-[#E6B84D]">
                                KB: {m.sources_used.kb_ids.join(', ')}
                              </span>
                            )}
                            {(m.sources_used?.recent_history_turns > 0 ||
                              m.sources_used?.rag_history_turns > 0) && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-300">
                                Memory: {m.sources_used.recent_history_turns}+{m.sources_used.rag_history_turns}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {sending && (
              <div className="max-w-4xl mx-auto">
                <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#141620] border border-[#E6B84D]/35 text-xs text-[#E6B84D]">
                  <span className="flex items-end gap-1 h-3.5">
                    {[0, 0.14, 0.28].map((delay, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ height: ['35%', '100%', '35%'] }}
                        transition={{ duration: 0.75, repeat: Infinity, delay }}
                        className="w-1 rounded-full bg-[#E6B84D]"
                      />
                    ))}
                  </span>
                  <span>Pouring your answer from Catalog &amp; History...</span>
                </div>
              </div>
            )}
          </div>

          {/* Floating Glass Pill Input Composer */}
          <div className="p-4 sm:p-6 border-t border-white/[0.08] bg-black/45">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion();
              }}
              className="max-w-4xl mx-auto flex items-center gap-2 rounded-full bg-[#07080C] border border-white/15 focus-within:border-[#E6B84D] p-1.5 shadow-[0_10px_35px_rgba(0,0,0,0.65)] transition-colors"
            >
              <input
                type="text"
                value={input}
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
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#DF020B] to-[#b80209] hover:from-[#ff1f29] hover:to-[#DF020B] disabled:opacity-45 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-2 transition-all shrink-0"
              >
                <span>Ask Buddy</span>
                <Send className="w-3.5 h-3.5" />
              </motion.button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
