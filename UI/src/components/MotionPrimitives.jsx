import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

/**
 * Animmaster + COVA inspired Blur-to-Sharp word reveal on scroll entry.
 */
export function BlurRevealText({ text, className = '', delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const words = text.split(' ');

  return (
    <span ref={ref} className={`inline-flex flex-wrap ${className}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden mr-[0.26em] last:mr-0 py-[0.04em]">
          <motion.span
            initial={{ opacity: 0.15, y: '95%' }}
            animate={inView ? { opacity: 1, y: '0%' } : {}}
            transition={{
              duration: 0.46,
              delay: delay + idx * 0.032,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-block will-change-transform"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Animmaster inspired Redacted Block-Wipe text reveal.
 */
export function RedactedReveal({ children, className = '', barColor = '#DF020B' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <span ref={ref} className={`relative inline-block overflow-hidden ${className}`}>
      <motion.span
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ duration: 0.05, delay: 0.3 }}
      >
        {children}
      </motion.span>
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0, originX: 0 }}
        animate={
          inView
            ? {
                scaleX: [0, 1, 1, 0],
                originX: [0, 0, 1, 1],
              }
            : {}
        }
        transition={{ duration: 0.72, times: [0, 0.4, 0.55, 1], ease: [0.65, 0, 0.35, 1] }}
        style={{ backgroundColor: barColor }}
        className="absolute inset-0 z-10 pointer-events-none"
      />
    </span>
  );
}

/**
 * OriginKit inspired Bloom Wave continuous + interactive character wave text.
 */
export function BloomWaveText({
  text,
  className = '',
  continuous = true,
  accentColor = '#E6B84D',
}) {
  const words = text.split(' ');
  let charCounter = 0;

  return (
    <span className={`group inline-flex flex-wrap cursor-default ${className}`}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-flex whitespace-nowrap mr-[0.26em] last:mr-0">
          {word.split('').map((char, cIdx) => {
            const delayIdx = charCounter++;
            return (
              <motion.span
                key={cIdx}
                animate={
                  continuous
                    ? {
                        y: [0, -5, 0],
                        color: [accentColor, '#FFFFFF', accentColor],
                      }
                    : { color: accentColor }
                }
                transition={
                  continuous
                    ? {
                        y: {
                          duration: 2.6,
                          delay: delayIdx * 0.075,
                          repeat: Infinity,
                          repeatDelay: 1.2,
                          ease: 'easeInOut',
                        },
                        color: {
                          duration: 2.6,
                          delay: delayIdx * 0.075,
                          repeat: Infinity,
                          repeatDelay: 1.2,
                          ease: 'easeInOut',
                        },
                      }
                    : { duration: 0.8 }
                }
                whileHover={{ y: -7, scale: 1.1, color: '#FFFFFF' }}
                className="inline-block will-change-transform"
              >
                {char}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/**
 * OriginKit inspired Rolling Odometer Counter on scroll.
 */
export function RollingCounter({ value, suffix = '', className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(eased * value));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref} className={className}>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

/**
 * OriginKit inspired 3D Tilt + Pointer Specular Spotlight Card.
 */
export function TiltSpotlightCard({ children, className = '', onClick }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 10,
      gx: px * 100,
      gy: py * 100,
    });
  };

  return (
    <div
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms ease-out',
      }}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle 240px at ${tilt.gx}% ${tilt.gy}%, rgba(230, 184, 77, 0.14), rgba(223, 2, 11, 0.08) 45%, transparent 75%)`,
        }}
      />
      {children}
    </div>
  );
}

/**
 * COVA-style Pill CTA with embedded circular arrow badge.
 */
export function CovaPillButton({
  label,
  variant = 'crimson', // 'crimson' | 'gold' | 'glass'
  onClick,
  href,
  type,
  disabled = false,
  loading = false,
  className = '',
}) {
  const styles = {
    crimson: {
      wrap: 'bg-[#DF020B] hover:bg-[#ff1620] text-white shadow-[0_0_28px_rgba(223,2,11,0.4)]',
      circle: 'bg-white text-[#050507]',
    },
    gold: {
      wrap: 'bg-[#E6B84D] hover:bg-[#f2c866] text-[#050507] shadow-[0_0_24px_rgba(230,184,77,0.3)]',
      circle: 'bg-[#050507] text-[#E6B84D]',
    },
    glass: {
      wrap: 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white backdrop-blur-md',
      circle: 'bg-[#DF020B] text-white',
    },
  }[variant];

  const isDisabled = disabled || loading;

  const inner = (
    <>
      <span className="font-condensed uppercase tracking-wide text-sm sm:text-base leading-none pl-1">
        {label}
      </span>
      <span
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform duration-300 ${
          loading ? '' : 'group-hover:rotate-[-35deg]'
        } ${styles.circle}`}
      >
        {loading ? (
          <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
        ) : (
          <ArrowRight className="w-3.5 h-3.5 stroke-[2.4]" />
        )}
      </span>
    </>
  );

  const base = `group inline-flex items-center justify-between gap-3 pl-5 pr-1.5 py-1.5 rounded-full transition-all duration-300 active:scale-[0.97] disabled:opacity-65 disabled:cursor-not-allowed ${styles.wrap} ${className}`;

  if (onClick || type) {
    return (
      <button
        type={type || 'button'}
        onClick={onClick}
        disabled={isDisabled}
        className={base}
      >
        {inner}
      </button>
    );
  }
  return (
    <a href={href || '#menu'} className={base}>
      {inner}
    </a>
  );
}

/**
 * High-impact staggered per-letter mask reveal + optional shimmer sweep for hero headlines.
 */
export function KineticMaskTitle({
  text,
  className = '',
  delay = 0,
  shimmer = false,
  blurCascade = false,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const words = text.split(' ');
  let charIndex = 0;

  return (
    <span ref={ref} className={`inline-flex flex-wrap justify-center ${className}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-flex overflow-hidden mr-[0.26em] last:mr-0 py-[0.06em]">
          {word.split('').map((char, cIdx) => {
            const step = charIndex++;
            return (
              <motion.span
                key={`${word}-${cIdx}`}
                initial={
                  blurCascade
                    ? { y: '90%', scale: 1.24, filter: 'blur(10px)', opacity: 0 }
                    : { y: '115%', rotateX: 35, opacity: 0 }
                }
                animate={
                  inView
                    ? blurCascade
                      ? { y: '0%', scale: 1, filter: 'blur(0px)', opacity: 1 }
                      : { y: '0%', rotateX: 0, opacity: 1 }
                    : {}
                }
                transition={{
                  duration: blurCascade ? 0.68 : 0.56,
                  delay: delay + step * 0.032,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -4, scale: 1.06, transition: { duration: 0.18 } }}
                className={`inline-block will-change-transform ${shimmer ? 'animate-hero-shimmer' : ''}`}
                style={shimmer ? { animationDelay: `${step * 0.045}s` } : undefined}
              >
                {char}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/**
 * Floating GPU cutout animator with entrance rise, subtle levitation, and magnetic hover scale.
 */
export function ParallaxFloatImage({
  src,
  alt,
  className = '',
  delay = 0,
  floatRange = 6,
  onClick,
  loading = 'eager',
}) {
  return (
    <motion.div
      initial={{ opacity: 1, y: 10, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.45, delay: Math.min(delay, 0.2), ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center justify-center"
    >
      <motion.img
        src={src}
        alt={alt}
        loading={loading}
        onClick={onClick}
        animate={{ y: [0, -floatRange, 0] }}
        transition={{ duration: 4.5 + delay * 2, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.07, rotate: -3 }}
        className={className}
      />
    </motion.div>
  );
}

/**
 * COVA-style Section Eyebrow Pill with glowing dot.
 */
export function SectionEyebrow({ label, dotColor = '#DF020B' }) {
  return (
    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D9D9D9]">
      <span
        className="w-2 h-2 rounded-full animate-pulse"
        style={{ backgroundColor: dotColor, boxShadow: `0 0 10px ${dotColor}` }}
      />
      {label}
    </span>
  );
}
