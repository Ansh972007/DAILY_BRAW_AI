import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { NAV_LINKS } from '../data/covaCoffeeData';
import { CovaPillButton } from './MotionPrimitives';
import { formatINR } from './OrderBagDrawer';
import UserAccountMenu, { getMemberInitials } from './UserAccountMenu';
import NotificationBellMenu from './NotificationBellMenu';

export default function FloatingPillNavbar({
  onOpenInspector,
  onOpenSearch,
  cartCount = 0,
  cartSubtotal = 0,
  onOpenBag,
  onOpenLogin,
  onOpenProfile,
  onOpenOrders,
  onOpenChat,
  currentUser = null,
  csrfToken = '',
  notifRefreshKey = 0,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (onOpenSearch) onOpenSearch();
        else if (onOpenInspector) onOpenInspector({ mode: 'collection', collectionIdx: 0 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenSearch, onOpenInspector]);

  return (
    <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-3 sm:px-6 pointer-events-none">
      <motion.div
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`max-w-[1400px] mx-auto pointer-events-auto rounded-full backdrop-blur-2xl border transition-all duration-300 px-3.5 sm:px-5 py-2 flex items-center justify-between gap-2.5 ${
          scrolled
            ? 'bg-[#08090D]/92 border-white/[0.15] shadow-[0_22px_60px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)]'
            : 'bg-[#0A0B10]/80 border-white/[0.1] shadow-[0_16px_45px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.07)]'
        }`}
      >
        {/* Left Brand Mark with Animated Beacon & Editorial Badge */}
        <div className="flex items-center gap-3 shrink-0">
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
              animate={{
                opacity: [0.88, 1, 0.88],
                textShadow: [
                  '0 0 0px rgba(223,2,11,0)',
                  '0 0 14px rgba(223,2,11,0.75)',
                  '0 0 0px rgba(223,2,11,0)',
                ],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="text-[#DF020B]"
            >
              BREW
            </motion.span>
          </a>
          <span className="hidden 2xl:inline-flex items-center px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[9px] font-mono uppercase tracking-[0.2em] text-[#E6B84D]/80">
            ROASTERY · BLR
          </span>
        </div>

        {/* Center Nested Glass Navigation Dock */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredNav(null)}
          className="hidden lg:flex items-center gap-0.5 rounded-full bg-white/[0.03] border border-white/[0.07] p-1"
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
                    className="absolute inset-0 rounded-full bg-white/[0.1] border border-white/10 -z-10"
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

        {/* Right Command & Member Dock */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onOpenSearch
                ? onOpenSearch()
                : onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 })
            }
            className="hidden xl:inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[11px] text-[#D9D9D9]/75 hover:text-white transition-colors"
            title="Search Daily Brew catalog (⌘K)"
          >
            <Search className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span>Search</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-white/75">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => onOpenChat && onOpenChat()}
            aria-label="Open Brew Buddy AI Chatbot"
            className="relative inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#E6B84D]/18 to-[#DF020B]/15 hover:from-[#E6B84D]/28 hover:to-[#DF020B]/25 border border-[#E6B84D]/45 text-[11px] font-semibold text-[#E6B84D] transition-all shadow-[0_4px_18px_rgba(230,184,77,0.12)]"
            title="Ask Brew Buddy AI (Cups, Roasts & Orders)"
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">BREW BUDDY</span>
            <span className="sm:hidden">AI</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>

          <motion.button
            type="button"
            onClick={() => onOpenBag && onOpenBag()}
            aria-label="Open order bag"
            whileTap={{ scale: 0.94 }}
            className={`inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${
              cartCount > 0
                ? 'bg-[#E6B84D]/15 border-[#E6B84D]/50 text-white hover:bg-[#E6B84D]/25'
                : 'bg-white/[0.05] border-white/15 text-white hover:bg-white/[0.12]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#E6B84D]" />
            <motion.span
              key={cartCount}
              initial={{ scale: 1.24, color: '#E6B84D' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="tabular-nums"
            >
              {cartCount > 0 ? `${cartCount} · ${formatINR(cartSubtotal)}` : 'BAG'}
            </motion.span>
          </motion.button>

          {currentUser && (
            <NotificationBellMenu
              user={currentUser}
              csrfToken={csrfToken}
              refreshKey={notifRefreshKey}
              onOpenOrders={onOpenOrders}
            />
          )}

          {currentUser ? (
            <UserAccountMenu
              user={currentUser}
              activePage="landing"
              cartCount={cartCount}
              cartSubtotal={cartSubtotal}
              onOpenProfile={onOpenProfile}
              onOpenOrders={onOpenOrders}
              onOpenChat={onOpenChat}
              onOpenBag={onOpenBag}
              onLogout={onLogout}
            />
          ) : (
            <div className="hidden sm:inline-flex items-center rounded-full bg-white/[0.04] border border-white/15 p-0.5">
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('login')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-white transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#E6B84D]" />
                <span>Log In</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('signup')}
                className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#E6B84D] hover:bg-[#f2c864] text-[11px] font-bold uppercase tracking-wider text-[#050507] transition-colors shadow-[0_4px_14px_rgba(230,184,77,0.28)]"
              >
                <Sparkles className="w-3 h-3" />
                <span>Sign Up</span>
              </button>
            </div>
          )}

          <CovaPillButton
            label="ORDER"
            variant="crimson"
            onClick={() =>
              cartCount > 0 && onOpenBag
                ? onOpenBag()
                : onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 })
            }
            className="hidden md:inline-flex"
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
            className="mt-2.5 max-w-md mx-auto pointer-events-auto rounded-3xl bg-[#0B0C11]/96 backdrop-blur-2xl border border-white/12 p-5 flex flex-col gap-3 lg:hidden shadow-[0_24px_70px_rgba(0,0,0,0.88)]"
          >
            <div className="space-y-1">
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
            </div>

            {currentUser && (
            <NotificationBellMenu
              user={currentUser}
              csrfToken={csrfToken}
              refreshKey={notifRefreshKey}
              onOpenOrders={onOpenOrders}
            />
          )}

          {currentUser ? (
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E6B84D] to-[#DF020B] text-[#050507] font-condensed text-base font-extrabold flex items-center justify-center shrink-0">
                    {getMemberInitials(currentUser)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">
                      {currentUser.full_name || currentUser.email}
                    </div>
                    <div className="text-[11px] font-mono text-[#E6B84D] truncate">
                      {currentUser.email}
                    </div>
                    <div className="mt-0.5 text-[10px] text-white/60 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#E6B84D] shrink-0" />
                      <span className="truncate">
                        {currentUser.address?.trim()
                          ? `${currentUser.address}${currentUser.pincode ? ` · ${currentUser.pincode}` : ''}`
                          : 'Add delivery address & PIN in User Info'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenProfile && onOpenProfile();
                    }}
                    className="py-2.5 px-3 rounded-xl text-xs font-semibold text-[#E6B84D] bg-[#E6B84D]/12 border border-[#E6B84D]/35 flex items-center justify-center gap-1.5"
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
                    className="py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-white/[0.06] border border-white/15 flex items-center justify-center gap-1.5"
                  >
                    <Package className="w-3.5 h-3.5 text-[#E6B84D]" />
                    <span>Orders</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout && onLogout();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs uppercase font-semibold text-white bg-[#DF020B]/20 border border-[#DF020B]/40 flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenLogin && onOpenLogin('login');
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold uppercase text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 flex items-center justify-center gap-1.5"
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
                  className="py-2.5 px-3 rounded-xl text-xs font-bold uppercase text-[#050507] bg-[#E6B84D]"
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
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-[#E6B84D] bg-[#E6B84D]/12 border border-[#E6B84D]/30 flex items-center justify-center gap-2"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Open Brew Buddy AI</span>
            </button>

            <CovaPillButton
              label={cartCount > 0 ? `OPEN BAG (${cartCount})` : 'ORDER ONLINE'}
              variant="crimson"
              onClick={() => {
                setMobileOpen(false);
                cartCount > 0 && onOpenBag
                  ? onOpenBag()
                  : onOpenInspector && onOpenInspector({ mode: 'collection', collectionIdx: 0 });
              }}
              className="w-full justify-between mt-1"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
