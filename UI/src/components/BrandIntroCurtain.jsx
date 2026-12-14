import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Sleek obsidian reveal curtain that opens smoothly on initial entry without delaying interaction.
 */
export default function BrandIntroCurtain() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), 780);
    return () => clearTimeout(t);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ y: 0 }}
          exit={{ y: '-105%' }}
          transition={{ duration: 0.72, ease: [0.77, 0, 0.175, 1] }}
          className="fixed inset-0 z-[90] pointer-events-none bg-[#050507] flex flex-col items-center justify-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, letterSpacing: '0.28em' }}
            animate={{ opacity: 1, scale: 1, letterSpacing: '0.06em' }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="font-condensed uppercase text-5xl sm:text-7xl text-white flex items-center gap-3"
          >
            <span className="w-3 h-3 rounded-full bg-[#DF020B] shadow-[0_0_24px_#DF020B]" />
            <span>COFFEE</span>
            <span className="text-[#E6B84D]">RISE</span>
          </motion.div>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 w-44 h-[2px] origin-center bg-gradient-to-r from-transparent via-[#DF020B] to-transparent"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
