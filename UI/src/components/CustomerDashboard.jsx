import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, LogOut, Mail, Package, Phone, ShieldCheck } from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import { SectionEyebrow } from './MotionPrimitives';

export default function CustomerDashboard({ user, initialNotice = null, onDismissNotice, onBack, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(initialNotice);

  useEffect(() => {
    setToast(initialNotice);
    if (!initialNotice) return;
    const id = setTimeout(() => {
      setToast(null);
      onDismissNotice && onDismissNotice();
    }, 5500);
    return () => clearTimeout(id);
  }, [initialNotice, onDismissNotice]);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/my-orders', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Could not load orders.');
        if (active) setOrders(data.orders || []);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setToast({
            id: `orders-err-${Date.now()}`,
            type: 'error',
            title: 'Order Load Failed',
            message: err.message,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-hidden flex flex-col px-4 sm:px-8 py-6 sm:py-8">
      <NotificationBanner
        notification={toast}
        onDismiss={() => {
          setToast(null);
          onDismissNotice && onDismissNotice();
        }}
      />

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

        <div className="font-condensed uppercase text-xl sm:text-2xl tracking-tight text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#DF020B]" />
          <span>DAILY</span>
          <span className="text-[#DF020B]">BREW</span>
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

      <main className="relative z-20 max-w-[1200px] mx-auto w-full mt-10 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[#0C0D12]/74 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <div className="space-y-2">
            <SectionEyebrow label="VERIFIED CUSTOMER DASHBOARD" dotColor="#10B981" />
            <h1 className="font-condensed uppercase text-4xl sm:text-5xl text-white">
              {user.full_name ? `WELCOME, ${user.full_name}` : 'DAILY BREW MEMBER'}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#D9D9D9]/80">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Mail className="w-3.5 h-3.5 text-[#E6B84D]" />
                {user.email}
              </span>
              {user.phone_e164 && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[#D9D9D9]/65">
                  <Phone className="w-3.5 h-3.5 text-[#E6B84D]" />
                  {user.phone_e164}
                </span>
              )}
              {user.email_verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Verified Email
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/35 text-[#E6B84D] text-[11px] font-semibold">
                <ShieldCheck className="w-3 h-3" /> Code: BREW15
              </span>
            </div>
          </div>
        </motion.div>

        <section className="rounded-3xl bg-[#0C0D12]/74 backdrop-blur-2xl border border-white/[0.12] p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-5">
            <Package className="w-5 h-5 text-[#E6B84D]" />
            <h2 className="font-condensed uppercase text-3xl text-white">YOUR RECENT ORDERS</h2>
          </div>

          {loading ? (
            <p className="text-sm text-[#D9D9D9]/65">Loading orders linked to {user.email}...</p>
          ) : error ? (
            <p className="text-sm text-[#f87171]">{error}</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-[#D9D9D9]/70">
              No past orders are linked to {user.email} yet. Explore our cold brews and beans
              on the storefront!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((order) => (
                <div
                  key={order.order_id}
                  className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-condensed text-2xl text-white">{order.order_id}</strong>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] uppercase font-semibold text-[#E6B84D]">
                      {order.status}
                    </span>
                  </div>
                  <div className="text-sm text-[#D9D9D9]/85">
                    {order.items} · ₹{order.total}
                  </div>
                  <div className="text-xs text-[#D9D9D9]/55">
                    Courier: {order.courier || 'Pending'} · AWB: {order.awb || 'Pending'} ·{' '}
                    {order.created_at}
                  </div>
                  {order.late_shipment_flag && (
                    <div className="text-xs text-amber-400">
                      Flagged: In transit &gt; 7 days — contact support@dailybrew.in
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
