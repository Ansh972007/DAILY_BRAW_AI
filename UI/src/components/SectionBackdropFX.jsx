/**
 * Section-unique animated GPU backdrops with continuous luminous silk light ribbons,
 * low-overhead drifting radial auroras, and crisp perspective micro-grids.
 */
export default function SectionBackdropFX({ variant = 'collection', className = '' }) {
  const palettes = {
    collection: {
      base: 'linear-gradient(180deg, #07050A 0%, #10070B 50%, #050507 100%)',
      orbA: 'radial-gradient(circle, rgba(223,2,11,0.26) 0%, rgba(223,2,11,0.06) 45%, transparent 72%)',
      orbB: 'radial-gradient(circle, rgba(230,184,77,0.20) 0%, rgba(230,184,77,0.04) 45%, transparent 72%)',
      lineA: '#DF020B',
      lineB: '#E6B84D',
    },
    craft: {
      base: 'linear-gradient(180deg, #050807 0%, #0A1B14 52%, #050507 100%)',
      orbA: 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(16,185,129,0.05) 45%, transparent 72%)',
      orbB: 'radial-gradient(circle, rgba(230,184,77,0.20) 0%, rgba(230,184,77,0.04) 45%, transparent 72%)',
      lineA: '#34D399',
      lineB: '#E6B84D',
    },
    menu: {
      base: 'linear-gradient(180deg, #050507 0%, #140B07 55%, #050507 100%)',
      orbA: 'radial-gradient(circle, rgba(230,184,77,0.24) 0%, rgba(230,184,77,0.05) 45%, transparent 72%)',
      orbB: 'radial-gradient(circle, rgba(223,2,11,0.20) 0%, rgba(223,2,11,0.04) 45%, transparent 72%)',
      lineA: '#E6B84D',
      lineB: '#DF020B',
    },
    experience: {
      base: 'linear-gradient(180deg, #070A09 0%, #0E1712 50%, #050507 100%)',
      orbA: 'radial-gradient(circle, rgba(230,184,77,0.22) 0%, rgba(230,184,77,0.05) 45%, transparent 72%)',
      orbB: 'radial-gradient(circle, rgba(56,189,248,0.16) 0%, rgba(56,189,248,0.03) 45%, transparent 72%)',
      lineA: '#E6B84D',
      lineB: '#38BDF8',
    },
    footer: {
      base: 'linear-gradient(180deg, #080507 0%, #16060A 45%, #050507 100%)',
      orbA: 'radial-gradient(circle, rgba(223,2,11,0.28) 0%, rgba(223,2,11,0.06) 45%, transparent 72%)',
      orbB: 'radial-gradient(circle, rgba(230,184,77,0.20) 0%, rgba(230,184,77,0.04) 45%, transparent 72%)',
      lineA: '#DF020B',
      lineB: '#E6B84D',
    },
  }[variant] || {
    base: '#050507',
    orbA: 'radial-gradient(circle, rgba(223,2,11,0.22) 0%, transparent 70%)',
    orbB: 'radial-gradient(circle, rgba(230,184,77,0.18) 0%, transparent 70%)',
    lineA: '#DF020B',
    lineB: '#E6B84D',
  };

  const gA = `sfx-grad-a-${variant}`;
  const gB = `sfx-grad-b-${variant}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ background: palettes.base }}
    >
      {/* Architectural hairline perspective grid */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
        }}
      />

      {/* Smooth GPU radial auroras (soft radial falloff, zero heavy filter:blur drops!) */}
      <div
        className="absolute -top-36 -left-28 w-[640px] h-[640px] rounded-full animate-aurora-float will-change-transform"
        style={{ background: palettes.orbA }}
      />
      <div
        className="absolute -bottom-36 -right-28 w-[680px] h-[680px] rounded-full animate-aurora-float-alt will-change-transform"
        style={{ background: palettes.orbB }}
      />

      {/* Top luminous seam line */}
      <div
        className="absolute inset-x-0 top-0 h-[1px]"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${palettes.lineB}77 35%, ${palettes.lineA}99 65%, transparent 100%)`,
        }}
      />

      {/* Flowing continuous luminous light ribbons (smooth stroke streaks) */}
      <svg
        viewBox="0 0 1440 700"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55"
        fill="none"
      >
        <defs>
          <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palettes.lineA} stopOpacity="0" />
            <stop offset="50%" stopColor={palettes.lineA} stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={gB} x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={palettes.lineB} stopOpacity="0" />
            <stop offset="50%" stopColor={palettes.lineB} stopOpacity="0.85" />
            <stop offset="100%" stopColor={palettes.lineA} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-80 120 C 320 260, 740 -40, 1520 240"
          stroke={`url(#${gA})`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="420 1200"
          className="animate-silk-glide"
        />
        <path
          d="M-100 580 C 360 390, 920 690, 1540 420"
          stroke={`url(#${gB})`}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="360 1200"
          className="animate-silk-glide-reverse"
        />
      </svg>
    </div>
  );
}
