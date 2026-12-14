import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Bell, CheckCheck, Clock, Sparkles } from 'lucide-react';
import {
  formatRelativeTime,
  formatShortTimestamp,
  resolveNotificationTemplate,
} from '../utils/notificationTemplates';
import { resolveCatalogItemForTitle } from '../utils/catalogResolver';

const BELL_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'orders', label: 'Orders' },
  { id: 'transit', label: 'Transit' },
  { id: 'newsletter', label: 'Club' },
];

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export default function NotificationBellMenu({
  user = null,
  csrfToken = '',
  refreshKey = 0,
  onOpenOrders,
}) {
  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef(null);

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/notifications', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(Number(data.unread_count) || 0);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user?.email, refreshKey]);

  useEffect(() => {
    if (open) loadNotifications();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const handleMarkAllRead = async () => {
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/notifications/read-all', {
        method: 'POST',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(Number(data.unread_count) || 0);
      }
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (item) => {
    if (!item.is_read) {
      const activeCsrf = csrfToken || readCsrfCookieClient();
      fetch(`/api/v1/auth/notifications/${item.id}/read`, {
        method: 'POST',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setNotifications(data.notifications || []);
            setUnreadCount(Number(data.unread_count) || 0);
          }
        })
        .catch(() => {});
    }
    if (item.order_id && onOpenOrders) {
      setOpen(false);
      onOpenOrders();
    }
  };

  const countForTab = (tabId) =>
    notifications.filter((n) => {
      const c = (n.category || 'order').toLowerCase();
      if (tabId === 'orders') return c === 'order' || c === 'return';
      if (tabId === 'transit') return c === 'shipping' || c === 'delivery';
      if (tabId === 'newsletter') return c === 'newsletter';
      return true;
    }).length;

  const visibleList = notifications.filter((n) => {
    const c = (n.category || 'order').toLowerCase();
    if (filterTab === 'orders') return c === 'order' || c === 'return';
    if (filterTab === 'transit') return c === 'shipping' || c === 'delivery';
    if (filterTab === 'newsletter') return c === 'newsletter';
    return true;
  });

  return (
    <div ref={rootRef} className="relative">
      <motion.button
        type="button"
        whileTap={{ scale: 0.93 }}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open notifications center"
        aria-expanded={open}
        className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
          open
            ? 'bg-gradient-to-br from-[#E6B84D]/25 to-[#161925] border-[#E6B84D] text-[#E6B84D] shadow-[0_0_24px_rgba(230,184,77,0.35)]'
            : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-white'
        }`}
        title="Order & Account Notifications"
      >
        <Bell className="w-4 h-4 text-[#E6B84D]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DF020B] text-white text-[9px] font-mono font-bold flex items-center justify-center shadow-[0_0_12px_#DF020B]">
            <span className="animate-pulse">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 mt-3 w-[350px] sm:w-[445px] rounded-[30px] p-[1.5px] bg-gradient-to-br from-[#E6B84D]/55 via-white/15 to-[#DF020B]/40 shadow-[0_38px_110px_rgba(0,0,0,0.96)] z-50"
          >
            <div className="rounded-[28.5px] bg-[#070910]/98 backdrop-blur-3xl overflow-hidden">
              {/* Studio Header */}
              <div className="relative px-5 pt-4 pb-3.5 border-b border-white/[0.08] bg-gradient-to-br from-[#141826] via-[#0C0F18] to-[#080A11] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E6B84D]/25 to-[#DF020B]/20 border border-[#E6B84D]/55 flex items-center justify-center shadow-[0_0_24px_rgba(230,184,77,0.22)]">
                      <Sparkles className="w-4.5 h-4.5 text-[#E6B84D]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-condensed uppercase text-2xl text-white tracking-wider leading-none">
                          LIVE NOTICES
                        </span>
                        {unreadCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DF020B] text-[9px] font-mono font-bold text-white shadow-[0_0_12px_rgba(223,2,11,0.5)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                            {unreadCount} NEW
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-mono uppercase text-emerald-300">
                            SYNCED
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] font-mono text-white/50 mt-0.5">
                        Orders, dispatches, deliveries &amp; drop alerts
                      </p>
                    </div>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[10px] font-mono uppercase font-bold text-[#FDE68A] transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Read all
                    </button>
                  )}
                </div>

                {/* Animated Segmented Filter Rail */}
                <div className="flex items-center gap-1 rounded-full bg-black/70 border border-white/[0.08] p-1">
                  {BELL_FILTERS.map((f) => {
                    const active = filterTab === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterTab(f.id)}
                        className={`relative flex-1 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-wider transition-colors ${
                          active ? 'text-[#050507] font-bold' : 'text-[#D9D9D9]/70 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="bell-filter-tab"
                            transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E6B84D] to-[#f4cf72] shadow-[0_4px_14px_rgba(230,184,77,0.35)]"
                          />
                        )}
                        <span className="relative z-10">
                          {f.label} <span className="opacity-70">({countForTab(f.id)})</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stream Cards */}
              <div className="max-h-[430px] overflow-y-auto p-3.5 space-y-2.5">
                {loading && notifications.length === 0 ? (
                  <div className="p-8 text-center text-xs text-white/55">Syncing notifications...</div>
                ) : visibleList.length === 0 ? (
                  <div className="rounded-3xl bg-white/[0.02] border border-white/[0.07] p-8 text-center space-y-2.5">
                    <Bell className="w-7 h-7 text-[#E6B84D]/55 mx-auto" />
                    <div className="text-xs text-white/65 leading-relaxed">
                      {notifications.length === 0
                        ? 'No notices yet. Order placements, dispatches, deliveries, returns, and drop-list alerts will appear here.'
                        : 'No notifications in this category yet.'}
                    </div>
                  </div>
                ) : (
                  visibleList.map((n) => {
                    const tpl = resolveNotificationTemplate(n);
                    const CatIcon = tpl.Icon;
                    const rel = formatRelativeTime(n.created_at);
                    const combined = `${n.title || ''} ${n.message || ''}`;
                    const showThumb = /\b(cold brew|hazelnut|instant|beans|kofee|cup|espresso|arabica|emerald|terracotta)\b/i.test(
                      combined
                    );
                    const thumb = showThumb ? resolveCatalogItemForTitle(combined) : null;
                    return (
                      <motion.button
                        key={n.id}
                        type="button"
                        whileHover={{ y: -2, scale: 1.005 }}
                        onClick={() => handleNotificationClick(n)}
                        className={`group relative w-full text-left overflow-hidden rounded-2xl ${tpl.shellBg} border transition-all p-3.5 flex items-start gap-3.5 ${
                          !n.is_read
                            ? `${tpl.border} ${tpl.glow}`
                            : 'border-white/[0.1] hover:border-white/25 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{ background: tpl.meshStyle }}
                        />

                        {thumb?.image ? (
                          <div className="relative z-10 w-11 h-11 rounded-2xl bg-gradient-to-b from-white/[0.08] to-black/90 border border-white/15 p-1 flex items-center justify-center shrink-0">
                            <img src={thumb.image} alt={thumb.title} className="h-full w-auto object-contain" />
                            <span
                              className={`absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-gradient-to-br ${tpl.iconRing} border flex items-center justify-center`}
                            >
                              <CatIcon className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        ) : (
                          <span
                            className={`relative z-10 mt-0.5 w-10 h-10 rounded-2xl bg-gradient-to-br ${tpl.iconRing} border flex items-center justify-center shrink-0`}
                          >
                            <CatIcon className="w-4.5 h-4.5" />
                          </span>
                        )}

                        <div className="relative z-10 min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[8.5px] font-mono uppercase tracking-wider font-bold ${tpl.tagClass}`}
                              >
                                {tpl.tag}
                              </span>
                              {n.order_id && (
                                <span className="font-mono text-[9.5px] font-bold text-white bg-white/[0.1] border border-white/15 px-1.5 py-0.5 rounded-full">
                                  {n.order_id}
                                </span>
                              )}
                            </div>
                            {!n.is_read && (
                              <span
                                className={`w-2 h-2 rounded-full ${tpl.dotColor} shadow-[0_0_8px_currentColor]`}
                              />
                            )}
                          </div>

                          <div className="text-xs font-bold leading-snug text-white">{n.title}</div>
                          <p className="text-[11px] text-[#E4E4E7]/85 leading-relaxed line-clamp-2">
                            {n.message}
                          </p>
                          <div className="flex items-center justify-between text-[9.5px] font-mono text-white/60 pt-0.5">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-2.5 h-2.5 text-[#E6B84D]" />
                              {rel ? `${rel} · ` : ''}
                              {formatShortTimestamp(n.created_at)}
                            </span>
                            {n.order_id && onOpenOrders && (
                              <span className="inline-flex items-center gap-0.5 text-[#E6B84D] font-bold opacity-80 group-hover:opacity-100">
                                Inspect <ArrowUpRight className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
