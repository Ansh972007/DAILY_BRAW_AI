import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Copy,
  Hash,
  Home,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import SubpageHeader from './SubpageHeader';
import { getMemberInitials } from './UserAccountMenu';
import { CovaPillButton, SectionEyebrow } from './MotionPrimitives';

export default function CustomerProfilePage({
  user,
  csrfToken = '',
  cartCount = 0,
  cartSubtotal = 0,
  onUserUpdated,
  onOpenOrders,
  onOpenChat,
  onOpenBag,
  onBack,
  onLogout,
}) {
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_e164 || '');
  const [address, setAddress] = useState(user?.address || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_e164 || '');
    setAddress(user?.address || '');
    setPincode(user?.pincode || '');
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
    const cleanedAddress = address.trim().replace(/\s+/g, ' ');
    const cleanedPincode = pincode.trim();

    if (cleanedName.length < 2) {
      const msg = 'Full name must be at least 2 characters.';
      setFieldErrors({ full_name: msg });
      notify('error', 'Check Your Name', msg);
      return;
    }

    if (cleanedAddress && cleanedAddress.length < 6) {
      const msg = 'Delivery address should be at least 6 characters (or leave it blank).';
      setFieldErrors({ address: msg });
      notify('error', 'Check Delivery Address', msg);
      return;
    }

    if (cleanedPincode && !/^\d{6}$/.test(cleanedPincode)) {
      const msg = 'PIN code must be exactly 6 numeric digits (e.g. 560001).';
      setFieldErrors({ pincode: msg });
      notify('error', 'Invalid PIN Code', msg);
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
          address: cleanedAddress,
          pincode: cleanedPincode,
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
      notify(
        'success',
        'User Info & Delivery Saved',
        'Your name, mobile number, delivery address, and PIN code are synced in PostgreSQL.'
      );
    } catch {
      notify('error', 'Connection Error', 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
  };

  const initials = getMemberInitials(user);
  const hasSavedDelivery = Boolean(user?.address?.trim() && user?.pincode?.trim());

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-x-clip flex flex-col px-4 sm:px-8 py-4 sm:py-6">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      <FluidShaderBackground className="fixed inset-0 z-0" variant="hero" showBeans={false} intensity={1.0} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-50" />

      <SubpageHeader
        activePage="profile"
        user={user}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onBack={onBack}
        onOpenOrders={onOpenOrders}
        onOpenChat={onOpenChat}
        onOpenBag={onOpenBag}
        onLogout={onLogout}
      />

      <main className="relative z-20 max-w-[1060px] mx-auto w-full mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5 rounded-3xl bg-[#0C0D12]/82 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-7 space-y-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        >
          <SectionEyebrow label="VERIFIED MEMBER RECORD" dotColor="#10B981" />

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E6B84D] via-[#D99B26] to-[#DF020B] text-[#050507] font-condensed text-3xl font-extrabold flex items-center justify-center shrink-0 shadow-[0_10px_28px_rgba(230,184,77,0.28)]">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="font-condensed uppercase text-3xl sm:text-4xl text-white truncate leading-none">
                {user.full_name || 'DAILY BREW MEMBER'}
              </h1>
              <p className="mt-1.5 text-xs font-mono text-[#E6B84D] break-all">{user.email}</p>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/10 text-xs">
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

            {/* Saved Address & PIN Card */}
            <div
              className={`rounded-2xl p-3.5 border ${
                hasSavedDelivery
                  ? 'bg-emerald-500/8 border-emerald-400/30'
                  : 'bg-white/[0.03] border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#E6B84D]">
                  <MapPin className="w-3.5 h-3.5" /> Saved Delivery Destination
                </span>
                {user.pincode ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                    PIN {user.pincode}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-white/45">No PIN yet</span>
                )}
              </div>
              <p className="text-xs text-white/85 leading-relaxed">
                {user.address?.trim()
                  ? user.address
                  : 'Add your street address and 6-digit PIN code on the right to autofill checkout.'}
              </p>
            </div>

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
          className="lg:col-span-7 rounded-3xl bg-[#0C0D12]/82 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-condensed uppercase text-3xl text-white">
                EDIT USER INFO &amp; DELIVERY
              </h2>
              <p className="text-xs text-[#D9D9D9]/65 mt-0.5">
                Stored in PostgreSQL for fast Bag checkout, Order History, and Brew Buddy support.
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  Mobile Number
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
            </div>

            <div>
              <label htmlFor="profile-address" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5">
                Delivery Address (Flat / Street / Area / City)
              </label>
              <div className="relative">
                <Home className="w-4 h-4 text-[#D9D9D9]/45 absolute left-3.5 top-3.5" />
                <textarea
                  id="profile-address"
                  rows={3}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setFieldErrors((p) => ({ ...p, address: '' }));
                  }}
                  placeholder="42 Indiranagar 100 Feet Rd, HAL 2nd Stage, Bengaluru, Karnataka"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-black/55 border text-sm text-white placeholder:text-white/30 focus:outline-none resize-none ${
                    fieldErrors.address ? 'border-[#DF020B]' : 'border-white/15 focus:border-[#E6B84D]'
                  }`}
                />
              </div>
              {fieldErrors.address && (
                <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.address}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-pincode" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5">
                Delivery PIN Code (6 Digits)
              </label>
              <div className="relative max-w-[240px]">
                <Hash className="w-4 h-4 text-[#D9D9D9]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPincode(digits);
                    setFieldErrors((p) => ({ ...p, pincode: '' }));
                  }}
                  placeholder="560038"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-black/55 border text-sm font-mono tracking-widest text-[#E6B84D] placeholder:text-white/30 focus:outline-none ${
                    fieldErrors.pincode ? 'border-[#DF020B]' : 'border-white/15 focus:border-[#E6B84D]'
                  }`}
                />
              </div>
              {fieldErrors.pincode && (
                <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.pincode}</p>
              )}
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <CovaPillButton
                type="submit"
                loading={saving}
                label={saving ? 'SAVING PROFILE...' : 'SAVE USER INFO & ADDRESS'}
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
