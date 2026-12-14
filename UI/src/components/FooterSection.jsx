import { ArrowUp } from 'lucide-react';
import EmberCanvas from './EmberCanvas';
import CrimsonPillButton from './CrimsonPillButton';
import { BrandSignature } from './NavbarAndOverlay';

export default function FooterSection({ onOpenModal }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="footer"
      className="relative w-full bg-[#050505] pt-16 sm:pt-24 pb-10 px-4 sm:px-8 overflow-hidden"
    >
      {/* Subtle Ambient Cream-Swirl Motion Film in Deep Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.18]"
      >
        <video
          src="/assets/videos/cream-swirl.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="w-full h-full object-cover video-vignette-mask"
        />
      </div>

      {/* Subtle 3D Particle Atmosphere */}
      <EmberCanvas className="absolute inset-0 z-0 opacity-75" intensity={1.0} />

      {/* Dramatic Spray Backdrop + Massive User Cup Showcase */}
      <div className="relative z-10 max-w-6xl mx-auto pt-4 pb-12 sm:pb-20 flex flex-col items-center justify-center">
        {/* Large White Street Typography Backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1100 360"
          className="pointer-events-none w-full max-w-5xl h-auto opacity-90 select-none"
          fill="none"
        >
          <defs>
            <filter id="sprayBlur" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
          </defs>
          <g filter="url(#sprayBlur)">
            <text
              x="550"
              y="170"
              textAnchor="middle"
              transform="rotate(-9 550 170)"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeOpacity="0.88"
              fontFamily="Space Grotesk, sans-serif"
              fontWeight="700"
              fontSize="162"
              letterSpacing="-6"
            >
              Coffee
            </text>
            <text
              x="560"
              y="305"
              textAnchor="middle"
              transform="rotate(-9 560 305)"
              fill="#FFFFFF"
              fillOpacity="0.12"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeOpacity="0.72"
              fontFamily="Space Grotesk, sans-serif"
              fontWeight="700"
              fontSize="154"
              letterSpacing="-5"
            >
              Energy
            </text>
            <path
              d="M95 255 C 290 190, 620 155, 1005 110"
              stroke="#DF020B"
              strokeWidth="8"
              strokeLinecap="round"
              strokeOpacity="0.88"
            />
          </g>
        </svg>

        {/* Massive Centerpiece User's Exact Black Cup + Crimson Studio Rim Glow */}
        <div className="relative -mt-48 sm:-mt-72 lg:-mt-80 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-80 h-80 rounded-full blur-[100px] opacity-70"
            style={{ background: 'radial-gradient(circle, #DF020B 0%, transparent 72%)' }}
          />
          <img
            src="/assets/cups/cutout-1.png"
            alt="Coffee Rise Morning Energy signature cup"
            loading="lazy"
            className="relative z-10 w-64 sm:w-88 lg:w-[420px] h-auto object-contain -rotate-[6deg] drop-shadow-[0_38px_70px_rgba(0,0,0,0.98)] transition-transform duration-700 hover:scale-105 hover:-rotate-2"
          />
        </div>
      </div>

      {/* 4-Column Footer Navigation & Big "Morning Energy" Display Wordmark */}
      <div className="relative z-20 editorial-grid items-end gap-y-10 pt-6 border-t border-white/[0.06]">
        {/* Col 1: Brand + Socials + Credits */}
        <div className="flex flex-col justify-between gap-10">
          <div>
            <BrandSignature />
            <ul className="mt-6 space-y-1.5 text-xs text-[#D9D9D9]/75">
              <li>
                <a href="#footer" className="hover:text-white transition-colors">
                  Discord
                </a>
              </li>
              <li>
                <a href="#footer" className="hover:text-white transition-colors">
                  Instagram
                </a>
              </li>
              <li>
                <a href="mailto:hello@coffeerise.com" className="hover:text-white transition-colors">
                  Mail
                </a>
              </li>
            </ul>
          </div>

          <div className="text-[10px] leading-relaxed text-[#D9D9D9]/45">
            <p>Coffee Rise: Black Morning Roast Craft</p>
            <p>&ldquo;Coffee Rise: Morning Energy&rdquo;. Since 2024&rdquo;</p>
          </div>
        </div>

        {/* Col 2: Menu Links */}
        <div className="flex flex-col justify-start self-start">
          <h3 className="font-display font-bold text-lg sm:text-xl text-white mb-4">Menu</h3>
          <ul className="space-y-2 text-xs sm:text-[13px] text-[#D9D9D9]/75">
            <li>
              <a href="#hero" className="hover:text-[#DF020B] transition-colors">
                Home
              </a>
            </li>
            <li>
              <a href="#about" className="hover:text-[#DF020B] transition-colors">
                About Collection
              </a>
            </li>
            <li>
              <a href="#gallery" className="hover:text-[#DF020B] transition-colors">
                Gallery
              </a>
            </li>
            <li>
              <a href="#ignite" className="hover:text-[#DF020B] transition-colors">
                How to Ignite
              </a>
            </li>
          </ul>
        </div>

        {/* Col 3: Back-to-Top Circular Button */}
        <div className="flex items-end justify-start lg:justify-center">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="w-12 h-12 rounded-full border border-white/25 text-white flex items-center justify-center hover:border-[#DF020B] hover:bg-[#DF020B] hover:text-[#050505] transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>

        {/* Col 4: Crimson CTA + Huge "Morning Energy" Display Type */}
        <div className="flex flex-col items-start lg:items-end justify-end gap-6">
          <CrimsonPillButton label="Order Now" onClick={() => onOpenModal && onOpenModal()} />
          <div className="font-display font-bold text-[#D9D9D9] text-5xl sm:text-6xl lg:text-[78px] leading-[0.88] tracking-[-0.045em] text-left lg:text-right select-none">
            Morning
            <br />
            Energy
          </div>
        </div>
      </div>
    </footer>
  );
}
