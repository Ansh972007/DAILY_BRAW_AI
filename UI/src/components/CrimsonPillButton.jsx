import { ArrowUpRight } from 'lucide-react';

/**
 * Reusable electric crimson (#DF020B) pill CTA matching Behance Open Sea / Instagram buttons.
 */
export default function CrimsonPillButton({
  label = 'Order Now',
  href = '#ignite',
  onClick,
  className = '',
}) {
  const content = (
    <>
      <span className="font-sans font-semibold text-xs sm:text-sm tracking-tight text-[#050505]">
        {label}
      </span>
      <span className="inline-flex items-center justify-center w-4 h-4 rounded-[3px] border border-[#050505]/70 text-[#050505] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
        <ArrowUpRight className="w-3 h-3 stroke-[2.2]" />
      </span>
    </>
  );

  const baseClass =
    `group inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-[#DF020B] hover:bg-[#ff141f] transition-all duration-300 shadow-[0_0_28px_rgba(223,2,11,0.45)] hover:shadow-[0_0_40px_rgba(223,2,11,0.7)] active:scale-[0.97] ${className}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return (
    <a href={href} className={baseClass}>
      {content}
    </a>
  );
}
