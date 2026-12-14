import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import UserAccountMenu from './UserAccountMenu';
import NotificationBellMenu from './NotificationBellMenu';

export default function SubpageHeader({
  activePage = 'profile',
  user = null,
  csrfToken = '',
  notifRefreshKey = 0,
  cartCount = 0,
  cartSubtotal = 0,
  onBack,
  onOpenProfile,
  onOpenOrders,
  onOpenChat,
  onOpenBag,
  onLogout,
  leftSlot = null,
  rightSlot = null,
  maxWidthClass = 'max-w-[1260px]',
}) {
  const tabs = [
    ...(user
      ? [
          { id: 'profile', label: 'User Info', icon: User, onClick: onOpenProfile },
          { id: 'orders', label: 'Order History', icon: Package, onClick: onOpenOrders },
        ]
      : []),
    { id: 'chat', label: 'Brew Buddy', icon: Bot, onClick: onOpenChat },
  ];

  return (
    <header className="sticky top-3 z-30 w-full px-1 sm:px-2">
      <motion.div
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className={`${maxWidthClass} mx-auto w-full rounded-full bg-[#090A0F]/88 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_50px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] px-3 sm:px-5 py-2 flex items-center justify-between gap-2.5`}
      >
        {/* Left: Back to Storefront + Optional Slot */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span className="hidden sm:inline">Storefront</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 pl-1 pr-2 border-l border-white/10">
            <span className="w-2 h-2 rounded-full bg-[#DF020B] shadow-[0_0_10px_#DF020B]" />
            <span className="font-condensed uppercase text-base tracking-tight text-white">
              DAILY <span className="text-[#DF020B]">BREW</span>
            </span>
          </div>

          {leftSlot}
        </div>

        {/* Center Segmented Studio Navigation Dock */}
        <nav
          aria-label="Member sections"
          className="flex items-center gap-1 rounded-full bg-white/[0.03] border border-white/[0.08] p-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activePage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                disabled={isActive}
                className={`relative px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'text-[#050507]'
                    : 'text-[#D9D9D9]/80 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="subpage-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E6B84D] to-[#f1cc6b] -z-0 shadow-[0_4px_14px_rgba(230,184,77,0.3)]"
                  />
                )}
                <Icon className={`relative z-10 w-3.5 h-3.5 ${isActive ? 'text-[#050507]' : 'text-[#E6B84D]'}`} />
                <span className="relative z-10 hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}

          {onOpenBag && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onOpenBag}
              className="relative px-3 py-1.5 rounded-full text-[11px] font-semibold text-white hover:bg-white/[0.08] inline-flex items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E6B84D]" />
              <motion.span
                key={cartCount}
                initial={{ scale: 1.3, color: '#E6B84D' }}
                animate={{ scale: 1, color: '#FFFFFF' }}
                transition={{ type: 'spring', stiffness: 440, damping: 20 }}
                className="tabular-nums"
              >
                Bag ({cartCount})
              </motion.span>
            </motion.button>
          )}
        </nav>

        {/* Right: Optional Info Slot + Notification Bell + User Account Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          {user && (
            <NotificationBellMenu
              user={user}
              csrfToken={csrfToken}
              refreshKey={notifRefreshKey}
              onOpenOrders={onOpenOrders}
            />
          )}
          {user && (
            <UserAccountMenu
              user={user}
              activePage={activePage}
              cartCount={cartCount}
              cartSubtotal={cartSubtotal}
              onOpenProfile={onOpenProfile}
              onOpenOrders={onOpenOrders}
              onOpenChat={onOpenChat}
              onOpenBag={onOpenBag}
              onLogout={onLogout}
            />
          )}
        </div>
      </motion.div>
    </header>
  );
}
