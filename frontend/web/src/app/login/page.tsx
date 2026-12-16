'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { validateEmail, validatePassword, sanitizeInput } from '../../lib/validation';

export default function CustomerLoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, customer } = useCustomerAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.isValid) {
      setError(emailCheck.error || 'Invalid email address.');
      return;
    }

    const passwordCheck = validatePassword(password, 6);
    if (!passwordCheck.isValid) {
      setError(passwordCheck.error || 'Password is required.');
      return;
    }

    try {
      setSubmitting(true);
      const cleanEmail = sanitizeInput(email).toLowerCase();
      const success = await login(cleanEmail, password);
      if (success) {
        router.push('/');
      }
    } catch (err: any) {
      setError(err?.message || 'Login failed. Please check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && customer) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 py-20 px-6 text-center space-y-6">
        <div className="max-w-md mx-auto p-8 bg-white border border-zinc-200 space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F2B91D]/20 text-[#B91C1C] mx-auto flex items-center justify-center font-bold text-xl">
            ✓
          </div>
          <h1 className="font-heading text-2xl uppercase font-bold text-zinc-900 tracking-wide">
            YOU ARE LOGGED IN
          </h1>
          <p className="text-xs font-mono text-zinc-700">
            Welcome back, <strong className="text-[#B91C1C]">{customer.name}</strong> ({customer.email})
          </p>
          <div className="pt-4 flex flex-col gap-2">
            <Link
              href="/"
              className="py-3 bg-[#F2B91D] text-zinc-950 font-sans font-semibold text-xs uppercase tracking-widest hover:bg-yellow-400 transition-colors"
            >
              GO TO HOMEPAGE
            </Link>
            <Link
              href="/membership"
              className="py-3 bg-[#B91C1C] text-white font-sans font-semibold text-xs uppercase tracking-widest hover:bg-[#B91C1C] transition-colors"
            >
              VIEW MEMBERSHIP PLANS
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900">
      <PageHeaderBanner
        title="MEMBER"
        accentWord="Portal"
        eyebrow="GYMNATION ATHLETE ACCESS • BHATAR, SURAT"
        subtitle="Log in to manage your active gym pass, view workout progress, and track protein orders."
        bgImage="/about_header.jpg"
        breadcrumbLabel="Log In"
      />

      <div className="max-w-md mx-auto px-6 py-16">
        <div className="bg-white border border-zinc-200 rounded-lg p-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#7A1F25] via-[#F2B91D] to-[#7A1F25]" />

          <div className="mb-6 text-center">
            <h2 className="font-heading text-3xl font-bold uppercase text-zinc-900 tracking-wide">
              SIGN IN
            </h2>
            <p className="text-xs text-zinc-500 font-sans mt-1">
              Enter your GymNation account credentials below.
            </p>
          </div>

          {error && (
            <div className="p-3 mb-6 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-mono">
              [!] {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
            <div>
              <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
                EMAIL ADDRESS *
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

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold">
                  PASSWORD *
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-mono text-[#B91C1C] hover:underline uppercase tracking-wider"
                >
                  Forgot Password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-widest transition-colors shadow-sm disabled:opacity-50"
            >
              {submitting ? 'AUTHENTICATING...' : 'SIGN IN TO DASHBOARD'}
            </button>

            <div className="text-center pt-1">
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#841716] hover:underline"
              >
                Forgot your password? Reset via Email OTP &rarr;
              </Link>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-zinc-200 text-center text-xs font-sans">
            <span className="text-zinc-500">Don't have an account yet? </span>
            <Link href="/signup" className="text-[#B91C1C] font-bold uppercase tracking-wider hover:underline ml-1">
              Register Here &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
