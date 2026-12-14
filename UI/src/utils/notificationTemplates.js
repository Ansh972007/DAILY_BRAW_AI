import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Mail,
  Package,
  PackageCheck,
  Pencil,
  RotateCcw,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';

const TEMPLATES = {
  shipping: {
    key: 'shipping',
    tag: 'DISPATCHED · IN TRANSIT',
    Icon: Truck,
    accentHex: '#38BDF8',
    shellBg: 'bg-[#090F1A]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(56,189,248,0.28) 0%, rgba(14,165,233,0.08) 46%, transparent 76%)',
    border: 'border-sky-400/50',
    glow: 'shadow-[0_24px_65px_rgba(14,165,233,0.28),inset_0_1px_0_rgba(186,230,253,0.2)]',
    iconRing: 'from-sky-400/35 to-cyan-500/10 border-sky-300/60 text-sky-200',
    tagClass: 'bg-sky-400/18 border-sky-300/45 text-sky-200',
    titleColor: 'text-white',
    dotColor: 'bg-sky-400',
    bar: 'bg-gradient-to-r from-sky-400 via-cyan-200 to-white',
  },
  delivery: {
    key: 'delivery',
    tag: 'DELIVERED · FULFILLED',
    Icon: PackageCheck,
    accentHex: '#34D399',
    shellBg: 'bg-[#081310]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(16,185,129,0.28) 0%, rgba(5,150,105,0.08) 46%, transparent 76%)',
    border: 'border-emerald-400/50',
    glow: 'shadow-[0_24px_65px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(167,243,208,0.2)]',
    iconRing: 'from-emerald-400/35 to-teal-500/10 border-emerald-300/60 text-emerald-200',
    tagClass: 'bg-emerald-400/18 border-emerald-300/45 text-emerald-200',
    titleColor: 'text-white',
    dotColor: 'bg-emerald-400',
    bar: 'bg-gradient-to-r from-emerald-400 via-teal-200 to-white',
  },
  return: {
    key: 'return',
    tag: 'RETURN & REFUND',
    Icon: RotateCcw,
    accentHex: '#FB7185',
    shellBg: 'bg-[#160A0F]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(244,63,94,0.32) 0%, rgba(223,2,11,0.10) 46%, transparent 76%)',
    border: 'border-rose-400/50',
    glow: 'shadow-[0_24px_65px_rgba(244,63,94,0.28),inset_0_1px_0_rgba(254,205,211,0.2)]',
    iconRing: 'from-rose-400/35 to-[#DF020B]/15 border-rose-300/60 text-rose-200',
    tagClass: 'bg-rose-500/20 border-rose-300/45 text-rose-200',
    titleColor: 'text-white',
    dotColor: 'bg-rose-400',
    bar: 'bg-gradient-to-r from-rose-400 via-[#E6B84D] to-white',
  },
  cancelled: {
    key: 'cancelled',
    tag: 'ORDER CANCELLED',
    Icon: XCircle,
    accentHex: '#EF4444',
    shellBg: 'bg-[#17090B]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(223,2,11,0.36) 0%, rgba(185,28,28,0.12) 46%, transparent 76%)',
    border: 'border-red-400/55',
    glow: 'shadow-[0_24px_65px_rgba(223,2,11,0.30),inset_0_1px_0_rgba(254,202,202,0.2)]',
    iconRing: 'from-red-500/35 to-rose-700/15 border-red-300/60 text-red-200',
    tagClass: 'bg-red-500/20 border-red-300/45 text-red-200',
    titleColor: 'text-white',
    dotColor: 'bg-[#DF020B]',
    bar: 'bg-gradient-to-r from-red-400 via-rose-300 to-white',
  },
  note: {
    key: 'note',
    tag: 'NOTE SAVED',
    Icon: Pencil,
    accentHex: '#E6B84D',
    shellBg: 'bg-[#151109]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(230,184,77,0.32) 0%, rgba(217,119,6,0.10) 46%, transparent 76%)',
    border: 'border-[#E6B84D]/55',
    glow: 'shadow-[0_24px_65px_rgba(230,184,77,0.26),inset_0_1px_0_rgba(254,243,199,0.2)]',
    iconRing: 'from-[#E6B84D]/35 to-amber-600/10 border-[#E6B84D]/65 text-[#FDE68A]',
    tagClass: 'bg-[#E6B84D]/20 border-[#E6B84D]/50 text-[#FDE68A]',
    titleColor: 'text-white',
    dotColor: 'bg-[#E6B84D]',
    bar: 'bg-gradient-to-r from-[#FDE68A] via-[#E6B84D] to-white',
  },
  order: {
    key: 'order',
    tag: 'ORDER CONFIRMED',
    Icon: Package,
    accentHex: '#E6B84D',
    shellBg: 'bg-[#0F0F1C]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(230,184,77,0.28) 0%, rgba(139,92,246,0.16) 46%, transparent 76%)',
    border: 'border-[#E6B84D]/55',
    glow: 'shadow-[0_24px_65px_rgba(230,184,77,0.26),inset_0_1px_0_rgba(255,255,255,0.18)]',
    iconRing: 'from-[#E6B84D]/35 to-violet-500/15 border-[#E6B84D]/65 text-[#FDE68A]',
    tagClass: 'bg-[#E6B84D]/20 border-[#E6B84D]/50 text-[#FDE68A]',
    titleColor: 'text-white',
    dotColor: 'bg-[#E6B84D]',
    bar: 'bg-gradient-to-r from-[#E6B84D] via-violet-300 to-cyan-200',
  },
  newsletter: {
    key: 'newsletter',
    tag: 'MORNING DROP CLUB',
    Icon: Mail,
    accentHex: '#F59E0B',
    shellBg: 'bg-[#140E17]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(230,184,77,0.32) 0%, rgba(236,72,153,0.14) 48%, transparent 76%)',
    border: 'border-[#E6B84D]/55',
    glow: 'shadow-[0_24px_65px_rgba(230,184,77,0.26),inset_0_1px_0_rgba(255,255,255,0.18)]',
    iconRing: 'from-[#E6B84D]/35 to-pink-500/15 border-[#E6B84D]/65 text-[#FDE68A]',
    tagClass: 'bg-[#E6B84D]/20 border-[#E6B84D]/50 text-[#FDE68A]',
    titleColor: 'text-white',
    dotColor: 'bg-[#E6B84D]',
    bar: 'bg-gradient-to-r from-[#E6B84D] via-pink-300 to-cyan-200',
  },
  error: {
    key: 'error',
    tag: 'ACTION BLOCKED',
    Icon: AlertCircle,
    accentHex: '#DF020B',
    shellBg: 'bg-[#19090B]/95',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(223,2,11,0.40) 0%, rgba(244,63,94,0.14) 48%, transparent 76%)',
    border: 'border-red-400/60',
    glow: 'shadow-[0_24px_65px_rgba(223,2,11,0.34),inset_0_1px_0_rgba(254,202,202,0.2)]',
    iconRing: 'from-[#DF020B]/40 to-rose-700/15 border-red-300/65 text-red-200',
    tagClass: 'bg-[#DF020B]/25 border-red-300/50 text-red-200',
    titleColor: 'text-white',
    dotColor: 'bg-[#DF020B]',
    bar: 'bg-gradient-to-r from-red-400 via-rose-200 to-white',
  },
  success: {
    key: 'success',
    tag: 'CONFIRMED',
    Icon: CheckCircle2,
    accentHex: '#10B981',
    shellBg: 'bg-[#081310]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(16,185,129,0.32) 0%, rgba(52,211,153,0.12) 48%, transparent 76%)',
    border: 'border-emerald-400/55',
    glow: 'shadow-[0_24px_65px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(167,243,208,0.2)]',
    iconRing: 'from-emerald-400/35 to-teal-500/15 border-emerald-300/60 text-emerald-200',
    tagClass: 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200',
    titleColor: 'text-white',
    dotColor: 'bg-emerald-400',
    bar: 'bg-gradient-to-r from-emerald-400 via-teal-200 to-white',
  },
  info: {
    key: 'info',
    tag: 'DAILY BREW',
    Icon: Sparkles,
    accentHex: '#E6B84D',
    shellBg: 'bg-[#0D111E]/94',
    meshStyle:
      'radial-gradient(120% 90% at 0% 0%, rgba(230,184,77,0.26) 0%, rgba(56,189,248,0.14) 48%, transparent 76%)',
    border: 'border-[#E6B84D]/50',
    glow: 'shadow-[0_24px_65px_rgba(56,189,248,0.22),inset_0_1px_0_rgba(255,255,255,0.18)]',
    iconRing: 'from-[#E6B84D]/35 to-sky-500/15 border-[#E6B84D]/60 text-[#FDE68A]',
    tagClass: 'bg-[#E6B84D]/20 border-[#E6B84D]/45 text-[#FDE68A]',
    titleColor: 'text-white',
    dotColor: 'bg-[#E6B84D]',
    bar: 'bg-gradient-to-r from-[#E6B84D] via-sky-300 to-white',
  },
};

export function resolveNotificationTemplate(input = {}) {
  if (input.template && TEMPLATES[input.template]) {
    return TEMPLATES[input.template];
  }
  const cat = String(input.category || '').toLowerCase();
  if (cat && TEMPLATES[cat]) {
    if (cat === 'order') {
      const titleLower = String(input.title || '').toLowerCase();
      if (titleLower.includes('cancel')) return TEMPLATES.cancelled;
      if (titleLower.includes('note')) return TEMPLATES.note;
    }
    return TEMPLATES[cat];
  }

  const hay = `${input.title || ''} ${input.message || ''}`.toLowerCase();
  if (input.type === 'error') return TEMPLATES.error;
  if (hay.includes('shipped') || hay.includes('dispatched') || hay.includes('awb')) {
    return TEMPLATES.shipping;
  }
  if (hay.includes('delivered') || hay.includes('fulfilled')) {
    return TEMPLATES.delivery;
  }
  if (hay.includes('return') || hay.includes('refund')) {
    return TEMPLATES.return;
  }
  if (hay.includes('cancel')) {
    return TEMPLATES.cancelled;
  }
  if (hay.includes('note')) {
    return TEMPLATES.note;
  }
  if (hay.includes('subscrib') || hay.includes('club') || hay.includes('morning drop')) {
    return TEMPLATES.newsletter;
  }
  if (hay.includes('order db') || hay.includes('placed')) {
    return TEMPLATES.order;
  }
  if (input.type === 'success') return TEMPLATES.success;
  return TEMPLATES.info || { ...TEMPLATES.info, Icon: Bell };
}

export function extractOrderIdTag(input = {}) {
  if (input.order_id) return String(input.order_id);
  const text = `${input.title || ''} ${input.message || ''}`;
  const match = text.match(/\bDB\d{4,}\b/i);
  return match ? match[0].toUpperCase() : '';
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatNoticeTimestamp(isoString) {
  if (!isoString) {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString).slice(0, 19);
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortTimestamp(isoString) {
  if (!isoString) return 'Just now';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString).slice(0, 16);
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
