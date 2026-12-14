import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    border: 'border-emerald-400/45',
    bg: 'bg-[#081510]/95',
    glow: 'shadow-[0_18px_50px_rgba(16,185,129,0.22)]',
    iconColor: 'text-emerald-400',
    titleColor: 'text-emerald-300',
    bar: 'bg-emerald-400',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-[#DF020B]/60',
    bg: 'bg-[#18090B]/95',
    glow: 'shadow-[0_18px_50px_rgba(223,2,11,0.28)]',
    iconColor: 'text-[#ff5c63]',
    titleColor: 'text-[#ff8f94]',
    bar: 'bg-[#DF020B]',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-[#E6B84D]/50',
    bg: 'bg-[#14110A]/95',
    glow: 'shadow-[0_18px_50px_rgba(230,184,77,0.2)]',
    iconColor: 'text-[#E6B84D]',
    titleColor: 'text-[#E6B84D]',
    bar: 'bg-[#E6B84D]',
    Icon: Info,
  },
};

export default function NotificationBanner({ notification, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm"
    >
      <AnimatePresence mode="wait">
        {notification && (
          <motion.div
            key={notification.id || `${notification.type}-${notification.message}`}
            role={notification.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl border backdrop-blur-2xl px-4 py-3.5 text-left ${
              (STYLES[notification.type] || STYLES.info).border
            } ${(STYLES[notification.type] || STYLES.info).bg} ${
              (STYLES[notification.type] || STYLES.info).glow
            }`}
          >
            {(() => {
              const cfg = STYLES[notification.type] || STYLES.info;
              const Icon = cfg.Icon;
              return (
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
                  <div className="flex-1 min-w-0">
                    {notification.title && (
                      <div className={`text-xs font-bold uppercase tracking-wider ${cfg.titleColor}`}>
                        {notification.title}
                      </div>
                    )}
                    <p className="mt-0.5 text-xs leading-relaxed text-white/90 break-words">
                      {notification.message}
                    </p>
                  </div>
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      aria-label="Dismiss notification"
                      className="p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })()}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: (notification.durationMs || 5000) / 1000, ease: 'linear' }}
              className={`absolute bottom-0 left-0 right-0 h-[2px] origin-left ${
                (STYLES[notification.type] || STYLES.info).bar
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
