import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ArrowUpRight, Check, Copy, AlertCircle, Mail, LogIn, XCircle, Star, MessageSquarePlus } from 'lucide-react';
import { COMMUNITY_REVIEWS, LOCATIONS_LIST } from '../data/covaCoffeeData';
import FluidShaderBackground from './FluidShaderBackground';
import SectionBackdropFX from './SectionBackdropFX';
import {
  BlurRevealText,
  CovaPillButton,
  SectionEyebrow,
  TiltSpotlightCard,
} from './MotionPrimitives';

function readCsrfCookieClient() {
  const match = document.cookie.match(/(?:^|;\s*)db_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

const REVIEWS_STORAGE_KEY = 'db_custom_reviews_v1';

function loadSavedReviews() {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return COMMUNITY_REVIEWS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : COMMUNITY_REVIEWS;
  } catch {
    return COMMUNITY_REVIEWS;
  }
}

export default function ReviewsLocationsFooterSection({
  onInspect,
  currentUser = null,
  csrfToken = '',
  onUserUpdated,
  onOpenLogin,
  onOpenOrders,
  onOpenChat,
  onNotify,
  onNotificationAdded,
}) {
  const [email, setEmail] = useState(currentUser?.is_subscribed ? currentUser.email : '');
  const [subscribed, setSubscribed] = useState(Boolean(currentUser?.is_subscribed));
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState('');
  const [subSuccess, setSubSuccess] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [reviews, setReviews] = useState(loadSavedReviews);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewName, setReviewName] = useState(currentUser?.full_name || '');
  const [reviewDrink, setReviewDrink] = useState('Classic Cold Brew 6-Pack');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewQuote, setReviewQuote] = useState('');

  useEffect(() => {
    if (currentUser?.is_subscribed && currentUser?.email) {
      setSubscribed(true);
      setEmail(currentUser.email);
    } else if (!currentUser) {
      setSubscribed(false);
    }
  }, [currentUser?.is_subscribed, currentUser?.email]);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('support@dailybrew.in').catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    const author = (reviewName || currentUser?.full_name || '').trim();
    const quote = reviewQuote.trim();
    if (author.length < 2 || quote.length < 8) {
      onNotify &&
        onNotify('error', 'Review Incomplete', 'Please enter your name and at least a short coffee review.');
      return;
    }
    const initials = author
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'DB';
    const nextEntry = {
      name: author,
      role: `${reviewDrink} · ${currentUser ? 'Verified Member' : 'Purist Review'}`,
      initials,
      quote,
      rating: reviewRating,
    };
    const nextList = [nextEntry, ...reviews].slice(0, 6);
    setReviews(nextList);
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
    setReviewQuote('');
    setReviewFormOpen(false);
    onNotify && onNotify('success', 'Review Published', 'Thanks for sharing your ritual with the Daily Brew community!');
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (subLoading || subscribed) return;
    setSubError('');
    setSubSuccess('');

    const cleaned = email.trim().toLowerCase();
    if (!cleaned) {
      setSubError('Please enter your Daily Brew login email.');
      return;
    }

    if (!currentUser?.email) {
      const msg = 'Please log in first with your Daily Brew email to subscribe and receive our item catalog showcase email.';
      setSubError(msg);
      onNotify && onNotify('error', 'Login Required to Subscribe', msg);
      return;
    }

    if (cleaned !== currentUser.email.toLowerCase()) {
      const msg = `Subscribe email must match your logged-in email (${currentUser.email}). Mail was NOT sent.`;
      setSubError(msg);
      onNotify && onNotify('error', 'Email Mismatch — Mail Blocked', msg);
      return;
    }

    setSubLoading(true);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.subscribed) {
        const msg = data?.detail || 'Could not complete newsletter subscription.';
        setSubError(msg);
        onNotify && onNotify('error', 'Subscribe Failed', msg);
        return;
      }
      setSubscribed(true);
      setEmail(data.email || cleaned);
      setSubSuccess(`Subscribed! We emailed our featured coffee & cup catalog with prices to ${data.email || cleaned}.`);
      onUserUpdated && onUserUpdated({ ...currentUser, is_subscribed: true });
      onNotificationAdded && onNotificationAdded();
      onNotify &&
        onNotify(
          'success',
          'Subscribed · Showcase Email Sent',
          `Sent our coffee specialties & prices template to ${data.email || cleaned}.`
        );
    } catch {
      const msg = 'Unable to reach Daily Brew backend to send showcase email.';
      setSubError(msg);
      onNotify && onNotify('error', 'Connection Error', msg);
    } finally {
      setSubLoading(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (subLoading) return;
    setSubError('');
    setSubSuccess('');
    setSubLoading(true);
    const activeCsrf = csrfToken || readCsrfCookieClient();
    try {
      const res = await fetch('/api/v1/auth/newsletter/unsubscribe', {
        method: 'POST',
        headers: activeCsrf ? { 'X-CSRF-Token': activeCsrf } : {},
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSubError(data?.detail || 'Could not unsubscribe right now.');
        return;
      }
      setSubscribed(false);
      setSubSuccess('Unsubscribed from Morning Drop emails.');
      if (currentUser) {
        onUserUpdated && onUserUpdated({ ...currentUser, is_subscribed: false });
      }
      onNotificationAdded && onNotificationAdded();
      onNotify && onNotify('info', 'Unsubscribed', 'You have been removed from the Morning Drop list.');
    } catch {
      setSubError('Unable to reach backend to unsubscribe.');
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <>
      {/* 1. Community Reviews */}
      <section className="relative w-full bg-[#090A0D] border-y border-white/[0.07] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden">
        <SectionBackdropFX variant="collection" />
        <div className="relative z-10 max-w-[1380px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <SectionEyebrow label="FROM OUR COMMUNITY" dotColor="#DF020B" />
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
                <BlurRevealText text="LOVED BY BLACK COFFEE PURISTS." />
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#D9D9D9]/55 hidden sm:inline">Real mornings, real rituals</span>
              <button
                type="button"
                onClick={() => {
                  if (!reviewName && currentUser?.full_name) setReviewName(currentUser.full_name);
                  setReviewFormOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6B84D]/15 hover:bg-[#E6B84D] border border-[#E6B84D]/50 text-xs font-bold text-[#FDE68A] hover:text-[#050507] transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{reviewFormOpen ? 'Close Form' : 'Write a Review'}</span>
              </button>
            </div>
          </div>

          <AnimatePresence>
            {reviewFormOpen && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleSubmitReview}
                className="mb-8 rounded-3xl bg-[#101420] border border-[#E6B84D]/45 p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#E6B84D] font-bold">
                    Share Your Daily Brew Experience
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating ? 'text-[#E6B84D] fill-[#E6B84D]' : 'text-white/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your Name"
                    className="px-4 py-2.5 rounded-xl bg-black/55 border border-white/15 focus:border-[#E6B84D] text-xs text-white focus:outline-none"
                  />
                  <select
                    value={reviewDrink}
                    onChange={(e) => setReviewDrink(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-black/55 border border-white/15 focus:border-[#E6B84D] text-xs text-white focus:outline-none"
                  >
                    <option value="Classic Cold Brew 6-Pack">Classic Cold Brew 6-Pack</option>
                    <option value="Hazelnut Cold Brew 6-Pack">Hazelnut Cold Brew 6-Pack</option>
                    <option value="Roasted Arabica Beans 250g">Roasted Arabica Beans 250g</option>
                    <option value="Custom Craft Coffee">Custom Craft Coffee</option>
                    <option value="Daily Brew Instant Coffee">Daily Brew Instant Coffee</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  maxLength={240}
                  value={reviewQuote}
                  onChange={(e) => setReviewQuote(e.target.value)}
                  placeholder="How does your morning brew taste?"
                  className="w-full px-4 py-2.5 rounded-xl bg-black/55 border border-white/15 focus:border-[#E6B84D] text-xs text-white focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen(false)}
                    className="px-4 py-2 rounded-full bg-white/[0.06] text-xs text-white/75"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#E6B84D] text-[#050507] text-xs font-bold"
                  >
                    Publish Review
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev, idx) => (
              <TiltSpotlightCard
                key={`${rev.name}-${idx}`}
                className="rounded-3xl bg-[#0D0E12] border border-white/[0.08] p-7 flex flex-col justify-between min-h-[260px]"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="font-condensed text-5xl leading-none text-[#DF020B]">
                      &ldquo;
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/40 text-[#E6B84D] text-[11px] font-bold">
                      ★ {rev.rating || 5} / 5
                    </span>
                  </div>
                  <p className="text-sm text-[#D9D9D9]/85 leading-relaxed">{rev.quote}</p>
                </div>

                <div className="mt-8 pt-4 border-t border-white/[0.07] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-[#DF020B] text-white text-xs font-bold flex items-center justify-center">
                    {rev.initials}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-white">{rev.name}</div>
                    <div className="text-[11px] text-[#D9D9D9]/50">{rev.role}</div>
                  </div>
                </div>
              </TiltSpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Café Locations & Newsletter Strip */}
      <section id="locations" className="scroll-mt-20 relative w-full bg-[#050507] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <SectionEyebrow label="COME FIND US" dotColor="#E6B84D" />
              <h2 className="mt-4 font-condensed uppercase text-5xl sm:text-7xl text-white leading-[0.88]">
                <BlurRevealText text="FIND YOUR COFFEE BAR." />
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D9D9D9]/65 max-w-sm">
              Two moody espresso bars built for calm mornings, fresh dark pours, and pickup drops.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {LOCATIONS_LIST.map((loc) => (
              <div
                key={loc.name}
                className="group rounded-3xl bg-[#0D0E12] border border-white/[0.08] hover:border-[#E6B84D]/40 p-7 flex flex-col justify-between gap-6 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] text-[11px] text-[#E6B84D] font-semibold">
                      <MapPin className="w-3 h-3" /> {loc.tag}
                    </span>
                    <h3 className="mt-4 font-condensed uppercase text-3xl sm:text-4xl text-white">
                      {loc.name}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#D9D9D9]/75">{loc.address}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 0 })}
                    aria-label={`Inspect ${loc.name}`}
                    className="w-10 h-10 rounded-full border border-white/15 group-hover:bg-[#DF020B] group-hover:border-[#DF020B] text-white flex items-center justify-center transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="pt-4 border-t border-white/[0.07] text-xs text-[#D9D9D9]/55">
                  {loc.hours}
                </div>
              </div>
            ))}
          </div>

          {/* Newsletter Pill Strip */}
          <div className="rounded-3xl bg-[#0D0E12] border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <h3 className="font-condensed uppercase text-2xl sm:text-3xl text-white">
                JOIN THE MORNING DROP LIST
              </h3>
              <p className="text-xs text-[#D9D9D9]/65 mt-1">
                {currentUser
                  ? `Enter your logged-in email (${currentUser.email}) to receive our catalog showcase email with item photos & prices.`
                  : 'Log in first, then subscribe with your verified email to receive our item showcase & prices template.'}
              </p>
            </div>

            <div className="w-full lg:w-auto space-y-2">
              <form onSubmit={handleSubscribe} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-[#E6B84D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    readOnly={subscribed}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSubError('');
                      setSubSuccess('');
                    }}
                    placeholder={currentUser?.email || 'you@domain.com'}
                    className={`pl-10 pr-5 py-3 rounded-full border text-xs focus:outline-none sm:w-72 transition-colors ${
                      subscribed
                        ? 'bg-emerald-500/10 border-emerald-400/45 text-emerald-200 font-mono'
                        : 'bg-black/60 border-white/15 text-white placeholder:text-white/35 focus:border-[#E6B84D]'
                    }`}
                  />
                </div>

                {subscribed ? (
                  <div className="flex items-center gap-2">
                    <span className="px-4 py-3 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-condensed uppercase text-sm tracking-wide inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> SUBSCRIBED
                    </span>
                    <button
                      type="button"
                      disabled={subLoading}
                      onClick={handleUnsubscribe}
                      className="px-5 py-3 rounded-full bg-[#DF020B]/20 hover:bg-[#DF020B] border border-[#DF020B]/45 text-white font-condensed uppercase text-sm tracking-wide inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{subLoading ? 'UPDATING...' : 'UNSUBSCRIBE'}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={subLoading}
                    className="px-6 py-3 rounded-full bg-[#E6B84D] hover:bg-[#f2c866] disabled:opacity-50 text-[#050507] font-condensed uppercase text-sm tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{subLoading ? 'SENDING MAIL...' : 'SUBSCRIBE'}</span>
                  </button>
                )}
              </form>

              {subError && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#ff8f94]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{subError}</span>
                  {!currentUser && onOpenLogin && (
                    <button
                      type="button"
                      onClick={() => onOpenLogin('login')}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6B84D] text-[#050507] font-bold uppercase text-[10px]"
                    >
                      <LogIn className="w-3 h-3" /> Log In
                    </button>
                  )}
                </div>
              )}

              {subSuccess && (
                <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{subSuccess}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Full-Width Animated CTA ("YOUR NEXT CUP IS WAITING.") */}
      <section className="relative w-full py-24 sm:py-32 px-4 sm:px-8 overflow-hidden border-y border-white/[0.07]">
        <SectionBackdropFX variant="footer" />
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <SectionEyebrow label="READY WHEN YOU ARE" dotColor="#DF020B" />
          <h2 className="font-condensed uppercase text-6xl sm:text-8xl lg:text-[116px] leading-[0.86] text-white">
            YOUR NEXT CUP IS <span className="text-[#E6B84D]">WAITING.</span>
          </h2>
          <p className="text-sm text-[#D9D9D9]/80 max-w-md mx-auto">
            Order fresh single-origin black coffee online or spin our 360° matte-black vessel.
          </p>
          <div className="pt-2 flex justify-center">
            <CovaPillButton
              label="ORDER YOUR COFFEE"
              variant="crimson"
              onClick={() => onInspect && onInspect({ mode: 'collection', collectionIdx: 0 })}
            />
          </div>
        </div>
      </section>

      {/* 4. Uilora-Inspired Animated Dark-Glass Footer + Kinetic "DRINK BLACK" Wordmark Overlapped by Cup */}
      <footer className="relative w-full bg-[#050507] pt-16 sm:pt-20 pb-0 px-4 sm:px-8 overflow-hidden">
        <SectionBackdropFX variant="footer" />
        {/* Top luminous spectral border hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#DF020B]/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[220px] rounded-full blur-[110px] opacity-25"
          style={{ background: 'radial-gradient(circle, #DF020B 0%, #E6B84D 55%, transparent 75%)' }}
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-10 pb-14 border-b border-white/[0.08]"
        >
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3">
            <div className="font-condensed uppercase text-3xl text-white inline-block border-b-2 border-[#DF020B] pb-1">
              DAILY BREW
            </div>
            <p className="text-xs text-[#D9D9D9]/60">Cold Brew, Beans &amp; Instant Craft.</p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] uppercase tracking-wider text-white/80">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Roasting Live · Batch 088
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/40 font-semibold mb-3">
              Navigation
            </div>
            <ul className="space-y-2 text-xs text-[#D9D9D9]/75">
              <li><a href="#hero" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Home</a></li>
              <li><a href="#favorites" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Collection</a></li>
              <li><a href="#beans" className="inline-flex items-center gap-1 hover:text-[#FACC15] hover:translate-x-1 transition-all">Beans <span className="px-1.5 py-0.2 rounded-full bg-[#DF020B] text-white text-[9px] font-bold">NEW</span></a></li>
              <li><a href="#craft" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Craft</a></li>
              <li><a href="#menu" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Menu</a></li>
              <li><a href="#locations" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Locations</a></li>
            </ul>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/40 font-semibold mb-3">
              Explore
            </div>
            <ul className="space-y-2 text-xs text-[#D9D9D9]/75">
              <li><a href="#favorites" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Classic Cold Brew</a></li>
              <li><a href="#beans" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Roasted Beans 250g</a></li>
              <li><a href="#experience" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Our Story</a></li>
              <li><a href="#menu" className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all">Iced Reserve</a></li>
            </ul>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/40 font-semibold mb-3">
              Customer Care
            </div>
            <ul className="space-y-2 text-xs text-[#D9D9D9]/75">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenOrders && onOpenOrders()}
                  className="inline-flex items-center gap-1 hover:text-[#E6B84D] transition-colors"
                >
                  Track Your Order <ArrowUpRight className="w-3 h-3 opacity-60" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenChat && onOpenChat('Where is my order?')}
                  className="inline-flex items-center gap-1 hover:text-[#E6B84D] transition-colors"
                >
                  Ask Brew Buddy AI <ArrowUpRight className="w-3 h-3 opacity-60" />
                </button>
              </li>
              <li>
                <a href="#craft" className="inline-flex items-center gap-1 hover:text-[#E6B84D] transition-colors">
                  Custom Craft Coffee <ArrowUpRight className="w-3 h-3 opacity-60" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-widest text-white/40 font-semibold mb-3">
              Contact
            </div>
            <div className="space-y-2.5 text-xs text-[#D9D9D9]/75">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-white/25 text-white/85 transition-all"
              >
                <span className="font-mono text-[11px]">support@dailybrew.in</span>
                <AnimatePresence mode="wait">
                  {copiedEmail ? (
                    <motion.span
                      key="copied"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-emerald-400 inline-flex items-center gap-0.5 text-[10px]"
                    >
                      <Check className="w-3 h-3" /> Copied
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.6 }}
                      className="group-hover:opacity-100"
                    >
                      <Copy className="w-3 h-3" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <div className="text-[11px] text-white/45">Edition 088 · Batch 14</div>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 max-w-[1380px] mx-auto py-5 flex flex-wrap items-center justify-between gap-4 text-[11px] text-[#D9D9D9]/45">
          <span>© 2026 Daily Brew. All rights reserved.</span>
          <span>100% Arabica · Zero Added Sugar</span>
        </div>

        {/* Giant COVA-Style Kinetic "DRINK BLACK" Display Wordmark Overlapped by User's Cup Object */}
        <div className="relative max-w-[1380px] mx-auto pt-8 pb-10 flex items-center justify-center overflow-hidden">
          <div className="relative w-full flex items-center justify-center py-4 sm:py-6">
            <h2
              aria-label="Drink Black"
              className="font-condensed uppercase text-[19vw] sm:text-[17vw] lg:text-[215px] leading-[0.82] text-white/[0.94] tracking-[-0.02em] text-center select-none whitespace-nowrap flex justify-center"
            >
              {'DRINK BLACK'.split('').map((ch, idx) => (
                <motion.span
                  key={idx}
                  whileHover={{ y: -12, color: '#DF020B' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="inline-block transition-colors"
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </motion.span>
              ))}
            </h2>

            {/* Centerpiece User Kofee Smoke Cup overlapping DRINK BLACK just like COVA's SLOW DOWN */}
            <motion.img
              src="/assets/collection/cup-kofee.png"
              alt="Kofee Smoke Edition signature cup"
              whileHover={{ scale: 1.07, rotate: -4 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              onClick={() => onInspect && onInspect({ mode: 'live-3d' })}
              className="absolute z-20 h-32 sm:h-60 lg:h-[290px] w-auto object-contain drop-shadow-[0_32px_55px_rgba(0,0,0,0.95)] cursor-pointer"
            />

            {/* Cursive Script Overlay mirroring COVA's "Try Cova!" */}
            <motion.span
              animate={{ rotate: [-6, -3, -6], y: [0, -4, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="font-script text-3xl sm:text-6xl lg:text-7xl text-[#DF020B] absolute -top-1 sm:top-2 right-[6%] sm:right-[16%] z-30 pointer-events-none drop-shadow-[0_4px_20px_rgba(223,2,11,0.55)]"
            >
              Try Rise!
            </motion.span>
          </div>
        </div>
      </footer>
    </>
  );
}
