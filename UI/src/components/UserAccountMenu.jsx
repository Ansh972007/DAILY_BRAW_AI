import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Copy,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { formatINR } from './OrderBagDrawer';

export function getMemberInitials(user) {
  const source = (user?.full_name || user?.email || 'DB').trim();
  const parts = source.replace(/@.*$/, '').split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function UserAccountMenu({
  user,
  activePage = 'landing',
  cartCount = 0,
  cartSubtotal = 0,
  onOpenProfile,
  onOpenOrders,
  onOpenChat,
  onOpenBag,
  onLogout,
  onCopyPromo,
}) {
  const [open, setOpen] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const rootRef = useRef(null);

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

  const initials = getMemberInitials(user);
  const displayName = user.full_name || user.email?.split('@')[0] || 'Member';
  const hasAddress = Boolean(user.address?.trim() && user.pincode?.trim());

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('BREW15');
      setCopiedPromo(true);
      onCopyPromo && onCopyPromo();
      setTimeout(() => setCopiedPromo(false), 1800);
    } catch {
      onCopyPromo && onCopyPromo();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open Daily Brew user account menu"
        className={`group inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition-all duration-200 ${
          open
            ? 'bg-[#14161F] border-[#E6B84D]/70 shadow-[0_0_24px_rgba(230,184,77,0.22)]'
            : 'bg-gradient-to-r from-[#13151D]/95 to-[#0D0E14]/95 hover:from-[#181A24] hover:to-[#11131B] border-emerald-400/40 hover:border-[#E6B84D]/60 shadow-[0_6px_22px_rgba(0,0,0,0.45)]'
        }`}
      >
        {/* Monogram Avatar with Live Verified Dot */}
        <span className="relative w-7 h-7 rounded-full bg-gradient-to-br from-[#E6B84D] via-[#D99B26] to-[#DF020B] text-[#050507] font-condensed text-xs font-extrabold tracking-wide flex items-center justify-center shadow-inner shrink-0">
          {initials}
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B0C11] shadow-[0_0_8px_#10B981]"
          />
        </span>

        <span className="hidden sm:flex flex-col items-start leading-none text-left min-w-0">
          <span className="text-[11px] font-semibold text-white max-w-[105px] truncate group-hover:text-[#E6B84D] transition-colors">
            {displayName}
          </span>
          <span className="text-[9px] font-mono text-emerald-300/90 flex items-center gap-1 mt-0.5">
            {user.pincode ? `PIN ${user.pincode}` : 'VERIFIED'}
          </span>
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-white/65 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#E6B84D]' : 'group-hover:text-white'
          }`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2.5 w-[310px] sm:w-[330px] rounded-3xl bg-[#0B0C12]/95 backdrop-blur-2xl border border-white/[0.14] shadow-[0_24px_70px_rgba(0,0,0,0.88)] overflow-hidden z-50"
          >
            {/* Member Identity Header Card */}
            <div className="p-4 bg-gradient-to-br from-[#171822]/90 via-[#0E1017]/95 to-[#090A0E] border-b border-white/10">
              <div className="flex items-start gap-3">
                <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E6B84D] to-[#DF020B] text-[#050507] font-condensed text-lg font-extrabold flex items-center justify-center shrink-0 shadow-[0_8px_20px_rgba(230,184,77,0.22)]">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-condensed uppercase text-xl text-white truncate leading-tight">
                      {displayName}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-bold uppercase tracking-wider text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[#E6B84D]/90 truncate mt-0.5">
                    {user.email}
                  </p>
                  <p className="text-[10px] font-mono text-white/45 mt-0.5">
                    Member ID · DB-CUST-{user.id}
                  </p>
                </div>
              </div>

              {/* Saved Delivery Address Snapshot */}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenProfile && onOpenProfile();
                }}
                className={`mt-3 w-full text-left rounded-2xl px-3 py-2 border transition-colors flex items-start gap-2 ${
                  hasAddress
                    ? 'bg-black/45 border-white/10 hover:border-[#E6B84D]/40'
                    : 'bg-[#E6B84D]/10 border-[#E6B84D]/35 hover:bg-[#E6B84D]/15'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#E6B84D] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#D9D9D9]/60 flex items-center justify-between">
                    <span>{hasAddress ? 'Saved Dispatch Address' : 'Complete Delivery Profile'}</span>
                    {user.pincode && (
                      <span className="text-[#E6B84D] font-bold">PIN {user.pincode}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/85 truncate mt-0.5">
                    {user.address?.trim()
                      ? user.address
                      : 'Add your street address & 6-digit PIN code →'}
                  </p>
                </div>
              </button>
            </div>

            {/* Navigation Menu Actions */}
            <div className="p-2.5 space-y-1">
              {onOpenProfile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenProfile();
                  }}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-medium flex items-center justify-between transition-colors ${
                    activePage === 'profile'
                      ? 'bg-[#E6B84D]/15 text-[#E6B84D] border border-[#E6B84D]/30'
                      : 'text-[#E4E4E7] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <User className="w-4 h-4 text-[#E6B84D]" />
                    <span>User Info, Address &amp; PIN</span>
                  </span>
                  {!hasAddress && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#DF020B]/25 text-[#ff9aa0] text-[9px] font-bold uppercase">
                      Add
                    </span>
                  )}
                </button>
              )}

              {onOpenOrders && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenOrders();
                  }}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-medium flex items-center justify-between transition-colors ${
                    activePage === 'orders'
                      ? 'bg-[#E6B84D]/15 text-[#E6B84D] border border-[#E6B84D]/30'
                      : 'text-[#E4E4E7] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Package className="w-4 h-4 text-[#E6B84D]" />
                    <span>Order History &amp; Tracking</span>
                  </span>
                  <span className="text-[10px] font-mono text-white/45">PostgreSQL</span>
                </button>
              )}

              {onOpenChat && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenChat();
                  }}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-medium flex items-center justify-between transition-colors ${
                    activePage === 'chat'
                      ? 'bg-[#E6B84D]/15 text-[#E6B84D] border border-[#E6B84D]/30'
                      : 'text-[#E4E4E7] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Bot className="w-4 h-4 text-[#E6B84D]" />
                    <span>Brew Buddy AI</span>
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
                </button>
              )}

              {onOpenBag && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenBag();
                  }}
                  className="w-full px-3 py-2.5 rounded-2xl text-xs font-medium text-[#E4E4E7] hover:bg-white/[0.06] hover:text-white flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShoppingBag className="w-4 h-4 text-[#E6B84D]" />
                    <span>Order Bag</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#E6B84D]">
                    {cartCount > 0 ? `${cartCount} · ${formatINR(cartSubtotal)}` : 'Empty'}
                  </span>
                </button>
              )}
            </div>

            {/* Member Benefit & Logout Footer */}
            <div className="px-3 pb-3 pt-1.5 border-t border-white/10 space-y-2">
              <div className="rounded-2xl bg-[#E6B84D]/10 border border-[#E6B84D]/25 px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#E6B84D] shrink-0" />
                  <div className="truncate">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#E6B84D]">
                      BREW15
                    </span>
                    <span className="ml-1.5 text-[10px] text-white/75">15% Off Drops</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-2 py-0.5 rounded-full bg-[#E6B84D] text-[#050507] text-[9px] font-bold uppercase inline-flex items-center gap-1 shrink-0"
                >
                  <Copy className="w-2.5 h-2.5" />
                  <span>{copiedPromo ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout && onLogout();
                }}
                className="w-full py-2.5 px-3 rounded-2xl bg-[#DF020B]/15 hover:bg-[#DF020B] border border-[#DF020B]/35 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
