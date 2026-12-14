import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import EmberCanvas from './EmberCanvas';
import CrimsonPillButton from './CrimsonPillButton';
import { ALL_ANGLE_CUTOUTS } from '../data/coffeeData';

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection({ onOpenModal }) {
  const sectionRef = useRef(null);
  const titleRef = useRef(null);
  const stageRef = useRef(null);
  const [mode, setMode] = useState('video'); // 'video' | '360'
  const [angleIdx, setAngleIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const dragStartX = useRef(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 38,
        opacity: 0,
        duration: 1.0,
        stagger: 0.12,
        ease: 'power3.out',
      });

      gsap.to(titleRef.current, {
        yPercent: 20,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.85,
        },
      });

      gsap.to(stageRef.current, {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.85,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 14 });

    if (mode === '360' && dragStartX.current !== null) {
      const dx = e.clientX - dragStartX.current;
      if (Math.abs(dx) > 20) {
        const step = dx > 0 ? 1 : -1;
        setAngleIdx((prev) => (prev + step + ALL_ANGLE_CUTOUTS.length) % ALL_ANGLE_CUTOUTS.length);
        dragStartX.current = e.clientX;
      }
    }
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setTilt({ rx: 0, ry: 0 });
        dragStartX.current = null;
      }}
      onPointerUp={() => {
        dragStartX.current = null;
      }}
      className="relative min-h-[100svh] w-full bg-[#050505] pt-20 sm:pt-24 pb-10 sm:pb-14 px-4 sm:px-8 flex flex-col justify-between overflow-hidden"
    >
      {/* Subtle Ambient Morning Espresso Bar Film Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-[0.16]"
      >
        <video
          src="/assets/videos/cafe-mood.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="w-full h-full object-cover scale-105 blur-[2px] saturate-150"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 75% at 50% 55%, rgba(5,5,5,0.45) 0%, #050505 88%)',
          }}
        />
      </div>

      {/* WebGL Three.js Atmospheric Ember Particles */}
      <EmberCanvas className="absolute inset-0 z-0 opacity-95" intensity={1.25} />

      {/* Crimson + Deep Amber Studio Backglow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 58%, rgba(223, 2, 11, 0.42) 0%, rgba(180, 24, 8, 0.2) 42%, rgba(5, 5, 5, 0) 76%)',
        }}
      />

      {/* Top Row: Left Intro Copy matching Behance Col 1 */}
      <div className="relative z-20 editorial-grid w-full">
        <div className="hero-stagger max-w-[270px] pt-2 sm:pt-6">
          <p className="font-sans text-sm sm:text-base leading-snug text-[#D9D9D9]">
            Kickstart your day with
            <br />
            <span className="text-white font-medium">&ldquo;Coffee Rise: Morning energy&rdquo;</span>
          </p>
        </div>
      </div>

      {/* Center Stage: Giant Display Typography + Massive Pouring/Ice Video & 360 Cup */}
      <div className="relative z-10 my-auto py-4 sm:py-2 flex flex-col items-center justify-center">
        {/* Rotating Circular Micro-Text Ring (from Behance Hero) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[52%] w-[360px] h-[360px] sm:w-[580px] sm:h-[580px] lg:w-[680px] lg:h-[680px] opacity-45"
        >
          <svg viewBox="0 0 400 400" className="w-full h-full animate-slow-spin">
            <defs>
              <path
                id="heroCirclePath"
                d="M 200, 200 m -166, 0 a 166,166 0 1,1 332,0 a 166,166 0 1,1 -332,0"
              />
            </defs>
            <text
              fill="#D9D9D9"
              fontSize="9.8"
              letterSpacing="8"
              className="font-sans uppercase"
            >
              <textPath href="#heroCirclePath">
                COFFEE RISE : MORNING ENERGY • PURE BLACK ROAST • EDITION 088 •
              </textPath>
            </text>
          </svg>
        </div>

        {/* Massive "Coffee Rise" Title Behind Product */}
        <h1
          ref={titleRef}
          className="hero-stagger relative z-10 font-display font-bold text-white text-center select-none leading-[0.84] tracking-[-0.045em] text-[22vw] sm:text-[15.5vw] lg:text-[min(15vw,230px)]"
        >
          <span className="block sm:inline">Coffee</span>{' '}
          <span className="block sm:inline">Rise</span>
        </h1>

        {/* Centerpiece Interactive 3D Stage — Scaled Up for Commanding Hero Presence */}
        <div
          ref={stageRef}
          className="relative z-20 -mt-12 sm:-mt-32 lg:-mt-44 flex flex-col items-center"
          style={{
            perspective: '1200px',
          }}
        >
          <div
            onPointerDown={(e) => {
              if (mode === '360') dragStartX.current = e.clientX;
            }}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 160ms ease-out',
            }}
            className={`relative flex items-center justify-center ${
              mode === '360' ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            {/* Electric Blue Top Rim + Intense Crimson/Orange Bottom Bounce Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full blur-2xl opacity-65"
              style={{
                background: 'radial-gradient(circle, rgba(56,189,248,0.52), transparent 72%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-96 h-40 rounded-full blur-3xl opacity-95"
              style={{
                background:
                  'radial-gradient(circle, rgba(223,2,11,0.85), rgba(255,95,31,0.48) 46%, transparent 76%)',
              }}
            />

            {/* Keep video mounted so toggling modes never aborts media stream */}
            <div
              className={`w-[420px] sm:w-[740px] lg:w-[960px] aspect-[864/496] flex items-center justify-center ${
                mode === 'video'
                  ? 'relative opacity-100'
                  : 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 invisible pointer-events-none'
              }`}
            >
              <video
                src="/assets/videos/coffee-pour.mp4"
                poster="/assets/frames/pour-ice.png"
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="w-full h-full object-contain scale-110 sm:scale-[1.18] video-vignette-mask mix-blend-lighten contrast-[1.34] brightness-[0.95] pointer-events-none select-none"
              />
            </div>

            {mode === '360' && (
              <div className="relative h-[340px] sm:h-[460px] lg:h-[540px] flex items-center justify-center select-none -rotate-[9deg]">
                <img
                  src={ALL_ANGLE_CUTOUTS[angleIdx]}
                  alt={`Black coffee cup studio angle ${angleIdx + 1}`}
                  draggable={false}
                  className="h-full w-auto object-contain drop-shadow-[0_32px_55px_rgba(223,2,11,0.42)] transition-transform duration-150"
                />
              </div>
            )}
          </div>

          {/* Sleek Mode Toggle Pill */}
          <div className="relative z-30 mt-3 sm:mt-4 inline-flex items-center gap-1 p-1 rounded-full bg-black/70 border border-white/15 backdrop-blur-md shadow-xl">
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`px-4 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                mode === 'video'
                  ? 'bg-[#DF020B] text-[#050505] font-semibold shadow-[0_0_14px_rgba(223,2,11,0.6)]'
                  : 'text-[#D9D9D9]/80 hover:text-white'
              }`}
            >
              Pour &amp; Ice Video
            </button>
            <button
              type="button"
              onClick={() => setMode('360')}
              className={`px-4 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                mode === '360'
                  ? 'bg-[#DF020B] text-[#050505] font-semibold shadow-[0_0_14px_rgba(223,2,11,0.6)]'
                  : 'text-[#D9D9D9]/80 hover:text-white'
              }`}
            >
              360° Cup ({angleIdx + 1}/9)
            </button>
          </div>
          {mode === '360' && (
            <p className="mt-1.5 text-[11px] text-[#D9D9D9]/65 tracking-wide">
              Drag horizontally to rotate all 9 studio angles
            </p>
          )}
        </div>
      </div>

      {/* Sculpted Crimson-Lit Basalt Rock Peak & Wild Grass Silhouettes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-32 sm:h-40 z-10 opacity-95"
      >
        <defs>
          <linearGradient id="rockGlow" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#ff3b1f" stopOpacity="0.72" />
            <stop offset="32%" stopColor="#DF020B" stopOpacity="0.45" />
            <stop offset="72%" stopColor="#140606" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#050505" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="rockFacet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff4d1a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#050505" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path
          d="M0 260 L0 228 L240 212 L470 184 L625 112 L720 44 L820 116 L995 186 L1240 214 L1440 228 L1440 260 Z"
          fill="url(#rockGlow)"
        />
        <path
          d="M720 44 L820 116 L760 220 L660 220 Z"
          fill="url(#rockFacet)"
          opacity="0.55"
        />
        {/* Wild grass blades matching Behance horizon */}
        <g stroke="#DF020B" strokeLinecap="round" fill="none">
          <path d="M310 225 Q320 140 296 72" strokeWidth="1.6" strokeOpacity="0.65" />
          <path d="M335 222 Q350 150 364 95" strokeWidth="1.3" strokeOpacity="0.55" />
          <path d="M385 218 Q392 162 378 115" strokeWidth="1.2" strokeOpacity="0.45" />
          <path d="M1015 215 Q1034 125 1072 48" strokeWidth="1.8" strokeOpacity="0.7" />
          <path d="M1045 218 Q1060 142 1088 74" strokeWidth="1.4" strokeOpacity="0.6" />
          <path d="M1082 222 Q1098 164 1118 112" strokeWidth="1.2" strokeOpacity="0.5" />
        </g>
      </svg>

      {/* Bottom Row: Micro Metadata + Crimson Open CTA Pill */}
      <div className="relative z-20 editorial-grid w-full items-end gap-y-4">
        <div className="lg:col-start-3 text-[11px] sm:text-xs text-[#D9D9D9]/70">
          <span className="text-white font-semibold mr-2">2026</span>
          Black Coffee Edition. Limited morning roast 088. Batch 14
        </div>
        <div className="lg:col-start-4 flex justify-start sm:justify-end">
          <CrimsonPillButton
            label="Order Now"
            onClick={() =>
              onOpenModal
                ? onOpenModal()
                : document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' })
            }
          />
        </div>
      </div>
    </section>
  );
}
