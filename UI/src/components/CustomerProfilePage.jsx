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
  Plus,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import SubpageHeader from './SubpageHeader';
import { getMemberInitials } from './UserAccountMenu';
import { CovaPillButton, SectionEyebrow } from './MotionPrimitives';

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export default function CustomerProfilePage({
  user,
  csrfToken = '',
  notifRefreshKey = 0,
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
  const [newAddrLabel, setNewAddrLabel] = useState('Work');
  const [newAddrText, setNewAddrText] = useState('');
  const [newAddrPin, setNewAddrPin] = useState('');
  const [newAddrDefault, setNewAddrDefault] = useState(false);
  const [addingAddr, setAddingAddr] = useState(false);
  const [addrBusyId, setAddrBusyId] = useState(null);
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
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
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

  const handleAddSavedAddress = async (e) => {
    e.preventDefault();
    if (addingAddr) return;
    setFieldErrors({});
    const cleanText = newAddrText.trim().replace(/\s+/g, ' ');
    const cleanPin = newAddrPin.trim();
    if (cleanText.length < 6) {
      const msg = 'New delivery address should be at least 6 characters.';
      setFieldErrors({ new_address: msg });
      notify('error', 'Check Address', msg);
      return;
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      const msg = 'PIN code must be exactly 6 numeric digits.';
      setFieldErrors({ new_pincode: msg });
      notify('error', 'Invalid PIN Code', msg);
      return;
    }

    setAddingAddr(true);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          label: newAddrLabel.trim() || 'Home',
          address: cleanText,
          pincode: cleanPin,
          is_default: newAddrDefault,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.added) {
        notify('error', 'Add Address Failed', data?.detail || 'Could not save address.');
        return;
      }
      if (data.customer) onUserUpdated && onUserUpdated(data.customer);
      setNewAddrText('');
      setNewAddrPin('');
      setNewAddrDefault(false);
      notify('success', 'Address Added', 'Saved into your PostgreSQL address book.');
    } catch {
      notify('error', 'Connection Error', 'Unable to save new address right now.');
    } finally {
      setAddingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    setAddrBusyId(addressId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/addresses/${addressId}/default`, {
        method: 'POST',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.updated) {
        if (data.customer) onUserUpdated && onUserUpdated(data.customer);
        notify('success', 'Default Address Updated', 'Checkout will autofill this destination.');
      }
    } catch {
      notify('error', 'Connection Error', 'Unable to switch default address.');
    } finally {
      setAddrBusyId(null);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    setAddrBusyId(addressId);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch(`/api/v1/auth/addresses/${addressId}`, {
        method: 'DELETE',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.deleted) {
        if (data.customer) onUserUpdated && onUserUpdated(data.customer);
        notify('info', 'Address Removed', 'Deleted from your saved address book.');
      }
    } catch {
      notify('error', 'Connection Error', 'Unable to remove address.');
    } finally {
      setAddrBusyId(null);
    }
  };

  const savedAddresses = Array.isArray(user?.addresses) ? user.addresses : [];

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
        csrfToken={csrfToken}
        notifRefreshKey={notifRefreshKey}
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
              <label htmlFor="profile-email" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/65 mb-1.5">
                Verified Email (Read-Only)
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                value={user.email}
                className="w-full px-4 py-3 rounded-2xl bg-[#090B11]/85 border border-white/10 text-sm text-white/65 font-mono cursor-not-allowed shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/75 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#E6B84D]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                      fieldErrors.full_name
                        ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                        : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                    }`}
                  />
                </div>
                {fieldErrors.full_name && (
                  <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.full_name}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/75 mb-1.5">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#E6B84D]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFieldErrors((p) => ({ ...p, phone: '' }));
                    }}
                    placeholder="+919876500011"
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                      fieldErrors.phone
                        ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                        : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                    }`}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="profile-address" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/75 mb-1.5">
                Delivery Address (Flat / Street / Area / City)
              </label>
              <div className="relative">
                <Home className="w-4 h-4 text-[#E6B84D]/75 absolute left-3.5 top-3.5 pointer-events-none" />
                <textarea
                  id="profile-address"
                  rows={3}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setFieldErrors((p) => ({ ...p, address: '' }));
                  }}
                  placeholder="42 Indiranagar 100 Feet Rd, HAL 2nd Stage, Bengaluru, Karnataka"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none resize-none transition-all ${
                    fieldErrors.address
                      ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                      : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                  }`}
                />
              </div>
              {fieldErrors.address && (
                <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.address}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-pincode" className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/75 mb-1.5">
                Delivery PIN Code (6 Digits)
              </label>
              <div className="relative max-w-[240px]">
                <Hash className="w-4 h-4 text-[#E6B84D]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  value={pincode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPincode(digits);
                    setFieldErrors((p) => ({ ...p, pincode: '' }));
                  }}
                  placeholder="560038"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm font-mono tracking-widest text-[#E6B84D] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                    fieldErrors.pincode
                      ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                      : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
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

        {/* Saved Multiple Addresses Book */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-12 rounded-3xl bg-[#0C0D12]/82 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.75)] space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <SectionEyebrow label="MULTI-ADDRESS DELIVERY BOOK" dotColor="#E6B84D" />
              <h2 className="mt-1.5 font-condensed uppercase text-3xl text-white">
                SAVED ADDRESSES ({savedAddresses.length})
              </h2>
              <p className="text-xs text-[#D9D9D9]/65 mt-0.5">
                Save Home, Work, or Studio addresses to switch destinations with one tap in Order Bag checkout.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Existing Addresses List */}
            <div className="lg:col-span-7 space-y-3">
              {savedAddresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#090B11]/80 p-6 text-center text-xs text-[#D9D9D9]/60">
                  No additional saved addresses yet. Add one on the right or save your primary address above.
                </div>
              ) : (
                savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      addr.is_default
                        ? 'bg-emerald-500/[0.06] border-emerald-400/35'
                        : 'bg-[#0B0D14]/85 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6B84D]/15 text-[#E6B84D] text-[10px] font-mono font-bold uppercase">
                          <MapPin className="w-3 h-3" /> {addr.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-white/85 font-mono text-[10px]">
                          PIN {addr.pincode}
                        </span>
                        {addr.is_default && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                            <Star className="w-2.5 h-2.5 fill-current" /> Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/85 leading-relaxed">{addr.address}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!addr.is_default && (
                        <button
                          type="button"
                          disabled={addrBusyId === addr.id}
                          onClick={() => handleSetDefaultAddress(addr.id)}
                          className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-[#E6B84D]/20 border border-white/15 hover:border-[#E6B84D]/45 text-[11px] font-semibold text-white transition-colors"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={addrBusyId === addr.id}
                        aria-label={`Remove ${addr.label} address`}
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="p-2 rounded-full bg-white/[0.04] hover:bg-[#DF020B]/20 border border-white/10 hover:border-[#DF020B]/45 text-white/55 hover:text-[#ff8f94] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add New Saved Address Form */}
            <form
              onSubmit={handleAddSavedAddress}
              className="lg:col-span-5 rounded-2xl bg-[#090B11]/90 border border-white/12 p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E6B84D]">
                <Plus className="w-4 h-4" /> Add Another Address
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#D9D9D9]/65 mb-1.5">
                  Address Label
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['Home', 'Work', 'Studio', 'Hostel'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewAddrLabel(preset)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        newAddrLabel === preset
                          ? 'bg-[#E6B84D] text-[#050507] border-[#E6B84D]'
                          : 'bg-black/45 border-white/15 text-white/75 hover:border-white/30'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="new-addr-text" className="block text-[10px] uppercase tracking-wider text-[#D9D9D9]/65 mb-1">
                  Street / Flat / Landmark
                </label>
                <input
                  id="new-addr-text"
                  type="text"
                  value={newAddrText}
                  onChange={(e) => {
                    setNewAddrText(e.target.value);
                    setFieldErrors((p) => ({ ...p, new_address: '' }));
                  }}
                  placeholder="914 Koramangala 4th Block, Bengaluru"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D14] border border-white/[0.14] focus:border-[#E6B84D] text-xs text-[#FAF7F0] placeholder:text-white/30 focus:outline-none"
                />
                {fieldErrors.new_address && (
                  <p className="mt-1 text-[11px] text-[#ff8f94]">{fieldErrors.new_address}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-36">
                  <label htmlFor="new-addr-pin" className="block text-[10px] uppercase tracking-wider text-[#D9D9D9]/65 mb-1">
                    PIN Code
                  </label>
                  <input
                    id="new-addr-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={newAddrPin}
                    onChange={(e) => {
                      setNewAddrPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setFieldErrors((p) => ({ ...p, new_pincode: '' }));
                    }}
                    placeholder="560034"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D14] border border-white/[0.14] focus:border-[#E6B84D] text-xs font-mono text-[#E6B84D] placeholder:text-white/30 focus:outline-none"
                  />
                </div>

                <label className="mt-5 inline-flex items-center gap-2 text-xs text-[#D9D9D9]/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newAddrDefault}
                    onChange={(e) => setNewAddrDefault(e.target.checked)}
                    className="accent-[#E6B84D] w-4 h-4 rounded"
                  />
                  <span>Set as default</span>
                </label>
              </div>
              {fieldErrors.new_pincode && (
                <p className="text-[11px] text-[#ff8f94]">{fieldErrors.new_pincode}</p>
              )}

              <button
                type="submit"
                disabled={addingAddr}
                className="w-full py-2.5 px-4 rounded-full bg-[#E6B84D] hover:bg-[#f0c766] disabled:opacity-50 text-[#050507] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingAddr ? 'Saving Address...' : 'Save New Address'}</span>
              </button>
            </form>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
