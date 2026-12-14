import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eraser,
  Hash,
  Home,
  LogIn,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import FluidShaderBackground from './FluidShaderBackground';
import NotificationBanner from './NotificationBanner';
import { CovaPillButton, KineticMaskTitle, SectionEyebrow } from './MotionPrimitives';

const EMAIL_REGEX = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const MAX_OTP_WINDOW_SEC = 300;

function extractErrorDetail(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item?.msg || fallback).join(' ');
  }
  return fallback;
}

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function CustomerLoginPage({ initialMode = 'login', onBack, onAuthSuccess }) {
  const [authMode, setAuthMode] = useState(initialMode === 'signup' ? 'signup' : 'login'); // 'login' | 'signup'
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [email, setEmail] = useState('');
  const [normalizedEmail, setNormalizedEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [optionalPhone, setOptionalPhone] = useState('');
  const [optionalAddress, setOptionalAddress] = useState('');
  const [optionalPincode, setOptionalPincode] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [expiresAtMs, setExpiresAtMs] = useState(0);
  const [otpRemainingSec, setOtpRemainingSec] = useState(MAX_OTP_WINDOW_SEC);
  const [loading, setLoading] = useState(false);
  const [submitStage, setSubmitStage] = useState('idle'); // 'idle' | 'submitting' | 'sent' | 'verifying' | 'verified'
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [shakeCount, setShakeCount] = useState(0);
  const [toast, setToast] = useState(null);

  const cellRefs = useRef([]);
  const nameInputRef = useRef(null);
  const timersRef = useRef([]);

  const otpCode = otpDigits.join('');
  const isOtpExpired = step === 'otp' && otpRemainingSec <= 0;

  useEffect(() => {
    setAuthMode(initialMode === 'signup' ? 'signup' : 'login');
  }, [initialMode]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const queueTimer = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const notify = (type, title, message, durationMs = 5600) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, type, title, message, durationMs });
    queueTimer(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, durationMs);
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step !== 'otp' || !expiresAtMs) return;
    const syncRemaining = () => {
      const rem = Math.max(0, Math.min(MAX_OTP_WINDOW_SEC, Math.floor((expiresAtMs - Date.now()) / 1000)));
      setOtpRemainingSec(rem);
    };
    syncRemaining();
    const interval = setInterval(syncRemaining, 500);
    return () => clearInterval(interval);
  }, [step, expiresAtMs]);

  useEffect(() => {
    if (step === 'otp') {
      const id = setTimeout(() => cellRefs.current[0]?.focus(), 260);
      return () => clearTimeout(id);
    }
  }, [step]);

  const switchMode = (nextMode, { keepFeedback = false } = {}) => {
    setAuthMode(nextMode);
    setStep('details');
    setOtpDigits(['', '', '', '', '', '']);
    setSubmitStage('idle');
    setFieldErrors({});
    if (!keepFeedback) {
      setError('');
      setInfoMsg('');
    }
  };

  const applyOtpWindowFromServer = (data) => {
    const boundedTtl = Math.min(MAX_OTP_WINDOW_SEC, Number(data?.expires_in_seconds) || MAX_OTP_WINDOW_SEC);
    const parsedExpiry = data?.expires_at ? Date.parse(data.expires_at) : NaN;
    const maxAllowedMs = Date.now() + MAX_OTP_WINDOW_SEC * 1000;
    const targetMs = Number.isFinite(parsedExpiry)
      ? Math.min(parsedExpiry, maxAllowedMs)
      : Date.now() + boundedTtl * 1000;
    setExpiresAtMs(targetMs);
    setOtpRemainingSec(Math.max(0, Math.min(MAX_OTP_WINDOW_SEC, Math.floor((targetMs - Date.now()) / 1000))));
  };

  const validateDetails = () => {
    const errs = {};
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) {
      errs.email = 'Please enter your email address.';
    } else if (!cleanedEmail.includes('@')) {
      errs.email = "Email is missing '@' (example: you@gmail.com).";
    } else if (!EMAIL_REGEX.test(cleanedEmail)) {
      errs.email = 'Enter a complete email address with a valid domain (example: you@gmail.com).';
    }

    if (authMode === 'signup') {
      const cleanedName = fullName.trim().replace(/\s+/g, ' ');
      if (!cleanedName) {
        errs.full_name = 'Full name is required to create your Daily Brew account.';
      } else if (cleanedName.length < 2) {
        errs.full_name = 'Full name should be at least 2 characters.';
      } else if (!/[A-Za-z\u00C0-\u024F]/.test(cleanedName)) {
        errs.full_name = 'Full name should include letters.';
      }

      const cleanedPhone = optionalPhone.trim().replace(/[\s().-]/g, '');
      if (cleanedPhone) {
        if (cleanedPhone.startsWith('+')) {
          if (!/^\+[1-9]\d{6,14}$/.test(cleanedPhone)) {
            errs.phone = 'Optional E.164 phone must look like +919876500011 (7–15 digits after +).';
          }
        } else if (!/^\d{10}$/.test(cleanedPhone)) {
          errs.phone = 'Enter a 10-digit mobile number (e.g. 9876500011) or full E.164 (+919876500011).';
        }
      }

      const cleanedAddr = optionalAddress.trim().replace(/\s+/g, ' ');
      if (cleanedAddr && cleanedAddr.length < 6) {
        errs.address = 'Delivery address should be at least 6 characters (or leave it blank).';
      }

      const cleanedPin = optionalPincode.trim();
      if (cleanedPin && !/^\d{6}$/.test(cleanedPin)) {
        errs.pincode = 'PIN code must be exactly 6 numeric digits (e.g. 560001).';
      }
    }
    return errs;
  };

  const triggerFailure = (field, message, toastTitle = 'Check Your Details') => {
    setError(message);
    if (field) {
      setFieldErrors((prev) => ({ ...prev, [field]: message }));
    }
    setShakeCount((c) => c + 1);
    notify('error', toastTitle, message);
  };

  const handleDigitChange = (idx, rawValue) => {
    const digitsOnly = rawValue.replace(/\D/g, '');
    setFieldErrors((p) => ({ ...p, code: '' }));
    setError('');

    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }

    if (digitsOnly.length > 1) {
      const chars = digitsOnly.slice(0, 6 - idx).split('');
      setOtpDigits((prev) => {
        const next = idx === 0 ? ['', '', '', '', '', ''] : [...prev];
        chars.forEach((ch, offset) => {
          if (idx + offset < 6) next[idx + offset] = ch;
        });
        return next;
      });
      const focusIdx = Math.min(5, idx + chars.length);
      cellRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = digitsOnly;
      return next;
    });
    if (idx < 5) {
      cellRefs.current[idx + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      if (otpDigits[idx]) {
        setOtpDigits((prev) => {
          const next = [...prev];
          next[idx] = '';
          return next;
        });
      } else if (idx > 0) {
        e.preventDefault();
        setOtpDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = '';
          return next;
        });
        cellRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      cellRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      cellRefs.current[idx + 1]?.focus();
    }
  };

  const handleDigitPaste = (idx, e) => {
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    const slice = pasted.slice(0, 6).split('');
    setOtpDigits((prev) => {
      const startAt = slice.length >= 6 ? 0 : idx;
      const next = startAt === 0 ? ['', '', '', '', '', ''] : [...prev];
      slice.forEach((ch, offset) => {
        if (startAt + offset < 6) next[startAt + offset] = ch;
      });
      return next;
    });
    setFieldErrors((p) => ({ ...p, code: '' }));
    setError('');
    const nextFocus = Math.min(5, slice.length >= 6 ? 5 : idx + slice.length);
    cellRefs.current[nextFocus]?.focus();
  };

  const clearOtp = () => {
    setOtpDigits(['', '', '', '', '', '']);
    setFieldErrors((p) => ({ ...p, code: '' }));
    setError('');
    cellRefs.current[0]?.focus();
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setInfoMsg('');
    setFieldErrors({});

    const errs = validateDetails();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      const firstKey = Object.keys(errs)[0];
      const firstMsg = errs[firstKey];
      setError(firstMsg);
      setShakeCount((c) => c + 1);
      notify('error', 'Wrong or Incomplete Details', firstMsg);
      return;
    }

    setLoading(true);
    setSubmitStage('submitting');
    try {
      const sendRes = await fetch('/api/v1/auth/email/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          full_name: authMode === 'signup' ? fullName.trim() : '',
          phone: authMode === 'signup' ? optionalPhone.trim() : '',
          address: authMode === 'signup' ? optionalAddress.trim() : '',
          pincode: authMode === 'signup' ? optionalPincode.trim() : '',
          intent: authMode,
        }),
      });
      const sendData = await sendRes.json().catch(() => null);
      if (!sendRes.ok) {
        const msg = extractErrorDetail(
          sendData,
          sendRes.status >= 500
            ? 'Backend proxy error: make sure the FastAPI server is running on port 8000.'
            : 'Could not send verification email.'
        );

        // If user tried direct Log In without registering, notify & redirect to Sign Up.
        if (sendData?.redirect_to === 'signup') {
          setSubmitStage('idle');
          setLoading(false);
          switchMode('signup', { keepFeedback: true });
          setInfoMsg('Email not registered yet — complete your Sign Up details below to get started.');
          setError('');
          notify('info', 'Account Not Found — Redirected to Sign Up', msg);
          queueTimer(() => nameInputRef.current?.focus(), 250);
          return;
        }

        // If user tried Sign Up with an existing account, notify & redirect to Log In.
        if (sendData?.redirect_to === 'login') {
          setSubmitStage('idle');
          setLoading(false);
          switchMode('login', { keepFeedback: true });
          setInfoMsg('Your email is already registered — press Send Email OTP to log in.');
          setError('');
          notify('info', 'Account Already Exists — Redirected to Log In', msg);
          return;
        }

        const errField =
          sendData?.field && sendData.field !== 'proxy' ? sendData.field : sendRes.status >= 500 ? null : 'email';
        triggerFailure(errField, msg, sendRes.status >= 500 ? 'Server / Proxy Error' : 'Unable to Send OTP');
        setSubmitStage('idle');
        setLoading(false);
        return;
      }

      const targetEmail = sendData?.email || email.trim().toLowerCase();
      setNormalizedEmail(targetEmail);
      setCooldown(sendData?.cooldown_seconds || 60);
      applyOtpWindowFromServer(sendData);
      setOtpDigits(['', '', '', '', '', '']);
      setSubmitStage('sent');
      setInfoMsg(`6-digit code sent to ${targetEmail} (valid for 5 minutes). Redirecting...`);
      notify(
        'success',
        'OTP Email Sent',
        `A 6-digit verification code was emailed to ${targetEmail}. Enter it within 5 minutes.`
      );

      queueTimer(() => {
        setStep('otp');
        setSubmitStage('idle');
        setLoading(false);
      }, 520);
    } catch {
      triggerFailure(null, 'Unable to reach Daily Brew backend service. Make sure FastAPI is running on port 8000.', 'Connection Failed');
      setSubmitStage('idle');
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || loading) return;
    setError('');
    setInfoMsg('');
    setFieldErrors({});
    setLoading(true);
    try {
      const target = normalizedEmail || email.trim().toLowerCase();
      const res = await fetch('/api/v1/auth/email/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: target,
          full_name: authMode === 'signup' ? fullName.trim() : '',
          phone: authMode === 'signup' ? optionalPhone.trim() : '',
          address: authMode === 'signup' ? optionalAddress.trim() : '',
          pincode: authMode === 'signup' ? optionalPincode.trim() : '',
          intent: authMode,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = extractErrorDetail(data, 'Could not resend verification code yet.');
        triggerFailure(data?.field === 'proxy' ? null : data?.field || 'code', msg, 'Resend Blocked');
        return;
      }
      setCooldown(data?.cooldown_seconds || 60);
      applyOtpWindowFromServer(data);
      clearOtp();
      const okMsg = `A fresh 6-digit code was sent to ${data?.email || target} (5-minute limit reset).`;
      setInfoMsg(okMsg);
      notify('success', 'New OTP Dispatched', okMsg);
    } catch {
      triggerFailure(null, 'Network error while resending verification code.', 'Connection Error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setFieldErrors({});

    if (isOtpExpired) {
      triggerFailure(
        'code',
        'This verification code has passed the strict 5-minute limit. Click "Resend Email OTP" to get a new code.',
        'Code Expired (5-Minute Limit)'
      );
      return;
    }

    const trimmedCode = otpCode.trim();
    if (!trimmedCode) {
      triggerFailure('code', 'Please enter the 6-digit code sent to your email.', 'Missing Code');
      cellRefs.current[0]?.focus();
      return;
    }
    if (!/^\d{6}$/.test(trimmedCode)) {
      triggerFailure(
        'code',
        `You entered ${trimmedCode.length} of 6 digits. Please fill all 6 numeric boxes.`,
        'Incomplete 6-Digit Code'
      );
      const firstEmpty = otpDigits.findIndex((d) => !d);
      cellRefs.current[firstEmpty >= 0 ? firstEmpty : 5]?.focus();
      return;
    }

    setLoading(true);
    setSubmitStage('verifying');
    try {
      const res = await fetch('/api/v1/auth/email/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: normalizedEmail || email.trim().toLowerCase(),
          code: trimmedCode,
          full_name: authMode === 'signup' ? fullName.trim() : '',
          phone: authMode === 'signup' ? optionalPhone.trim() : '',
          address: authMode === 'signup' ? optionalAddress.trim() : '',
          pincode: authMode === 'signup' ? optionalPincode.trim() : '',
          intent: authMode,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.authenticated) {
        const msg = extractErrorDetail(data, 'Verification failed. Please double-check your 6-digit code.');
        if (data?.field === 'phone') {
          notify('error', 'Phone Link Conflict', `${msg} Switching back to Sign Up details so you can adjust it.`);
          setStep('details');
          setFieldErrors({ phone: msg });
        } else {
          triggerFailure(data?.field === 'proxy' ? null : data?.field || 'code', msg, 'Verification Failed');
        }
        setSubmitStage('idle');
        setLoading(false);
        return;
      }

      setSubmitStage('verified');
      const welcomeTitle = data.is_new_customer ? 'Account Created & Logged In' : 'Verified & Logged In';
      const welcomeText = `Logged in as ${data.customer.email}. Returning you to the Daily Brew storefront...`;
      setInfoMsg(welcomeText);
      notify('success', welcomeTitle, welcomeText);

      queueTimer(() => {
        setSubmitStage('idle');
        setLoading(false);
        onAuthSuccess &&
          onAuthSuccess(data.customer, data.csrf_token, {
            isNewCustomer: Boolean(data.is_new_customer),
          });
      }, 520);
    } catch {
      triggerFailure(null, 'Unable to verify code right now. Please check your connection and try again.', 'Connection Failed');
      setSubmitStage('idle');
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100svh] w-full bg-[#050507] text-[#F4F4F5] overflow-hidden flex flex-col justify-between px-4 sm:px-8 py-6 sm:py-8">
      <NotificationBanner notification={toast} onDismiss={() => setToast(null)} />

      <FluidShaderBackground
        className="fixed inset-0 z-0"
        variant="hero"
        showBeans
        showMotes
        intensity={1.18}
      />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-dark-grid opacity-55" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full blur-[150px] opacity-30 z-0"
        style={{ background: 'radial-gradient(circle, #DF020B 0%, #E6B84D 50%, transparent 75%)' }}
      />

      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 max-w-[1380px] mx-auto w-full rounded-full bg-[#090A0F]/88 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_50px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-[#D9D9D9] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E6B84D]" />
          <span>Back to Store</span>
        </button>

        <div className="font-condensed uppercase text-xl sm:text-2xl tracking-tight text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#DF020B] shadow-[0_0_12px_#DF020B]" />
          <span>DAILY</span>
          <span className="text-[#DF020B]">BREW</span>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6B84D]/15 border border-[#E6B84D]/35 text-[10px] font-mono uppercase tracking-widest text-[#E6B84D]">
          <ShieldCheck className="w-3 h-3" /> 5-MIN EMAIL OTP
        </span>
      </motion.header>

      <main className="relative z-20 max-w-6xl mx-auto w-full my-auto py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 space-y-6 text-center lg:text-left"
        >
          <div className="flex justify-center lg:justify-start">
            <SectionEyebrow
              label={authMode === 'login' ? 'EXISTING MEMBER • LOG IN' : 'NEW MEMBER • SIGN UP'}
              dotColor={authMode === 'login' ? '#E6B84D' : '#DF020B'}
            />
          </div>

          <h1 className="font-hero-display font-extrabold uppercase text-white text-4xl sm:text-6xl leading-[0.92] tracking-[-0.035em]">
            <span className="block">
              <KineticMaskTitle
                key={`${step}-${authMode}`}
                text={step === 'otp' ? 'ENTER YOUR' : authMode === 'login' ? 'WELCOME BACK' : 'CREATE YOUR'}
                shimmer
              />
            </span>
            <span className="block mt-1 font-hero-serif font-semibold italic lowercase text-[#E6B84D] tracking-normal text-[1.08em]">
              {step === 'otp' ? '6-digit code.' : authMode === 'login' ? 'to daily brew.' : 'brew account.'}
            </span>
          </h1>

          <p className="text-sm text-[#D9D9D9]/75 max-w-md mx-auto lg:mx-0 leading-relaxed">
            {step === 'otp'
              ? 'Type or paste the 6-digit verification code sent to your inbox. Valid strictly for 5 minutes.'
              : authMode === 'login'
              ? 'Already registered? Enter your email to receive a one-time code. Unregistered emails automatically redirect to Sign Up.'
              : 'New to Daily Brew? Register your profile to track orders in PostgreSQL, chat with Brew Buddy AI, and unlock '}
            <span className="text-[#E6B84D] font-semibold">BREW15</span>.
          </p>

          <div className="hidden sm:grid grid-cols-3 gap-3 max-w-md mx-auto lg:mx-0 pt-2">
            {[
              { label: 'OTP Validity', val: '5 Min Max' },
              { label: 'Order History', val: 'Live Sync' },
              { label: 'Brew Buddy', val: 'RAG + SQL' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#0C0D12]/65 backdrop-blur-xl border border-white/[0.1] px-3.5 py-3"
              >
                <div className="text-[10px] uppercase tracking-widest text-[#D9D9D9]/55">{item.label}</div>
                <div className="mt-1 font-condensed uppercase text-xl text-white">{item.val}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          key={`card-shake-${shakeCount}`}
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={
            shakeCount > 0
              ? { opacity: 1, y: 0, scale: 1, x: [0, -7, 7, -5, 5, 0] }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={{ duration: shakeCount > 0 ? 0.36 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 w-full max-w-md mx-auto"
        >
          <div className="relative overflow-hidden rounded-3xl bg-[#0C0D12]/80 backdrop-blur-2xl border border-white/[0.14] p-6 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_32px_90px_rgba(0,0,0,0.85)]">
            {loading && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-100%' }}
                animate={{ x: '200%' }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-0 left-0 h-[3px] w-1/2 bg-gradient-to-r from-transparent via-[#E6B84D] to-[#DF020B]"
              />
            )}

            {/* Two separate auth mode sections: Log In vs Sign Up */}
            {step === 'details' && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1.5 p-1 mb-6 rounded-2xl bg-black/55 border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all ${
                    authMode === 'login'
                      ? 'bg-[#DF020B] text-white shadow-[0_6px_20px_rgba(223,2,11,0.35)]'
                      : 'text-[#D9D9D9]/65 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all ${
                    authMode === 'signup'
                      ? 'bg-[#E6B84D] text-[#050507] shadow-[0_6px_20px_rgba(230,184,77,0.35)]'
                      : 'text-[#D9D9D9]/65 hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between mb-5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[#E6B84D]">
                <Sparkles className="w-3.5 h-3.5" />
                {step === 'details'
                  ? authMode === 'login'
                    ? 'Step 1 of 2 · Existing Member Email'
                    : 'Step 1 of 2 · New Customer Registration'
                  : 'Step 2 of 2 · Enter 6-Digit OTP'}
              </span>
              {step === 'otp' && (
                <button
                  type="button"
                  onClick={() => switchMode(authMode)}
                  className="text-[11px] text-[#D9D9D9]/70 hover:text-white underline"
                >
                  Change details
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {step === 'details' ? (
                <motion.form
                  key={`step-details-${authMode}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  onSubmit={handleSendOtp}
                  noValidate
                  className="space-y-4"
                >
                  {authMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="name-input"
                        className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5"
                      >
                        Full Name <span className="text-[#DF020B]">*</span>
                      </label>
                      <div className="relative">
                        <User
                          className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                            fieldErrors.full_name ? 'text-[#ff5c63]' : 'text-[#D9D9D9]/45'
                          }`}
                        />
                        <input
                          ref={nameInputRef}
                          id="name-input"
                          type="text"
                          autoComplete="name"
                          required
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            setFieldErrors((p) => ({ ...p, full_name: '' }));
                            setError('');
                          }}
                          placeholder="Asha R"
                          aria-invalid={Boolean(fieldErrors.full_name)}
                          className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                            fieldErrors.full_name
                              ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                              : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                          }`}
                        />
                      </div>
                      {fieldErrors.full_name && (
                        <p className="mt-1.5 text-[11px] text-[#ff8f94] flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.full_name}</span>
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="email-input"
                      className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5"
                    >
                      Email Address <span className="text-[#DF020B]">*</span>
                    </label>
                    <div className="relative">
                      <Mail
                        className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                          fieldErrors.email ? 'text-[#ff5c63]' : 'text-[#D9D9D9]/45'
                        }`}
                      />
                      <input
                        id="email-input"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setFieldErrors((p) => ({ ...p, email: '' }));
                          setError('');
                        }}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(fieldErrors.email)}
                        className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                          fieldErrors.email
                            ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                            : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                        }`}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="mt-1.5 text-[11px] text-[#ff8f94] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.email}</span>
                      </p>
                    )}
                  </div>

                  {authMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="optional-phone-input"
                        className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5"
                      >
                        Mobile Number for Order Tracking (Optional)
                      </label>
                      <div className="relative">
                        <Phone
                          className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                            fieldErrors.phone ? 'text-[#ff5c63]' : 'text-[#D9D9D9]/45'
                          }`}
                        />
                        <input
                          id="optional-phone-input"
                          type="tel"
                          autoComplete="tel"
                          value={optionalPhone}
                          onChange={(e) => {
                            setOptionalPhone(e.target.value);
                            setFieldErrors((p) => ({ ...p, phone: '' }));
                            setError('');
                          }}
                          placeholder="9876500011 or +919876500011"
                          aria-invalid={Boolean(fieldErrors.phone)}
                          className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                            fieldErrors.phone
                              ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                              : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                          }`}
                        />
                      </div>
                      {fieldErrors.phone && (
                        <p className="mt-1.5 text-[11px] text-[#ff8f94] flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.phone}</span>
                        </p>
                      )}

                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="optional-address-input"
                            className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5"
                          >
                            Delivery Address (Optional)
                          </label>
                          <div className="relative">
                            <Home
                              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                                fieldErrors.address ? 'text-[#ff5c63]' : 'text-[#D9D9D9]/45'
                              }`}
                            />
                            <input
                              id="optional-address-input"
                              type="text"
                              autoComplete="street-address"
                              value={optionalAddress}
                              onChange={(e) => {
                                setOptionalAddress(e.target.value);
                                setFieldErrors((p) => ({ ...p, address: '' }));
                                setError('');
                              }}
                              placeholder="Indiranagar, Bengaluru"
                              aria-invalid={Boolean(fieldErrors.address)}
                              className={`w-full pl-10 pr-3 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm text-[#FAF7F0] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                                fieldErrors.address
                                  ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                                  : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="optional-pincode-input"
                            className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70 mb-1.5"
                          >
                            PIN Code
                          </label>
                          <div className="relative">
                            <Hash
                              className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                                fieldErrors.pincode ? 'text-[#ff5c63]' : 'text-[#D9D9D9]/45'
                              }`}
                            />
                            <input
                              id="optional-pincode-input"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={optionalPincode}
                              onChange={(e) => {
                                setOptionalPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                                setFieldErrors((p) => ({ ...p, pincode: '' }));
                                setError('');
                              }}
                              placeholder="560038"
                              aria-invalid={Boolean(fieldErrors.pincode)}
                              className={`w-full pl-8 pr-3 py-3 rounded-2xl bg-[#0B0D14]/92 border text-sm font-mono text-[#E6B84D] placeholder:text-white/32 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] focus:bg-[#10131F] focus:outline-none transition-all ${
                                fieldErrors.pincode
                                  ? 'border-[#DF020B] ring-2 ring-[#DF020B]/25'
                                  : 'border-white/[0.14] hover:border-white/25 focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/20'
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                      {(fieldErrors.address || fieldErrors.pincode) && (
                        <p className="mt-1.5 text-[11px] text-[#ff8f94] flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.address || fieldErrors.pincode}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {infoMsg && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-400/35 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{infoMsg}</span>
                    </motion.p>
                  )}

                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-[#ff8f94] bg-[#DF020B]/15 border border-[#DF020B]/45 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#ff5c63]" />
                      <span>{error}</span>
                    </motion.p>
                  )}

                  <div className="pt-2 space-y-2.5">
                    <CovaPillButton
                      type="submit"
                      loading={submitStage === 'submitting'}
                      disabled={loading}
                      label={
                        submitStage === 'submitting'
                          ? 'CHECKING & SENDING OTP...'
                          : submitStage === 'sent'
                          ? 'CODE SENT! REDIRECTING...'
                          : authMode === 'login'
                          ? 'SEND LOGIN OTP'
                          : 'REGISTER & SEND OTP'
                      }
                      variant={submitStage === 'sent' || authMode === 'signup' ? 'gold' : 'crimson'}
                      className="w-full justify-between"
                    />
                    <p className="text-center text-[11px] text-[#D9D9D9]/55">
                      {authMode === 'login' ? (
                        <>
                          New customer?{' '}
                          <button
                            type="button"
                            onClick={() => switchMode('signup')}
                            className="text-[#E6B84D] hover:underline font-medium"
                          >
                            Switch to Sign Up
                          </button>
                        </>
                      ) : (
                        <>
                          Already registered?{' '}
                          <button
                            type="button"
                            onClick={() => switchMode('login')}
                            className="text-[#E6B84D] hover:underline font-medium"
                          >
                            Switch to Log In
                          </button>
                        </>
                      )}
                    </p>
                  </div>
                </motion.form>
              ) : (
                <motion.form
                  key="step-otp"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  onSubmit={handleVerifyOtp}
                  noValidate
                  className="space-y-4"
                >
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-2 transition-colors ${
                      isOtpExpired
                        ? 'bg-[#DF020B]/10 border-[#DF020B]/45 text-[#ff9fa4]'
                        : 'bg-white/[0.04] border-white/10 text-[#D9D9D9]/85'
                    }`}
                  >
                    <div>
                      Verification code sent to{' '}
                      <strong className="text-white font-mono break-all">{normalizedEmail}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isOtpExpired
                            ? 'text-[#ff6b72]'
                            : otpRemainingSec <= 60
                            ? 'text-amber-400'
                            : 'text-[#E6B84D]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {isOtpExpired
                          ? 'Expired — 5-minute limit reached'
                          : `Valid for ${formatCountdown(otpRemainingSec)} (5:00 max)`}
                      </span>
                      <span className="font-mono text-[#D9D9D9]/65">{otpCode.length}/6 digits</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="block text-[11px] uppercase tracking-wider text-[#D9D9D9]/70">
                        Enter 6-Digit Code
                      </span>
                      {otpCode.length > 0 && (
                        <button
                          type="button"
                          onClick={clearOtp}
                          className="inline-flex items-center gap-1 text-[11px] text-[#D9D9D9]/65 hover:text-[#E6B84D] transition-colors"
                        >
                          <Eraser className="w-3 h-3" /> Clear
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                      {otpDigits.map((digit, idx) => (
                        <motion.input
                          key={idx}
                          ref={(el) => {
                            cellRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                          aria-label={`Verification code digit ${idx + 1} of 6`}
                          disabled={isOtpExpired || loading}
                          value={digit}
                          maxLength={idx === 0 ? 6 : 1}
                          onChange={(e) => handleDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                          onPaste={(e) => handleDigitPaste(idx, e)}
                          onFocus={(e) => e.target.select()}
                          animate={digit ? { scale: [1, 1.07, 1] } : { scale: 1 }}
                          transition={{ duration: 0.18 }}
                          className={`h-13 sm:h-14 w-full rounded-2xl border text-center font-mono text-xl sm:text-2xl font-bold focus:outline-none transition-all disabled:opacity-45 ${
                            fieldErrors.code || isOtpExpired
                              ? 'border-[#DF020B] bg-[#DF020B]/10 text-[#ff8f94] ring-2 ring-[#DF020B]/20'
                              : digit
                              ? 'border-[#E6B84D] bg-[#E6B84D]/12 text-[#E6B84D] shadow-[0_0_20px_rgba(230,184,77,0.16)] focus:ring-2 focus:ring-[#E6B84D]/40'
                              : 'border-white/15 bg-black/60 text-white focus:border-[#E6B84D] focus:ring-2 focus:ring-[#E6B84D]/30'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-2 text-[11px] text-[#D9D9D9]/50">
                      Tip: You can paste all 6 digits directly into the first box.
                    </p>

                    {fieldErrors.code && (
                      <p className="mt-1.5 text-[11px] text-[#ff8f94] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.code}</span>
                      </p>
                    )}
                  </div>

                  {infoMsg && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-400/35 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{infoMsg}</span>
                    </motion.p>
                  )}

                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-[#ff8f94] bg-[#DF020B]/15 border border-[#DF020B]/45 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#ff5c63]" />
                      <span>{error}</span>
                    </motion.p>
                  )}

                  <div className="pt-2 space-y-3">
                    <CovaPillButton
                      type="submit"
                      loading={submitStage === 'verifying'}
                      disabled={loading || isOtpExpired}
                      label={
                        isOtpExpired
                          ? 'CODE EXPIRED (RESEND BELOW)'
                          : submitStage === 'verifying'
                          ? 'VERIFYING CODE...'
                          : submitStage === 'verified'
                          ? 'VERIFIED! RETURNING TO STORE...'
                          : authMode === 'signup'
                          ? 'VERIFY & CREATE ACCOUNT'
                          : 'VERIFY & LOG IN'
                      }
                      variant={submitStage === 'verified' ? 'gold' : 'crimson'}
                      className="w-full justify-between"
                    />
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={cooldown > 0 || loading}
                      className={`w-full py-2.5 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                        isOtpExpired && cooldown === 0
                          ? 'border-[#E6B84D] bg-[#E6B84D]/15 text-[#E6B84D] hover:bg-[#E6B84D]/25'
                          : 'border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-[#D9D9D9]'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend Email OTP'}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-20 max-w-[1380px] mx-auto w-full flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#D9D9D9]/45">
        <span>© 2026 Daily Brew · 100% Arabica Cold Brew &amp; Beans</span>
        <span>Need help? support@dailybrew.in</span>
      </footer>
    </div>
  );
}
