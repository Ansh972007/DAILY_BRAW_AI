import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Search, ShoppingBag, User, LogOut, Bot, Package } from 'lucide-react';
import { NAV_LINKS } from '../data/covaCoffeeData';
import { CovaPillButton } from './MotionPrimitives';
import { formatINR } from './OrderBagDrawer';

export default function FloatingPillNavbar({
  onOpenInspector,
  cartCount = 0,
  cartSubtotal = 0,
  onOpenBag,
  onOpenLogin,
  onOpenProfile,
  onOpenOrders,
  onOpenChat,
  currentUser = null,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenInspector]);

  return (
    <header className="fixed top-4 left-0 right-0 z-50 px-3 sm:px-6 pointer-events-none">
      <motion.div
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-[1380px] mx-auto pointer-events-auto rounded-full bg-[#0A0B0F]/85 backdrop-blur-2xl border border-white/10 shadow-[0_16px_45px_rgba(0,0,0,0.72)] px-4 sm:px-5 py-2 flex items-center justify-between gap-3"
      >
        {/* Left Brand Mark with Animated Beacon & Living Editorial Pulse */}
        <a
          href="#hero"
          className="group font-condensed uppercase text-xl sm:text-2xl tracking-tight text-white flex items-center gap-2 shrink-0"
        >
          <span className="relative flex items-center justify-center w-3 h-3">
            <motion.span
              animate={{ scale: [1, 1.85, 1], opacity: [0.65, 0, 0.65] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full bg-[#DF020B]"
            />
            <span className="w-2 h-2 rounded-full bg-[#DF020B] shadow-[0_0_12px_#DF020B] group-hover:scale-125 transition-transform" />
          </span>
          <span className="inline-flex">
            {'DAILY'.split('').map((ch, idx) => (
              <motion.span
                key={`b-${idx}`}
                initial={{ y: -8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: idx * 0.04 }}
                whileHover={{ y: -2, color: '#E6B84D' }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
          <motion.span
            animate={{ opacity: [0.88, 1, 0.88], textShadow: ['0 0 0px rgba(223,2,11,0)', '0 0 14px rgba(223,2,11,0.75)', '0 0 0px rgba(223,2,11,0)'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="text-[#DF020B]"
          >
            BREW
          </motion.span>
        </a>

        {/* Uilora-style Center Links with Sliding Pill Hover Highlight & "NEW" Badge */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredNav(null)}
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_LINKS.map((link) => {
            const isHovered = hoveredNav === link.label;
            return (
              <a
                key={link.label}
                href={link.href}
                onMouseEnter={() => setHoveredNav(link.label)}
                className="relative px-3.5 py-1.5 rounded-full text-xs font-medium text-[#D9D9D9]/85 hover:text-white transition-colors inline-flex items-center gap-1.5"
              >
                {isHovered && (
                  <motion.span
                    layoutId="uilora-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white/[0.09] border border-white/10 -z-10"
                  />
                )}
                <span>{link.label}</span>
                {link.isNew && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#2563EB] text-[9px] font-bold uppercase tracking-wider text-white">
                    new
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Uilora Search Pill (Cmd+K) + Primary CTA */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 })}
            className="hidden md:inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] text-[#D9D9D9]/70 hover:text-white transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="w-3 h-3" /> Search
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-white/75">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => onOpenChat && onOpenChat()}
            aria-label="Open Brew Buddy AI Chatbot"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[11px] font-semibold text-[#E6B84D] transition-colors"
            title="Ask Brew Buddy AI (RAG + Orders)"
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">BREW BUDDY</span>
            <span className="sm:hidden">AI</span>
          </button>

          <motion.button
            type="button"
            onClick={() => onOpenBag && onOpenBag()}
            aria-label="Open order bag"
            whileTap={{ scale: 0.94 }}
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#E6B84D]" />
            <motion.span
              key={cartCount}
              initial={{ scale: 1.22, color: '#E6B84D' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="tabular-nums"
            >
              {cartCount > 0 ? `${cartCount} · ${formatINR(cartSubtotal)}` : 'BAG'}
            </motion.span>
          </motion.button>

          {currentUser ? (
            <div className="inline-flex items-center gap-1 pl-2.5 sm:pl-3 pr-1.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-[11px] font-semibold text-white">
              <button
                type="button"
                onClick={() => onOpenProfile && onOpenProfile()}
                className="inline-flex items-center gap-1.5 hover:text-[#E6B84D] transition-colors"
                title="Logged in — open User Info"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10B981]" />
                <span className="hidden md:inline text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                  Logged In ·
                </span>
                <span className="max-w-[82px] sm:max-w-[115px] truncate text-[#E6B84D]">
                  {currentUser.full_name || currentUser.email}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenOrders && onOpenOrders()}
                title="Order History"
                aria-label="Order History"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] uppercase text-white transition-colors"
              >
                <Package className="w-3 h-3 text-[#E6B84D]" />
                <span>Orders</span>
              </button>
              <button
                type="button"
                onClick={() => onLogout && onLogout()}
                aria-label="Sign out"
                title="Sign out"
                className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              >
                <LogOut className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('login')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/20 hover:border-[#E6B84D]/60 text-[11px] font-semibold uppercase tracking-wider text-white transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#E6B84D]" />
                <span>LOG IN</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('signup')}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D]/25 border border-[#E6B84D]/45 text-[11px] font-semibold uppercase tracking-wider text-[#E6B84D] transition-colors"
              >
                <span>SIGN UP</span>
              </button>
            </div>
          )}

          <CovaPillButton
            label="ORDER ONLINE"
            variant="crimson"
            onClick={() => (cartCount > 0 && onOpenBag ? onOpenBag() : onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 }))}
            className="hidden sm:inline-flex"
          />

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            className="lg:hidden w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </motion.div>

      {/* Mobile Dropdown Pill Panel */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-2 max-w-md mx-auto pointer-events-auto rounded-3xl bg-[#0C0D11]/95 backdrop-blur-xl border border-white/10 p-5 flex flex-col gap-2.5 lg:hidden shadow-2xl"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 px-3 rounded-xl text-sm font-medium text-[#D9D9D9] hover:bg-white/[0.05] hover:text-white transition-colors flex items-center justify-between"
              >
                <span>{link.label}</span>
                {link.isNew && (
                  <span className="px-2 py-0.5 rounded-full bg-[#2563EB] text-[9px] font-bold uppercase text-white">
                    new
                  </span>
                )}
              </a>
            ))}
            {currentUser ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenProfile && onOpenProfile();
                    }}
                    className="py-2 px-3 rounded-xl text-xs font-semibold text-[#E6B84D] bg-[#E6B84D]/10 border border-[#E6B84D]/30 flex items-center justify-center gap-1.5"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>User Info</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenOrders && onOpenOrders();
                    }}
                    className="py-2 px-3 rounded-xl text-xs font-semibold text-white bg-white/[0.06] border border-white/15 flex items-center justify-center gap-1.5"
                  >
                    <Package className="w-3.5 h-3.5 text-[#E6B84D]" />
                    <span>Order History</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout && onLogout();
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs uppercase font-semibold text-white bg-[#DF020B]/20 border border-[#DF020B]/40"
                >
                  Log Out ({currentUser.email})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenLogin && onOpenLogin('login');
                  }}
                  className="py-2 px-3 rounded-xl text-xs font-semibold uppercase text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 flex items-center justify-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#E6B84D]" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenLogin && onOpenLogin('signup');
                  }}
                  className="py-2 px-3 rounded-xl text-xs font-semibold uppercase text-[#E6B84D] bg-[#E6B84D]/15 border border-[#E6B84D]/35"
                >
                  Sign Up
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenChat && onOpenChat();
              }}
              className="py-2 px-3 rounded-xl text-xs font-semibold text-[#E6B84D] bg-[#E6B84D]/12 border border-[#E6B84D]/35 flex items-center justify-between"
            >
              <span>Ask Brew Buddy AI</span>
              <Bot className="w-4 h-4" />
            </button>
            <CovaPillButton
              label={cartCount > 0 ? `OPEN BAG (${cartCount} · ${formatINR(cartSubtotal)})` : 'ORDER ONLINE'}
              variant="crimson"
              onClick={() => {
                setMobileOpen(false);
                if (cartCount > 0 && onOpenBag) {
                  onOpenBag();
                } else {
                  onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 });
                }
              }}
              className="mt-1 justify-between"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
