import { AnimatePresence, motion } from 'framer-motion';
import { Clock, X } from 'lucide-react';
import {
  extractOrderIdTag,
  formatShortTimestamp,
  resolveNotificationTemplate,
} from '../utils/notificationTemplates';
import { resolveCatalogItemForTitle } from '../utils/catalogResolver';

export default function NotificationBanner({ notification, onDismiss }) {
  const tpl = notification ? resolveNotificationTemplate(notification) : null;
  const orderTag = notification ? extractOrderIdTag(notification) : '';
  const timeText = notification
    ? formatShortTimestamp(notification.created_at || new Date().toISOString())
    : '';
  const combined = notification ? `${notification.title || ''} ${notification.message || ''}` : '';
  const hasCoffeeMention =
    /\b(cold brew|hazelnut|instant|beans|kofee|cup|espresso|arabica|emerald|terracotta|caramel|vietnam)\b/i.test(
      combined
    );
  const matchedProduct = hasCoffeeMention ? resolveCatalogItemForTitle(combined) : null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-5 right-5 z-[85] w-[calc(100%-2.5rem)] max-w-[430px]"
    >
      <AnimatePresence mode="wait">
        {notification && tpl && (
          <motion.div
            key={notification.id || `${notification.type}-${notification.message}`}
            role={notification.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, x: 32, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, y: -8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl ${tpl.shellBg} border-2 ${tpl.border} ${tpl.glow} text-left`}
          >
            <div className="p-4 flex items-start gap-3.5">
              {/* Clear Product Thumbnail OR Icon Badge */}
              {(() => {
                const Icon = tpl.Icon;
                return matchedProduct?.image ? (
                  <div className="relative w-12 h-12 rounded-xl bg-black/45 border border-white/30 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={matchedProduct.image}
                      alt={matchedProduct.title}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                ) : (
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tpl.iconRing}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                );
              })()}

              {/* Clean, High-Contrast Text Content */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase tracking-wide ${tpl.tagClass}`}
                    >
                      {tpl.tag}
                    </span>
                    {orderTag && (
                      <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/25 text-[10px] font-mono font-bold text-white">
                        {orderTag}
                      </span>
                    )}
                  </div>

                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      aria-label="Dismiss notification"
                      className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {notification.title && (
                  <div className="text-sm font-bold text-white leading-snug">
                    {notification.title}
                  </div>
                )}

                <p className="text-[12.5px] leading-relaxed text-white/95 break-words">
                  {notification.message}
                </p>

                <div className="inline-flex items-center gap-1.5 text-[11px] text-white/80 pt-0.5">
                  <Clock className="w-3 h-3 text-white" />
                  <span>{timeText}</span>
                </div>
              </div>
            </div>

            {/* Clean Progress Bar */}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: (notification.durationMs || 5000) / 1000, ease: 'linear' }}
              className={`h-1 origin-left ${tpl.bar}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
