import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { X, Lock, Mail, User, Phone, Sparkles, ArrowRight, KeyRound, Clock } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    login,
    register,
    requestOtp,
    verifyOtp,
    forgotPassword,
    resetPassword,
  } = useAuth();

  const [loginMethod, setLoginMethod] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);

  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetRequested, setResetRequested] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  if (!isAuthModalOpen) return null;

  const resetMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
    setDevPreviewCode(null);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    const res = await login(email, password);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to sign in. Please verify credentials.');
    }
    setIsSubmitting(false);
  };

  const handleRequestOtp = async () => {
    resetMessages();
    if (!phone.trim()) {
      setErrorMsg('Please enter your mobile number.');
      return;
    }
    setIsSubmitting(true);
    const res = await requestOtp(phone);
    if (res.success) {
      setOtpSent(true);
      setResendTimer(res.cooldownSeconds || 60);
      setInfoMsg('A 6-digit verification code has been sent (valid for 5 minutes).');
      if (res.devOtpPreview) setDevPreviewCode(res.devOtpPreview);
    } else {
      setErrorMsg(res.error || 'Could not send OTP.');
    }
    setIsSubmitting(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    const res = await verifyOtp(phone, otpCode, name.trim() || undefined);
    if (!res.success) {
      setErrorMsg(res.error || 'Invalid or expired OTP.');
    }
    setIsSubmitting(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    setIsSubmitting(true);
    const res = await register(email, password, name, phone || undefined);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to register. Please check your details.');
    }
    setIsSubmitting(false);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);
    if (!resetRequested) {
      const res = await forgotPassword(email);
      if (res.success) {
        setResetRequested(true);
        setInfoMsg('If an account exists for that email, a reset code was issued (expires in 15 minutes).');
        if (res.devResetPreview) setDevPreviewCode(res.devResetPreview);
      } else {
        setErrorMsg(res.error || 'Request failed.');
      }
    } else {
      const res = await resetPassword(email, resetCode, newPassword);
      if (res.success) {
        setAuthModalMode('login');
        setResetRequested(false);
        setResetCode('');
        setNewPassword('');
        setInfoMsg('Password updated! Please sign in with your new password.');
      } else {
        setErrorMsg(res.error || 'Failed to reset password.');
      }
    }
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => setIsAuthModalOpen(false)}
      />

      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-[#002C2A] via-[#003835] to-[#014745] text-white px-6 py-6 relative">
          <button
            onClick={() => setIsAuthModalOpen(false)}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-2 text-rose-200 text-xs font-semibold uppercase tracking-widest mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Grace Beauty Store</span>
          </div>

          <h3 className="font-serif text-2xl font-bold">
            {authModalMode === 'login'
              ? 'Welcome Back'
              : authModalMode === 'register'
              ? 'Create an Account'
              : 'Reset Password'}
          </h3>
          <p className="text-xs text-rose-100 mt-1">
            {authModalMode === 'login'
              ? 'Access your orders, saved addresses, and clinical formulations.'
              : authModalMode === 'register'
              ? 'Join Grace Beauty Store for faster checkout and order tracking.'
              : 'Recover access securely using your registered email.'}
          </p>

          {authModalMode !== 'forgot' && (
            <div className="flex p-1 bg-black/20 rounded-full mt-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  resetMessages();
                }}
                className={`flex-1 py-1.5 rounded-full transition-all text-center ${
                  authModalMode === 'login'
                    ? 'bg-white text-[#003835] font-bold shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('register');
                  resetMessages();
                }}
                className={`flex-1 py-1.5 rounded-full transition-all text-center ${
                  authModalMode === 'register'
                    ? 'bg-white text-[#003835] font-bold shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          )}
        </div>

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {infoMsg}
              {devPreviewCode && (
                <div className="mt-1 font-mono font-bold text-[#003835]">
                  Dev verification code: {devPreviewCode}
                </div>
              )}
            </div>
          )}

          {authModalMode === 'login' && (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email');
                    resetMessages();
                  }}
                  className={`py-2 rounded-xl border font-semibold transition-colors ${
                    loginMethod === 'email'
                      ? 'border-[#003835] bg-[#E6F4F1] text-[#003835]'
                      : 'border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  Email & Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('otp');
                    resetMessages();
                  }}
                  className={`py-2 rounded-xl border font-semibold transition-colors ${
                    loginMethod === 'otp'
                      ? 'border-[#003835] bg-[#E6F4F1] text-[#003835]'
                      : 'border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  Phone OTP
                </button>
              </div>

              {loginMethod === 'email' ? (
                <form onSubmit={handleEmailLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#374151]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('forgot');
                          setResetRequested(false);
                          resetMessages();
                        }}
                        className="text-[11px] font-semibold text-[#003835] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Mobile Number
                    </label>
                    <div className="flex space-x-2">
                      <div className="relative flex-1">
                        <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 9876543210"
                          className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isSubmitting || resendTimer > 0}
                        onClick={handleRequestOtp}
                        className="px-3.5 py-2 rounded-xl bg-[#003835] text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap flex items-center space-x-1"
                      >
                        {resendTimer > 0 ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>{resendTimer}s</span>
                          </>
                        ) : (
                          <span>{otpSent ? 'Resend' : 'Send OTP'}</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {otpSent && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-[#374151] mb-1">
                          Enter 6-Digit OTP
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="123456"
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] tracking-widest font-mono focus:outline-none focus:border-[#003835]"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60"
                      >
                        <span>Verify & Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </form>
              )}
            </>
          )}

          {authModalMode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aisha Sharma"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Password * (min 8 chars, letters + numbers)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60"
              >
                <span>Create Account</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {authModalMode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>

              {resetRequested && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Reset Code
                    </label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="6-digit code"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] font-mono focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      New Password (min 8 chars, letters + numbers)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
              >
                {resetRequested ? 'Update Password' : 'Send Reset Code'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setResetRequested(false);
                  resetMessages();
                }}
                className="w-full text-center text-xs text-[#003835] font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
