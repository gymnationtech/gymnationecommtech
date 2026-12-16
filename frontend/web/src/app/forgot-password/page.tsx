'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/api';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { validateEmail, validatePassword, sanitizeInput } from '../../lib/validation';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'REQUEST' | 'RESET' | 'DONE'>('REQUEST');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.isValid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    try {
      setSubmitting(true);
      const cleanEmail = sanitizeInput(email).toLowerCase();
      const res = await apiClient.post('/auth/forgot-password', { email: cleanEmail });
      if (res.data?.success) {
        setEmail(cleanEmail);
        setDevOtpHint(res.data?.data?.devOtp || null);
        setInfo(res.data?.message || '6-digit OTP sent to your email.');
        setStep('RESET');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the valid 6-digit OTP.');
      return;
    }

    const passCheck = validatePassword(newPassword, 6);
    if (!passCheck.isValid) {
      setError(passCheck.error || 'New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiClient.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });
      if (res.data?.success) {
        setStep('DONE');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900">
      <PageHeaderBanner
        title="RESET"
        accentWord="Password"
        eyebrow="GYMNATION ACCOUNT RECOVERY"
        subtitle="Recover your account securely with a 6-digit Email OTP."
        bgImage="/about_header.jpg"
        breadcrumbLabel="Forgot Password"
      />

      <div className="max-w-md mx-auto px-6 py-16">
        <div className="bg-white border border-zinc-200 rounded-lg p-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#7A1F25] via-[#F2B91D] to-[#7A1F25]" />

          {step === 'DONE' ? (
            <div className="text-center space-y-5">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center font-bold text-xl">
                ✓
              </div>
              <h2 className="font-heading text-2xl font-bold uppercase text-zinc-900 tracking-wide">
                PASSWORD UPDATED
              </h2>
              <p className="text-xs font-mono text-zinc-700">
                Your password has been reset successfully. You can now sign in with your new password.
              </p>
              <Link
                href="/login"
                className="block w-full py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-widest transition-colors text-center"
              >
                GO TO LOGIN &rarr;
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 text-center">
                <h2 className="font-heading text-3xl font-bold uppercase text-zinc-900 tracking-wide">
                  {step === 'REQUEST' ? 'FORGOT PASSWORD' : 'VERIFY OTP & RESET'}
                </h2>
                <p className="text-xs text-zinc-500 font-sans mt-1">
                  {step === 'REQUEST'
                    ? 'Enter your registered email to receive a 6-digit OTP.'
                    : `Enter the 6-digit OTP sent to ${email}`}
                </p>
              </div>

              {error && (
                <div className="p-3 mb-5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-mono">
                  [!] {error}
                </div>
              )}

              {info && (
                <div className="p-3 mb-5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono space-y-1">
                  <div>{info}</div>
                  {devOtpHint && (
                    <div className="text-[#841716] font-bold">
                      DEV TEST OTP: {devOtpHint}
                    </div>
                  )}
                </div>
              )}

              {step === 'REQUEST' ? (
                <form onSubmit={handleRequestOtp} className="space-y-4 font-sans text-xs">
                  <div>
                    <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                      REGISTERED EMAIL *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="athlete@gymnation.in"
                      className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-widest transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'SENDING OTP...' : 'SEND 6-DIGIT OTP →'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4 font-sans text-xs">
                  <div>
                    <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                      6-DIGIT OTP *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-sm tracking-[0.35em] text-center"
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
                      placeholder="••••••••"
                      className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                      CONFIRM PASSWORD *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-widest transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'RESETTING...' : 'RESET PASSWORD →'}
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setOtp('');
                      setError(null);
                      setStep('REQUEST');
                    }}
                    className="w-full py-2 rounded-md border border-zinc-200 text-zinc-600 hover:text-zinc-900 font-mono text-[11px] uppercase tracking-wider"
                  >
                    &larr; CHANGE EMAIL / RESEND OTP
                  </button>
                </form>
              )}

              <div className="mt-6 pt-4 border-t border-zinc-200 text-center text-xs font-sans">
                <Link href="/login" className="text-[#B91C1C] font-bold uppercase tracking-wider hover:underline">
                  &larr; Back to Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
