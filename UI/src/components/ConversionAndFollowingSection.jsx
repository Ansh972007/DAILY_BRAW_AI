import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CrimsonPillButton from './CrimsonPillButton';

gsap.registerPlugin(ScrollTrigger);

export default function ConversionAndFollowingSection({ onOpenModal }) {
  const bannerRef = useRef(null);
  const cupRef = useRef(null);
  const lidRef = useRef(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !bannerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(cupRef.current, {
        y: -36,
        rotation: 14,
        ease: 'none',
        scrollTrigger: {
          trigger: bannerRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.9,
        },
      });
      gsap.to(lidRef.current, {
        y: 30,
        rotation: -16,
        ease: 'none',
        scrollTrigger: {
          trigger: bannerRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.9,
        },
      });
    }, bannerRef);

    return () => ctx.revert();
  }, []);

  const fanCards = [
    {
      title: 'Front Roast 001.',
      img: '/assets/cups/cutout-1.png',
      rotate: '-9deg',
      z: 'z-20',
      pos: 'top-0 left-0 sm:left-4',
      glow: 'from-[#1e1b4b]/90 via-[#050505] to-[#DF020B]/40',
    },
    {
      title: 'Espresso Pour 022.',
      video: '/assets/videos/espresso-pour.mp4',
      rotate: '5deg',
      z: 'z-30',
      pos: 'top-6 left-20 sm:left-36',
      glow: 'from-[#0c4a6e]/85 via-[#050505] to-[#f97316]/35',
    },
    {
      title: 'Cream Swirl 064.',
      video: '/assets/videos/cream-swirl.mp4',
      rotate: '-4deg',
      z: 'z-10',
      pos: 'top-32 left-8 sm:left-16',
      glow: 'from-[#7c2d12]/85 via-[#050505] to-[#050505]',
    },
    {
      title: 'Morning Bar 088.',
      video: '/assets/videos/cafe-mood.mp4',
      rotate: '11deg',
      z: 'z-10',
      pos: 'top-24 left-36 sm:left-56',
      glow: 'from-[#991b1b]/85 via-[#050505] to-[#050505]',
    },
  ];

  return (
    <>
      {/* 1. Mid-Page Conversion Banner: "Don't miss out, it could be yours" */}
      <section
        ref={bannerRef}
        className="relative w-full bg-[#050505] py-24 sm:py-36 px-4 sm:px-8 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[440px] rounded-full blur-[130px] opacity-35"
          style={{ background: 'radial-gradient(circle, #DF020B 0%, transparent 72%)' }}
        />

        {/* Rotating Circular Micro-Text Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[540px] sm:h-[540px] opacity-35"
        >
          <svg viewBox="0 0 400 400" className="w-full h-full animate-slow-spin">
            <defs>
              <path
                id="bannerCirclePath"
                d="M 200, 200 m -160, 0 a 160,160 0 1,1 320,0 a 160,160 0 1,1 -320,0"
              />
            </defs>
            <text fill="#D9D9D9" fontSize="9.5" letterSpacing="8" className="font-sans uppercase">
              <textPath href="#bannerCirclePath">
                COFFEE RISE : MORNING ENERGY • BLACK ROAST • LIMITED DROP •
              </textPath>
            </text>
          </svg>
        </div>

        {/* Top-right brand label */}
        <div className="relative z-20 editorial-grid mb-6">
          <div className="lg:col-start-4 text-right text-xs text-[#D9D9D9]/80">
            &ldquo;Coffee Rise:
            <br />
            Morning energy&rdquo;
          </div>
        </div>

        {/* Massive Centered Statement Overlapped by Larger Floating Cup & Detached Lid */}
        <div className="relative z-10 max-w-7xl mx-auto flex flex-col items-center justify-center py-10 sm:py-16">
          <h2 className="relative z-10 font-display font-bold text-[#D9D9D9] text-center text-4xl sm:text-7xl lg:text-[118px] leading-[0.94] tracking-[-0.045em] select-none">
            Don&rsquo;t miss out, it
            <br />
            could be yours{' '}
            {/* White spray-chalk checkmark inside pill outline */}
            <span className="inline-flex items-center justify-center align-middle ml-2 px-6 sm:px-9 py-2 sm:py-3 rounded-full border border-white/25 relative">
              <svg
                viewBox="0 0 40 34"
                className="w-7 h-7 sm:w-10 sm:h-10 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                fill="none"
              >
                <path
                  d="M6 19L16 28L34 6"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </h2>

          {/* Larger Floating Tilted User Cup */}
          <div
            ref={cupRef}
            className="relative z-20 -mt-16 sm:-mt-32 lg:-mt-40 translate-x-2 sm:translate-x-10 w-52 sm:w-76 lg:w-[340px] pointer-events-none select-none"
            style={{ transform: 'rotate(16deg)' }}
          >
            <img
              src="/assets/cups/cutout-8.png"
              alt="Coffee Rise black cup floating"
              loading="lazy"
              className="w-full h-auto object-contain drop-shadow-[0_36px_60px_rgba(223,2,11,0.42)]"
            />
          </div>

          {/* Larger Detached Floating Black Lid Below Cup */}
          <div
            ref={lidRef}
            className="relative z-20 -mt-2 sm:mt-2 -ml-16 sm:-ml-28 w-44 sm:w-64 lg:w-[270px] pointer-events-none select-none"
            style={{ transform: 'rotate(-8deg)' }}
          >
            <img
              src="/assets/cups/lid-cutout.png"
              alt=""
              loading="lazy"
              className="w-full h-auto object-contain drop-shadow-[0_28px_42px_rgba(0,0,0,0.95)]"
            />
          </div>
        </div>

        {/* Lower-Left Crimson CTA */}
        <div className="relative z-20 editorial-grid mt-2">
          <div className="lg:col-start-2 flex justify-start">
            <CrimsonPillButton label="Order Now" onClick={() => onOpenModal && onOpenModal()} />
          </div>
        </div>
      </section>

      {/* 2. Social Banner: "Following collections" */}
      <section className="relative w-full bg-[#050505] pt-8 pb-24 sm:pb-36 px-4 sm:px-8 overflow-hidden">
        {/* Giant Top Display Text */}
        <div className="relative z-10 text-center lg:text-right mb-6 sm:mb-8">
          <h2 className="font-display font-bold text-[#D9D9D9] text-5xl sm:text-8xl lg:text-[128px] leading-[0.88] tracking-[-0.045em]">
            Following
            <br />
            collections
          </h2>
        </div>

        <div className="relative z-20 editorial-grid items-center gap-y-12">
          {/* Left Cols 1-2: Tilted 4-Card Fan Collage with Live Coffee Motion */}
          <div className="col-span-1 sm:col-span-2 relative h-[330px] sm:h-[390px] -mt-6 sm:-mt-20">
            {fanCards.map((card, i) => (
              <div
                key={i}
                style={{ transform: `rotate(${card.rotate})` }}
                className={`group absolute ${card.pos} ${card.z} w-40 sm:w-56 aspect-square rounded-sm border border-white/15 bg-gradient-to-br ${card.glow} overflow-hidden shadow-[0_24px_50px_rgba(0,0,0,0.85)] transition-transform duration-500 hover:scale-105 hover:z-40`}
              >
                {card.video ? (
                  <video
                    src={card.video}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover opacity-90"
                  />
                ) : (
                  <img
                    src={card.img}
                    alt={card.title}
                    loading="lazy"
                    className="w-full h-full object-contain p-2"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-between">
                  <span className="text-[10px] font-medium text-white/95">{card.title}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Right Cols 3-4: Social Copy + Crimson Instagram CTA */}
          <div className="lg:col-start-3 flex flex-col justify-between gap-8 sm:pl-4">
            <p className="font-sans text-xs sm:text-sm leading-relaxed text-[#D9D9D9]/80 max-w-[260px]">
              Follow us on social networks and keep up to date with the release of new roasts and
              limited editions
            </p>
          </div>
          <div className="lg:col-start-4 flex justify-start lg:justify-end">
            <CrimsonPillButton
              label="Instagram"
              href="https://instagram.com"
              onClick={(e) => {
                e.preventDefault();
                onOpenModal && onOpenModal();
              }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
