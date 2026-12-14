import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Bell, CheckCheck, Clock } from 'lucide-react';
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
            ? 'bg-[#1D2436] border-[#E6B84D] text-[#E6B84D] shadow-[0_0_20px_rgba(230,184,77,0.35)]'
            : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/20 text-white'
        }`}
        title="Notifications"
      >
        <Bell className="w-4 h-4 text-[#E6B84D]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DF020B] text-white text-[10px] font-bold flex items-center justify-center shadow-[0_0_10px_#DF020B]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 mt-3 w-[345px] sm:w-[440px] rounded-3xl bg-[#111726] border-2 border-[#E6B84D]/55 shadow-[0_28px_90px_rgba(0,0,0,0.95)] overflow-hidden z-50"
          >
            {/* Clean High-Contrast Header */}
            <div className="px-5 pt-4 pb-3.5 border-b border-white/15 bg-[#171F33] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#E6B84D]/20 border border-[#E6B84D]/60 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-[#E6B84D]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">Notifications</span>
                      {unreadCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#DF020B] text-[10px] font-bold text-white">
                          {unreadCount} New
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-semibold text-emerald-200">
                          All Read
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6B84D] hover:bg-[#f2c864] text-[11px] font-bold text-[#050507] transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
              </div>

              {/* Clean Filter Bar */}
              <div className="flex items-center gap-1 rounded-xl bg-black/45 p-1">
                {BELL_FILTERS.map((f) => {
                  const active = filterTab === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterTab(f.id)}
                      className={`relative flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        active ? 'text-[#050507]' : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="bell-filter-tab"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#E6B84D]"
                        />
                      )}
                      <span className="relative z-10">
                        {f.label} ({countForTab(f.id)})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bright High-Contrast Colored Cards */}
            <div className="max-h-[420px] overflow-y-auto p-3.5 space-y-2.5 bg-[#0D121E]">
              {loading && notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-white/75">Loading notifications...</div>
              ) : visibleList.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.06] border border-white/15 p-7 text-center space-y-2">
                  <Bell className="w-6 h-6 text-[#E6B84D] mx-auto" />
                  <div className="text-xs text-white/80 leading-relaxed">
                    {notifications.length === 0
                      ? 'No notifications yet. Order updates and newsletter alerts will appear here.'
                      : 'No notifications in this category.'}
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
                      whileHover={{ y: -1.5 }}
                      onClick={() => handleNotificationClick(n)}
                      className={`group w-full text-left rounded-2xl ${tpl.shellBg} border-2 p-3.5 flex items-start gap-3 transition-all ${
                        !n.is_read ? `${tpl.border} ${tpl.glow}` : 'border-white/25 opacity-90 hover:opacity-100'
                      }`}
                    >
                      {thumb?.image ? (
                        <div className="w-11 h-11 rounded-xl bg-black/45 border border-white/25 p-1 flex items-center justify-center shrink-0">
                          <img src={thumb.image} alt={thumb.title} className="h-full w-auto object-contain" />
                        </div>
                      ) : (
                        <span
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tpl.iconRing}`}
                        >
                          <CatIcon className="w-5 h-5" />
                        </span>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase ${tpl.tagClass}`}
                            >
                              {tpl.tag}
                            </span>
                            {n.order_id && (
                              <span className="font-mono text-[10px] font-bold text-white bg-white/15 border border-white/25 px-2 py-0.5 rounded-md">
                                {n.order_id}
                              </span>
                            )}
                          </div>
                          {!n.is_read && <span className={`w-2.5 h-2.5 rounded-full ${tpl.dotColor}`} />}
                        </div>

                        <div className="text-[13px] font-bold text-white leading-snug">{n.title}</div>
                        <p className="text-xs text-white/95 leading-relaxed line-clamp-2">{n.message}</p>
                        <div className="flex items-center justify-between text-[11px] text-white/80 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-white" />
                            {rel ? `${rel} · ` : ''}
                            {formatShortTimestamp(n.created_at)}
                          </span>
                          {n.order_id && onOpenOrders && (
                            <span className="inline-flex items-center gap-0.5 text-[#FEF08A] font-semibold">
                              View Order <ArrowUpRight className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
