import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Phone,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import { CovaPillButton, SectionEyebrow } from './MotionPrimitives';

export default function CustomerProfilePage({
  user,
  csrfToken = '',
  onUserUpdated,
  onOpenOrders,
  onOpenChat,
  onBack,
  onLogout,
}) {
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_e164 || '');
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_e164 || '');
  }, [user]);

  const notify = (type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, type, title, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (saving) return;
    setFieldErrors({});

    const cleanedName = fullName.trim().replace(/\s+/g, ' ');
    if (cleanedName.length < 2) {
      const msg = 'Full name must be at least 2 characters.';
      setFieldErrors({ full_name: msg });
      notify('error', 'Check Your Name', msg);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/v1/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          full_name: cleanedName,
          phone: phone.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.updated) {
        const msg = data?.detail || 'Could not save profile changes.';
        if (data?.field) setFieldErrors({ [data.field]: msg });
        notify('error', 'Update Failed', msg);
        return;
      }
      onUserUpdated && onUserUpdated(data.customer);
      notify('success', 'User Info Saved', 'Your PostgreSQL Daily Brew profile has been updated.');
    } catch {
      notify('error', 'Connection Error', 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-hidden flex flex-col px-4 sm:px-8 py-6 sm:py-8">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      <FluidShaderBackground className="fixed inset-0 z-0" variant="hero" showBeans={false} intensity={1.0} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-50" />

      <header className="relative z-20 max-w-[1200px] mx-auto w-full rounded-full bg-[#0A0B0F]/85 backdrop-blur-2xl border border-white/10 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
          <span>Storefront</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 text-[11px] font-semibold text-[#E6B84D]">
            User Info
          </span>
          <button
            type="button"
            onClick={onOpenOrders}
            className="px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors inline-flex items-center gap-1.5"
          >
            <Package className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span>Order History</span>
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-white transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#E6B84D]" />
            <span>Brew Buddy</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#DF020B]/20 hover:bg-[#DF020B] border border-[#DF020B]/40 text-xs font-semibold text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log Out</span>
        </button>
      </header>

      <main className="relative z-20 max-w-[1000px] mx-auto w-full mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5 rounded-3xl bg-[#0C0D12]/78 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-7 space-y-5"
        >
          <SectionEyebrow label="VERIFIED MEMBER RECORD" dotColor="#10B981" />
          <div>
            <h1 className="font-condensed uppercase text-4xl text-white">
              {user.full_name || 'DAILY BREW MEMBER'}
            </h1>
            <p className="mt-1 text-xs font-mono text-[#E6B84D] break-all">{user.email}</p>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/10 text-xs">
            <div className="flex items-center justify-between text-[#D9D9D9]/80">
              <span className="inline-flex items-center gap-1.5 text-[#D9D9D9]/55">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Status
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            </div>
            <div className="flex items-center justify-between text-[#D9D9D9]/80">
              <span className="inline-flex items-center gap-1.5 text-[#D9D9D9]/55">
                <Mail className="w-3.5 h-3.5 text-[#E6B84D]" /> Member ID
              </span>
              <span className="font-mono text-white">DB-CUST-{user.id}</span>
            </div>
            {user.created_at && (
              <div className="flex items-center justify-between text-[#D9D9D9]/80">
                <span className="inline-flex items-center gap-1.5 text-[#D9D9D9]/55">
                  <Calendar className="w-3.5 h-3.5 text-[#E6B84D]" /> Joined
                </span>
                <span className="font-mono text-white/85">
                  {String(user.created_at).slice(0, 10)}
                </span>
              </div>
            )}
            <div className="rounded-2xl bg-[#E6B84D]/10 border border-[#E6B84D]/30 p-3.5 text-[#E6B84D] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold uppercase tracking-wider text-[10px]">Active Member Offer</div>
                <div className="mt-0.5 text-sm font-condensed tracking-wide text-white">
                  CODE: BREW15 (15% OFF COLD BREW DROPS)
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText('BREW15');
                    notify('success', 'Offer Copied', 'Promo code BREW15 copied to clipboard!');
                  } catch {
                    notify('info', 'Promo Code', 'Use code BREW15 for 15% off.');
                  }
                }}
                className="px-2.5 py-1.5 rounded-full bg-[#E6B84D] text-[#050507] text-[10px] font-bold uppercase inline-flex items-center gap-1 shrink-0"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="lg:col-span-7 rounded-3xl bg-[#0C0D12]/78 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-condensed uppercase text-3xl text-white">EDIT USER INFO</h2>
              <p className="text-xs text-[#D9D9D9]/65 mt-0.5">
                Stored in PostgreSQL and used to link your Order History and Brew Buddy lookups.
              </p>
            </div>
            <Save className="w-5 h-5 text-[#E6B84D]" />
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="profile-email" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/60 mb-1.5">
                Verified Email (Read-Only)
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                value={user.email}
                className="w-full px-4 py-3 rounded-2xl bg-black/35 border border-white/10 text-sm text-white/60 font-mono cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="profile-name" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#D9D9D9]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFieldErrors((p) => ({ ...p, full_name: '' }));
                  }}
                  placeholder="Asha R"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-black/55 border text-sm text-white focus:outline-none ${
                    fieldErrors.full_name ? 'border-[#DF020B]' : 'border-white/15 focus:border-[#E6B84D]'
                  }`}
                />
              </div>
              {fieldErrors.full_name && (
                <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.full_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5">
                Mobile Number for Order Tracking (e.g. 9876500011 or +919876500011)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#D9D9D9]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((p) => ({ ...p, phone: '' }));
                  }}
                  placeholder="+919876500011"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-black/55 border text-sm text-white focus:outline-none ${
                    fieldErrors.phone ? 'border-[#DF020B]' : 'border-white/15 focus:border-[#E6B84D]'
                  }`}
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.phone}</p>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <CovaPillButton
                type="submit"
                loading={saving}
                label={saving ? 'SAVING PROFILE...' : 'SAVE USER INFO'}
                variant="crimson"
              />
              <button
                type="button"
                onClick={onOpenOrders}
                className="px-4 py-2.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-white transition-colors"
              >
                View Order History →
              </button>
            </div>
          </form>
        </motion.section>
      </main>
    </div>
  );
}
