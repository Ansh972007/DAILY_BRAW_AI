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
      className="pointer-events-none fixed top-5 right-5 z-[85] w-[calc(100%-2.5rem)] max-w-[440px]"
    >
      <AnimatePresence mode="wait">
        {notification && tpl && (
          <motion.div
            key={notification.id || `${notification.type}-${notification.message}`}
            role={notification.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, x: 40, y: -12, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 28, y: -8, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 430, damping: 28 }}
            className="pointer-events-auto relative rounded-[26px] p-[1.5px] overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${tpl.accentHex}CC, rgba(255,255,255,0.16) 52%, ${tpl.accentHex}66)`,
            }}
          >
            <div
              className={`relative overflow-hidden rounded-[24.5px] ${tpl.shellBg} ${tpl.glow} backdrop-blur-3xl text-left`}
            >
              {/* Atmospheric Mesh Gradient */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ background: tpl.meshStyle }}
              />

              {/* Entrance Light Sweep */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%' }}
                animate={{ x: '240%' }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-18deg]"
              />

              {/* Top Editorial Header Strip */}
              <div className="relative z-10 px-4 pt-3 pb-2 border-b border-white/[0.08] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[9px] font-mono uppercase tracking-[0.16em] font-bold truncate ${tpl.tagClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${tpl.dotColor} animate-ping`} />
                    {tpl.tag}
                  </span>
                  {orderTag && (
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.12] border border-white/20 text-[9.5px] font-mono font-bold text-white shrink-0">
                      {orderTag}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-mono text-white/75">
                    <Clock className="w-2.5 h-2.5" style={{ color: tpl.accentHex }} />
                    {timeText}
                  </span>
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      aria-label="Dismiss notification"
                      className="w-6 h-6 rounded-full bg-white/[0.08] hover:bg-white/[0.2] border border-white/15 flex items-center justify-center text-white/75 hover:text-white transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Body: Multi-Ring Icon Reactor OR Matched Product Thumbnail + Copy */}
              {(() => {
                const Icon = tpl.Icon;
                return (
                  <div className="relative z-10 px-4 py-3.5 flex items-center gap-3.5">
                    {matchedProduct?.image ? (
                      <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-b from-white/[0.08] to-black/90 border border-white/20 p-1 flex items-center justify-center shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.5)]">
                        <img
                          src={matchedProduct.image}
                          alt={matchedProduct.title}
                          className="h-full w-auto object-contain"
                        />
                        <span
                          className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br ${tpl.iconRing} border flex items-center justify-center shadow`}
                        >
                          <Icon className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    ) : (
                      <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                        <span
                          className="absolute inset-0 rounded-2xl animate-pulse opacity-35 blur-[4px]"
                          style={{ backgroundColor: tpl.accentHex }}
                        />
                        <div
                          className={`relative w-11 h-11 rounded-2xl bg-gradient-to-br ${tpl.iconRing} border flex items-center justify-center`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      {notification.title && (
                        <div className="font-condensed uppercase text-lg tracking-wide leading-tight text-white">
                          {notification.title}
                        </div>
                      )}
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#E4E4E7]/90 break-words">
                        {notification.message}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Luminous Progress Bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: (notification.durationMs || 5000) / 1000, ease: 'linear' }}
                className={`h-[3px] origin-left ${tpl.bar}`}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
