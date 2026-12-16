'use client';

import React, { useState } from 'react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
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

  const [mode, setMode] = useState<'login' | 'register'>(authModalMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync mode with context
  React.useEffect(() => {
    setMode(authModalMode);
  }, [authModalMode]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
      } else {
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
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={closeAuthModal}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border-2 border-[#B91C1C] shadow-2xl relative overflow-hidden"
      >
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#B91C1C] via-[#F2B91D] to-[#B91C1C]" />

        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-zinc-200 flex items-start justify-between">
          <div>
            <div className="inline-block bg-red-50 text-[#B91C1C] border border-red-200 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-widest font-semibold mb-1">
              GYMNATION USER ACCOUNT
            </div>
            <h2 className="font-heading text-2xl font-bold uppercase text-zinc-900 tracking-wide">
              {mode === 'register' ? 'FIRST LOGIN OR REGISTER' : 'USER LOGIN'}
            </h2>
            <p className="text-xs text-zinc-600 font-sans mt-0.5">
              {mode === 'register'
                ? 'First login or register to proceed with checkout & track your orders.'
                : 'First login or register to proceed with checkout & view your orders.'}
            </p>
          </div>
          <button
            onClick={closeAuthModal}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 transition-colors"
            aria-label="Close Auth Modal"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle: Register / Login */}
        <div className="grid grid-cols-2 border-b border-zinc-200 text-xs font-sans font-semibold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-3 text-center transition-colors ${
              mode === 'register'
                ? 'bg-[#B91C1C] text-white'
                : 'bg-[#F8FAFC] text-zinc-600 hover:text-zinc-900'
            }`}
          >
            1. REGISTER / SIGN UP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-3 text-center transition-colors ${
              mode === 'login'
                ? 'bg-[#B91C1C] text-white'
                : 'bg-[#F8FAFC] text-zinc-600 hover:text-zinc-900'
            }`}
          >
            2. USER LOGIN
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 font-sans text-xs">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-mono">
              [!] {error}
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
                placeholder="e.g. Harshil Patel"
                className="w-full bg-[#F8FAFC] border border-zinc-300 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
              EMAIL ADDRESS *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. athlete@gymnation.in"
              className="w-full bg-[#F8FAFC] border border-zinc-300 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
            />
          </div>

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
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-zinc-700 font-heading uppercase tracking-wider font-bold mb-1">
              PASSWORD *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-[#F8FAFC] border border-zinc-300 px-3.5 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#B91C1C] font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors shadow-lg disabled:opacity-50"
          >
            {submitting
              ? 'PROCESSING...'
              : mode === 'register'
              ? 'CONFIRM & REGISTER ACCOUNT'
              : 'SIGN IN TO GYMNATION'}
          </button>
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
