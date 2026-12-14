import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * High-FPS 2D canvas black loading curtain:
 * - Pure #000000 black background with a 100% transparent coffee-bean cutout (zero glass overlay)
 * - Dark #000000 center roast crease line across the open bean window (zero colored borders)
 * - Starts larger than the viewport (MAX), shrinks smoothly at 60-120fps to compact MIN size
 * - Reveals DAILY BREW company text underneath the bean before smoothly fading out
 */
export default function BrandIntroCurtain() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    // Bean base geometry fits inside [-72..72, -86..86] -> scale so it starts well outside screen
    let maxScale = Math.max(10, Math.hypot(vw, vh) / 95);
    const minScale = 0.56;
    const settleDelayMs = 110; // Let initial Three.js / hero mount settle so shrink runs lag-free
    const shrinkDurationMs = 1100;
    const mountTime = performance.now();
    let rafId = 0;
    let latestScale = maxScale;

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      maxScale = Math.max(10, Math.hypot(vw, vh) / 95);
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
    };
    resizeCanvas();

    const drawFrame = (scaleVal) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      // Solid black overlay outside the bean window
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(vw * 0.5, vh * 0.5);
      ctx.scale(scaleVal, scaleVal);
      ctx.rotate((-18 * Math.PI) / 180);

      // Clear transparent coffee-bean hole (shows real backed website inside)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(0, -86);
      ctx.bezierCurveTo(50, -86, 74, -46, 72, 0);
      ctx.bezierCurveTo(70, 48, 40, 86, 0, 86);
      ctx.bezierCurveTo(-40, 86, -70, 48, -72, 0);
      ctx.bezierCurveTo(-74, -46, -50, -86, 0, -86);
      ctx.closePath();
      ctx.fill();

      // Dark black middle roast crease line dividing the bean opening cleanly
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, -83);
      ctx.bezierCurveTo(-16, -48, -16, -22, 0, 0);
      ctx.bezierCurveTo(16, 22, 16, 48, -1, 83);
      ctx.stroke();

      ctx.restore();
    };

    const onResize = () => {
      resizeCanvas();
      drawFrame(latestScale);
    };
    window.addEventListener('resize', onResize);

    // Draw initial frame synchronously
    drawFrame(maxScale);

    const tick = (now) => {
      const elapsed = Math.max(0, now - mountTime - settleDelayMs);
      const t = Math.min(1, elapsed / shrinkDurationMs);
      const eased = 1 - Math.pow(1 - t, 3.5);
      latestScale = maxScale + (minScale - maxScale) * eased;
      drawFrame(latestScale);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    const hideTimer = setTimeout(() => setVisible(false), 2350);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(hideTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[90] pointer-events-none overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-full pointer-events-none"
          />

          {/* Company Text Appears Beneath the Compact Bean Cutout */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{
              delay: 0.96,
              duration: 0.48,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ top: 'calc(50% + 70px)' }}
            className="absolute inset-x-0 flex justify-center select-none pointer-events-none"
          >
            <div className="font-condensed uppercase text-3xl sm:text-4xl font-bold text-white tracking-[0.24em]">
              DAILY <span className="text-[#E6B84D]">BREW</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
