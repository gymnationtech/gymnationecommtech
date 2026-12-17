'use client';

import React, { useState } from 'react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { apiClient } from '../../lib/api';
import { CloseIcon } from '../common/Icons';
import {
  validateName,
  validateEmail,
  validateIndianPhone,
  validatePassword,
  sanitizeInput,
} from '../../lib/validation';

export const CustomerAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    closeAuthModal,
    login,
    register,
  } = useCustomerAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(authModalMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Forgot Password OTP step state
  const [forgotStep, setForgotStep] = useState<'REQUEST' | 'RESET'>('REQUEST');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Sync mode with context when modal opens
  React.useEffect(() => {
    setMode(authModalMode);
    setForgotStep('REQUEST');
    setError(null);
    setInfo(null);
    setDevOtpHint(null);
  }, [authModalMode, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setMode(next);
    setError(null);
    setInfo(null);
    setDevOtpHint(null);
    if (next === 'forgot') {
      setForgotStep('REQUEST');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const nameCheck = validateName(name);
        if (!nameCheck.isValid) {
          setError(nameCheck.error || 'Please enter a valid full name.');
          setSubmitting(false);
          return;
        }
        const emailCheck = validateEmail(email);
        if (!emailCheck.isValid) {
          setError(emailCheck.error || 'Please enter a valid email address.');
          setSubmitting(false);
          return;
        }
        const phoneCheck = validateIndianPhone(phone);
        if (!phoneCheck.isValid) {
          setError(phoneCheck.error || 'Please enter a valid 10-digit Indian phone number.');
          setSubmitting(false);
          return;
        }
        const passCheck = validatePassword(password, 6);
        if (!passCheck.isValid) {
          setError(passCheck.error || 'Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        await register(
          sanitizeInput(name),
          sanitizeInput(email).toLowerCase(),
          password,
          phoneCheck.cleanPhone
        );
      } else if (mode === 'login') {
        const emailCheck = validateEmail(email);
        if (!emailCheck.isValid) {
          setError(emailCheck.error || 'Please enter a valid email address.');
          setSubmitting(false);
          return;
        }
        if (!password) {
          setError('Please provide your password.');
          setSubmitting(false);
          return;
        }
        await login(sanitizeInput(email).toLowerCase(), password);
      } else if (mode === 'forgot') {
        if (forgotStep === 'REQUEST') {
          const emailCheck = validateEmail(email);
          if (!emailCheck.isValid) {
            setError(emailCheck.error || 'Please enter your registered email address.');
            setSubmitting(false);
            return;
          }
          const cleanEmail = sanitizeInput(email).toLowerCase();
          const res = await apiClient.post('/auth/forgot-password', { email: cleanEmail });
          if (res.data?.success) {
            setEmail(cleanEmail);
            setDevOtpHint(res.data?.data?.devOtp || null);
            setInfo(res.data?.message || '6-digit OTP sent to your email.');
            setForgotStep('RESET');
          }
        } else {
          if (!/^\d{6}$/.test(otp.trim())) {
            setError('Please enter the valid 6-digit OTP.');
            setSubmitting(false);
            return;
          }
          const passCheck = validatePassword(newPassword, 6);
          if (!passCheck.isValid) {
            setError(passCheck.error || 'New password must be at least 6 characters.');
            setSubmitting(false);
            return;
          }
          if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            setSubmitting(false);
            return;
          }
          const res = await apiClient.post('/auth/reset-password', {
            email: sanitizeInput(email).toLowerCase(),
            otp: otp.trim(),
            newPassword,
          });
          if (res.data?.success) {
            setPassword('');
            setOtp('');
            setNewPassword('');
            setConfirmPassword('');
            setDevOtpHint(null);
            setMode('login');
            setForgotStep('REQUEST');
            setInfo('Password updated! Please sign in with your new password.');
          }
        }
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Request failed. Please check details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={closeAuthModal}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl relative overflow-hidden"
      >
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#841716] via-[#F2B91D] to-[#841716]" />

        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-zinc-200 flex items-start justify-between">
          <div>
            <div className="inline-block bg-red-50 text-[#841716] border border-red-200 rounded px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest font-semibold mb-1">
              {mode === 'forgot' ? 'ACCOUNT RECOVERY' : 'GYMNATION USER ACCOUNT'}
            </div>
            <h2 className="font-heading text-2xl font-bold uppercase text-zinc-900 tracking-wide">
              {mode === 'register'
                ? 'FIRST LOGIN OR REGISTER'
                : mode === 'forgot'
                ? 'RESET PASSWORD'
                : 'USER LOGIN'}
            </h2>
            <p className="text-xs text-zinc-600 font-sans mt-0.5">
              {mode === 'register'
                ? 'Create an account to proceed with checkout & track your orders.'
                : mode === 'forgot'
                ? forgotStep === 'REQUEST'
                  ? 'Enter your registered email to receive a 6-digit OTP.'
                  : `Enter the 6-digit OTP sent to ${email}`
                : 'Sign in to proceed with checkout & view your orders.'}
            </p>
          </div>
          <button
            onClick={closeAuthModal}
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            aria-label="Close Auth Modal"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle: Register / Login (hidden when in Forgot mode for focus) */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 border-b border-zinc-200 text-xs font-sans font-semibold uppercase tracking-wider">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-3 text-center transition-colors ${
                mode === 'register'
                  ? 'bg-[#841716] text-white'
                  : 'bg-[#F8FAFC] text-zinc-600 hover:text-zinc-900'
              }`}
            >
              1. REGISTER / SIGN UP
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-3 text-center transition-colors ${
                mode === 'login'
                  ? 'bg-[#841716] text-white'
                  : 'bg-[#F8FAFC] text-zinc-600 hover:text-zinc-900'
              }`}
            >
              2. USER LOGIN
            </button>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 font-sans text-xs">
          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-mono">
              [!] {error}
            </div>
          )}

          {info && (
            <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono space-y-1">
              <div>{info}</div>
              {devOtpHint && (
                <div className="text-[#841716] font-bold">
                  DEV TEST OTP: {devOtpHint}
                </div>
              )}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                FULL NAME *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Harshal Patil"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
              />
            </div>
          )}

          {(mode !== 'forgot' || forgotStep === 'REQUEST') && (
            <div>
              <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                {mode === 'forgot' ? 'REGISTERED EMAIL ADDRESS *' : 'EMAIL ADDRESS *'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. athlete@gymnation.in"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                PHONE / WHATSAPP NUMBER *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold">
                  PASSWORD *
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-semibold text-[#841716] hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
              />
            </div>
          )}

          {mode === 'forgot' && forgotStep === 'RESET' && (
            <>
              <div>
                <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                  6-DIGIT EMAIL OTP *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-sm tracking-[0.35em] text-center"
                />
              </div>

              <div>
                <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                  NEW PASSWORD *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                  CONFIRM NEW PASSWORD *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716] font-mono text-xs"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors shadow-sm disabled:opacity-50"
          >
            {submitting
              ? 'PROCESSING...'
              : mode === 'register'
              ? 'CONFIRM & REGISTER ACCOUNT'
              : mode === 'forgot'
              ? forgotStep === 'REQUEST'
                ? 'SEND 6-DIGIT OTP →'
                : 'RESET PASSWORD →'
              : 'SIGN IN TO GYMNATION'}
          </button>

          {mode === 'login' && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-xs font-semibold text-[#841716] hover:underline"
              >
                Forgot your password? Reset via Email OTP &rarr;
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="flex items-center justify-between pt-1 text-xs">
              {forgotStep === 'RESET' ? (
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep('REQUEST');
                    setOtp('');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-zinc-600 hover:text-zinc-900 font-medium"
                >
                  &larr; Change Email / Resend OTP
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#841716] hover:underline"
              >
                Back to Login &rarr;
              </button>
            </div>
          )}
        </form>

        {/* Footer info */}
        <div className="px-6 py-3 bg-[#F8FAFC] border-t border-zinc-200 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>Surat GymNation Official Hub</span>
          <span>Bhatar Char Rasta, Surat</span>
        </div>
      </div>
    </div>
  );
};
