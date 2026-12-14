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
    tag: 'Shipped',
    Icon: Truck,
    accentHex: '#38BDF8',
    shellBg: 'bg-gradient-to-br from-[#0F4980] to-[#0A3057]',
    meshStyle: 'none',
    border: 'border-sky-300/80',
    glow: 'shadow-[0_18px_48px_rgba(14,165,233,0.38)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-sky-300/20 border-sky-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-sky-200',
    bar: 'bg-sky-300',
  },
  delivery: {
    key: 'delivery',
    tag: 'Delivered',
    Icon: PackageCheck,
    accentHex: '#34D399',
    shellBg: 'bg-gradient-to-br from-[#0E593F] to-[#093D2B]',
    meshStyle: 'none',
    border: 'border-emerald-300/80',
    glow: 'shadow-[0_18px_48px_rgba(16,185,129,0.38)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-emerald-300/20 border-emerald-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-emerald-200',
    bar: 'bg-emerald-300',
  },
  return: {
    key: 'return',
    tag: 'Return & Refund',
    Icon: RotateCcw,
    accentHex: '#FB7185',
    shellBg: 'bg-gradient-to-br from-[#7F1622] to-[#560D15]',
    meshStyle: 'none',
    border: 'border-rose-300/80',
    glow: 'shadow-[0_18px_48px_rgba(244,63,94,0.38)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-rose-300/20 border-rose-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-rose-200',
    bar: 'bg-rose-300',
  },
  cancelled: {
    key: 'cancelled',
    tag: 'Cancelled',
    Icon: XCircle,
    accentHex: '#F87171',
    shellBg: 'bg-gradient-to-br from-[#7F1622] to-[#560D15]',
    meshStyle: 'none',
    border: 'border-red-300/80',
    glow: 'shadow-[0_18px_48px_rgba(223,2,11,0.40)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-red-300/20 border-red-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-red-200',
    bar: 'bg-red-300',
  },
  note: {
    key: 'note',
    tag: 'Note Updated',
    Icon: Pencil,
    accentHex: '#FACC15',
    shellBg: 'bg-gradient-to-br from-[#68450B] to-[#462D07]',
    meshStyle: 'none',
    border: 'border-amber-300/85',
    glow: 'shadow-[0_18px_48px_rgba(230,184,77,0.36)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-amber-300/20 border-amber-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-amber-200',
    bar: 'bg-amber-300',
  },
  order: {
    key: 'order',
    tag: 'Order Placed',
    Icon: Package,
    accentHex: '#E6B84D',
    shellBg: 'bg-gradient-to-br from-[#30246E] to-[#1F174A]',
    meshStyle: 'none',
    border: 'border-amber-300/80',
    glow: 'shadow-[0_18px_48px_rgba(139,92,246,0.38)]',
    iconRing: 'bg-[#E6B84D]/25 border-[#E6B84D]/70 text-[#FEF08A]',
    tagClass: 'bg-[#E6B84D]/25 border-[#E6B84D]/60 text-[#FEF08A]',
    titleColor: 'text-white',
    dotColor: 'bg-[#E6B84D]',
    bar: 'bg-[#E6B84D]',
  },
  newsletter: {
    key: 'newsletter',
    tag: 'Morning Drop Club',
    Icon: Mail,
    accentHex: '#FACC15',
    shellBg: 'bg-gradient-to-br from-[#68450B] to-[#462D07]',
    meshStyle: 'none',
    border: 'border-amber-300/85',
    glow: 'shadow-[0_18px_48px_rgba(230,184,77,0.36)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-amber-300/20 border-amber-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-amber-200',
    bar: 'bg-amber-300',
  },
  error: {
    key: 'error',
    tag: 'Error',
    Icon: AlertCircle,
    accentHex: '#F87171',
    shellBg: 'bg-gradient-to-br from-[#88141E] to-[#5B0B12]',
    meshStyle: 'none',
    border: 'border-red-300/85',
    glow: 'shadow-[0_18px_48px_rgba(223,2,11,0.42)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-red-300/20 border-red-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-red-200',
    bar: 'bg-red-300',
  },
  success: {
    key: 'success',
    tag: 'Success',
    Icon: CheckCircle2,
    accentHex: '#34D399',
    shellBg: 'bg-gradient-to-br from-[#0E593F] to-[#093D2B]',
    meshStyle: 'none',
    border: 'border-emerald-300/80',
    glow: 'shadow-[0_18px_48px_rgba(16,185,129,0.38)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-emerald-300/20 border-emerald-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-emerald-200',
    bar: 'bg-emerald-300',
  },
  info: {
    key: 'info',
    tag: 'Notice',
    Icon: Sparkles,
    accentHex: '#60A5FA',
    shellBg: 'bg-gradient-to-br from-[#1C366B] to-[#122347]',
    meshStyle: 'none',
    border: 'border-sky-300/75',
    glow: 'shadow-[0_18px_48px_rgba(59,130,246,0.36)]',
    iconRing: 'bg-white/15 border-white/35 text-white',
    tagClass: 'bg-sky-300/20 border-sky-200/50 text-white',
    titleColor: 'text-white',
    dotColor: 'bg-sky-200',
    bar: 'bg-sky-300',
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
