import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Minus, Plus, ShoppingBag } from 'lucide-react';

const VARIANT_CLASSES = {
  crimson: {
    add: 'bg-[#0F0A0C] hover:border-[#DF020B] text-white border-[#DF020B]/70 shadow-[0_8px_24px_rgba(223,2,11,0.28)]',
    fill: 'bg-gradient-to-r from-[#DF020B] to-[#E6B84D]',
    stepper: 'bg-[#120B0E]/95 border-[#DF020B]/65 text-white',
    btn: 'bg-white/10 hover:bg-[#DF020B] text-white',
    glider: 'bg-gradient-to-r from-[#DF020B]/35 via-[#E6B84D]/35 to-[#DF020B]/35',
    qtyText: 'text-white',
    pip: 'bg-[#DF020B]',
  },
  gold: {
    add: 'bg-[#141008] hover:border-[#E6B84D] text-[#E6B84D] hover:text-white border-[#E6B84D]/75 shadow-[0_8px_24px_rgba(230,184,77,0.24)]',
    fill: 'bg-gradient-to-r from-[#E6B84D] to-[#DF020B]',
    stepper: 'bg-[#151108]/95 border-[#E6B84D]/75 text-white',
    btn: 'bg-[#E6B84D] hover:bg-[#f5cf6e] text-[#050507]',
    glider: 'bg-gradient-to-r from-[#E6B84D]/35 via-white/25 to-[#E6B84D]/35',
    qtyText: 'text-[#E6B84D]',
    pip: 'bg-[#E6B84D]',
  },
  glass: {
    add: 'bg-white/[0.06] hover:border-[#E6B84D] text-white border-white/20',
    fill: 'bg-gradient-to-r from-[#E6B84D] to-[#f2c866]',
    stepper: 'bg-[#0E1016]/95 border-[#E6B84D]/65 text-white',
    btn: 'bg-[#E6B84D] hover:bg-[#f5cf6e] text-[#050507]',
    glider: 'bg-gradient-to-r from-[#E6B84D]/30 via-white/20 to-[#E6B84D]/30',
    qtyText: 'text-[#E6B84D]',
    pip: 'bg-[#E6B84D]',
  },
};

export default function AddToCartControl({
  item,
  cartItems = [],
  onAddToCart,
  onUpdateQty,
  label = 'ADD TO CART',
  variant = 'glass',
  className = '',
}) {
  if (!onAddToCart) return null;
  const variantKey = item.variantKey || `${item.id}::${item.subtitle || 'std'}`;
  const current = cartItems.find((entry) => entry.variantKey === variantKey);
  const qty = current ? current.qty : 0;
  const style = VARIANT_CLASSES[variant] || VARIANT_CLASSES.glass;

  const [pouring, setPouring] = useState(false);
  const [direction, setDirection] = useState(1);
  const [squashNonce, setSquashNonce] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleInitialAdd = (e) => {
    e.stopPropagation();
    if (pouring) return;
    setDirection(1);
    setPouring(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setPouring(false);
      setSquashNonce((n) => n + 1);
      onAddToCart({ ...item, variantKey });
    }, 260);
  };

  const handleIncrease = (e) => {
    e.stopPropagation();
    setDirection(1);
    setSquashNonce((n) => n + 1);
    onUpdateQty
      ? onUpdateQty(variantKey, qty + 1)
      : onAddToCart({ ...item, variantKey });
  };

  const handleDecrease = (e) => {
    e.stopPropagation();
    setDirection(-1);
    setSquashNonce((n) => n + 1);
    onUpdateQty && onUpdateQty(variantKey, qty - 1);
  };

  return (
    <motion.div
      layout
      onClick={(e) => e.stopPropagation()}
      className={`relative inline-flex items-center ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {qty === 0 ? (
          <motion.button
            key="pour-add-btn"
            type="button"
            initial={{ opacity: 0, width: 'auto', scale: 0.92 }}
            animate={{ opacity: 1, scale: pouring ? 0.96 : 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onClick={handleInitialAdd}
            className={`group relative overflow-hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[11px] font-bold uppercase tracking-wider transition-colors ${style.add}`}
          >
            {/* Left-to-right Crema Pour Curtain */}
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: pouring ? 1 : 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-none absolute inset-0 origin-left ${style.fill}`}
            />
            <motion.span
              animate={pouring ? { rotateY: 180 } : { rotateY: 0 }}
              transition={{ duration: 0.24 }}
              className="relative z-10 flex items-center"
            >
              {pouring ? (
                <Coffee className="w-3.5 h-3.5 text-white" />
              ) : (
                <ShoppingBag className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-y-[-1px]" />
              )}
            </motion.span>
            <span className={`relative z-10 ${pouring ? 'text-white' : ''}`}>
              {pouring ? 'POURING...' : label}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="elastic-capsule"
            initial={{ opacity: 0, scaleX: 0.65 }}
            animate={{
              opacity: 1,
              scaleX: squashNonce > 0 ? [1, 1.09, 0.96, 1] : 1,
              scaleY: squashNonce > 0 ? [1, 0.9, 1.04, 1] : 1,
            }}
            exit={{ opacity: 0, scaleX: 0.65 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`relative overflow-hidden inline-flex flex-col items-center p-1 rounded-full border backdrop-blur-xl ${style.stepper}`}
          >
            {/* Horizontal gliding energy track */}
            <AnimatePresence>
              <motion.span
                key={`glider-${squashNonce}`}
                aria-hidden="true"
                initial={{ x: direction > 0 ? '-65%' : '65%', opacity: 0.95 }}
                animate={{ x: direction > 0 ? '65%' : '-65%', opacity: 0 }}
                transition={{ duration: 0.34, ease: 'easeOut' }}
                className={`pointer-events-none absolute inset-0 ${style.glider}`}
              />
            </AnimatePresence>

            <div className="relative z-10 flex items-center gap-1.5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.8 }}
                aria-label={`Decrease quantity of ${item.title}`}
                onClick={handleDecrease}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${style.btn}`}
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </motion.button>

              <div className="relative min-w-[28px] h-6 flex flex-col items-center justify-center overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={qty}
                    initial={{
                      x: direction > 0 ? 14 : -14,
                      opacity: 0,
                      filter: 'blur(4px)',
                    }}
                    animate={{
                      x: 0,
                      opacity: 1,
                      filter: 'blur(0px)',
                    }}
                    exit={{
                      x: direction > 0 ? -14 : 14,
                      opacity: 0,
                      filter: 'blur(4px)',
                    }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    aria-label={`${item.title} quantity`}
                    className={`inline-block font-mono text-sm font-extrabold tabular-nums leading-none ${style.qtyText}`}
                  >
                    {qty}
                  </motion.span>
                </AnimatePresence>
                {/* Quantity density micro-pips */}
                <div className="flex items-center gap-0.5 mt-0.5">
                  {Array.from({ length: Math.min(qty, 4) }, (_, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`w-1 h-1 rounded-full ${style.pip}`}
                    />
                  ))}
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.8 }}
                aria-label={`Increase quantity of ${item.title}`}
                onClick={handleIncrease}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${style.btn}`}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
