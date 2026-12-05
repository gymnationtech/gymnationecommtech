'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { apiClient } from '../../lib/api';
import { CheckIcon } from '../../components/common/Icons';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import {
  validateName,
  validateIndianPhone,
  validateEmail,
  validatePincode,
  sanitizeInput,
} from '../../lib/validation';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface CourierOption {
  courierId: number;
  courierName: string;
  rate: number;
  etd: string;
  isCodAvailable: boolean;
  zone?: string;
}

interface ServerPricing {
  subtotal: number;
  discount: number;
  shippingFee: number;
  taxAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  total: number;
  shippingRule?: {
    freeShippingThreshold: number;
    isFreeShipping: boolean;
    flatShippingFee: number;
    source?: 'FREE' | 'SHIPROCKET' | 'FLAT';
    totalWeightKg?: number;
    selectedCourier?: CourierOption | null;
    availableCouriers?: CourierOption[];
  };
  appliedCoupon?: {
    code: string;
    type: string;
    value: number;
    discountAmount: number;
  } | null;
}

export default function CheckoutPage() {
  const { items, subtotalPaise, clearCart } = useCart();
  const { customer, isAuthenticated, openAuthModal } = useCustomerAuth();

  // Shipping & Contact Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('Surat');
  const [state, setState] = useState('Gujarat');
  const [pincode, setPincode] = useState('395009');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD' | 'STORE_PICKUP'>('ONLINE');

  // Coupon
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Server-authoritative pricing
  const [serverPricing, setServerPricing] = useState<ServerPricing | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);

  // Order Submission State
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Prefill logged-in customer info
  useEffect(() => {
    if (customer) {
      setName((prev) => prev || customer.name || '');
      setEmail((prev) => prev || customer.email || '');
      setPhone((prev) => prev || customer.phone || '');
    }
  }, [customer]);

  // Fetch authoritative server-side pricing from PostgreSQL + Shiprocket whenever cart/method/state/pincode/courier/coupon changes
  const refreshServerPricing = useCallback(async () => {
    if (!items || items.length === 0) {
      setServerPricing(null);
      return;
    }
    try {
      setPricingLoading(true);
      const cleanPin = pincode.trim().replace(/\D/g, '');
      const validPin = /^[1-9][0-9]{5}$/.test(cleanPin) ? cleanPin : undefined;

      const res = await apiClient.post('/cart/validate', {
        items: items.map((it) => ({
          variantId: it.id,
          qty: Math.max(1, Math.floor(it.qty)),
        })),
        couponCode: appliedCouponCode || undefined,
        state: sanitizeInput(state) || 'Gujarat',
        pincode: validPin,
        courierId: validPin ? selectedCourierId || undefined : undefined,
        paymentMethod,
      });
      if (res.data?.success && res.data.data) {
        setServerPricing(res.data.data);
        setError(null);
      }
    } catch (err: any) {
      // Surface stock/rule/serviceability errors from server immediately
      const msg = err.response?.data?.message;
      if (msg) setError(msg);
    } finally {
      setPricingLoading(false);
    }
  }, [items, appliedCouponCode, state, pincode, selectedCourierId, paymentMethod]);

  useEffect(() => {
    refreshServerPricing();
  }, [refreshServerPricing]);

  const handleApplyCoupon = async () => {
    const clean = sanitizeInput(couponCode).toUpperCase();
    if (!clean) return;
    try {
      setApplyingCoupon(true);
      setCouponError(null);
      const activeSubtotal = serverPricing?.subtotal ?? subtotalPaise;
      const res = await apiClient.post('/coupons/apply', {
        code: clean,
        subtotal: activeSubtotal,
      });
      if (res.data?.success) {
        setAppliedCouponCode(clean);
      }
    } catch (err: any) {
      setCouponError(err.response?.data?.message || 'Invalid or expired promo coupon');
      setAppliedCouponCode(null);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setCouponCode('');
    setCouponError(null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!items || items.length === 0) {
      setError('Your cart is empty. Add products before checking out.');
      return;
    }

    const nameCheck = validateName(name);
    if (!nameCheck.isValid) {
      setError(nameCheck.error || 'Please enter recipient name.');
      return;
    }

    const phoneCheck = validateIndianPhone(phone);
    if (!phoneCheck.isValid) {
      setError(phoneCheck.error || 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    const emailCheck = validateEmail(email);
    if (!emailCheck.isValid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    const cleanLine1 = sanitizeInput(line1);
    if (!cleanLine1 || cleanLine1.length < 3) {
      setError('Please enter a complete delivery street address.');
      return;
    }

    const cleanCity = sanitizeInput(city);
    const cleanState = sanitizeInput(state);
    if (!cleanCity || !cleanState) {
      setError('City and State are required.');
      return;
    }

    const pinCheck = validatePincode(pincode);
    if (!pinCheck.isValid) {
      setError(pinCheck.error || 'Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    try {
      setSubmitting(true);
      const cleanName = sanitizeInput(name);
      const cleanEmail = sanitizeInput(email).toLowerCase();
      const cleanPin = pincode.trim().replace(/\D/g, '');
      const cleanLine2 = sanitizeInput(line2);
      const cleanNotes = sanitizeInput(notes);

      const addressObj = {
        name: cleanName,
        phone: phoneCheck.cleanPhone,
        email: cleanEmail,
        line1: cleanLine1,
        ...(cleanLine2 && { line2: cleanLine2 }),
        city: cleanCity,
        state: cleanState,
        pincode: cleanPin,
        country: 'India',
      };

      // Note: Only variantId + qty + couponCode + paymentMethod sent; server computes all prices & totals
      const orderPayload = {
        guestEmail: cleanEmail,
        guestPhone: phoneCheck.cleanPhone,
        shippingAddress: addressObj,
        billingAddress: addressObj,
        items: items.map((it) => ({
          variantId: it.id,
          qty: Math.max(1, Math.floor(it.qty)),
        })),
        couponCode: appliedCouponCode || undefined,
        courierId: serverPricing?.shippingRule?.selectedCourier?.courierId || selectedCourierId || undefined,
        paymentMethod,
        ...(cleanNotes && { notes: cleanNotes }),
      };

      const res = await apiClient.post('/checkout/create-order', orderPayload);
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to initialize order');
      }

      const { order, razorpay } = res.data.data;

      if (paymentMethod === 'COD' || paymentMethod === 'STORE_PICKUP') {
        setConfirmedOrder(order);
        clearCart();
        return;
      }

      if (!razorpay?.razorpayOrderId) {
        throw new Error('Failed to initialize Razorpay payment session.');
      }

      // Online Razorpay Flow
      if (!window.Razorpay) {
        const verifyRes = await apiClient.post('/checkout/verify-payment', {
          orderId: order.id,
          razorpayOrderId: razorpay.razorpayOrderId,
          razorpayPaymentId: `pay_sim_${Date.now()}`,
          razorpaySignature: 'sig_sim_demo',
        });
        if (verifyRes.data?.success) {
          setConfirmedOrder(verifyRes.data.data.order);
          clearCart();
        }
        return;
      }

      const options = {
        key: razorpay.key,
        amount: razorpay.amount,
        currency: razorpay.currency || 'INR',
        name: 'GymNation – The Fitness Hub',
        description: `Order: ${order.orderNumber}`,
        image: '/gymnationlogo.png',
        order_id: razorpay.razorpayOrderId,
        handler: async (response: any) => {
          try {
            const verifyRes = await apiClient.post('/checkout/verify-payment', {
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            if (verifyRes.data?.success) {
              setConfirmedOrder(verifyRes.data.data.order || { ...order, status: 'PAID' });
              clearCart();
            }
          } catch (verr: any) {
            setError('Payment verification failed: ' + (verr.response?.data?.message || verr.message));
          }
        },
        prefill: { name: cleanName, email: cleanEmail, contact: phoneCheck.cleanPhone },
        config: {
          display: {
            blocks: {
              upi: {
                name: 'Pay via UPI / QR',
                instruments: [{ method: 'upi' }],
              },
            },
            sequence: ['block.upi'],
            preferences: { show_default_blocks: true },
          },
        },
        theme: { color: '#7A1F25' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Order failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const displaySubtotal = serverPricing?.subtotal ?? subtotalPaise;
  const displayDiscount = serverPricing?.discount ?? 0;
  const displayShipping = serverPricing?.shippingFee ?? 0;
  const displayTax = serverPricing?.taxAmount ?? 0;
  const displayTotal = serverPricing?.total ?? Math.max(0, displaySubtotal - displayDiscount + displayShipping);

  return (
    <div className="min-h-screen bg-[#0B0A0A] text-[#F4EFE8] pb-24">
      <PageHeaderBanner
        title="SECURE"
        accentWord="Checkout"
        eyebrow="256-BIT ENCRYPTED ORDER PROCESSING • SERVER-VERIFIED PRICING"
        subtitle="Complete your shipping details and choose Online Payment (UPI / Cards), Cash on Delivery, or Express Surat Store Pickup."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Checkout"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 -mt-4 relative z-10">
        {!isAuthenticated && !confirmedOrder ? (
          <div className="max-w-lg mx-auto bg-[#161313] border border-[#F2B91D]/40 p-8 sm:p-10 text-center space-y-5 shadow-2xl">
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-wider">
              FIRST LOGIN OR REGISTER
            </h2>
            <p className="text-xs font-mono text-zinc-400">
              Please login or register your account first to proceed to checkout and track your order.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="flex-1 py-3 bg-[#F2B91D] hover:bg-yellow-400 text-black font-heading font-bold text-xs uppercase tracking-wider transition-colors"
              >
                USER LOGIN &rarr;
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="flex-1 py-3 bg-[#7A1F25] hover:bg-[#92262D] text-white font-heading font-bold text-xs uppercase tracking-wider transition-colors"
              >
                REGISTER ACCOUNT &rarr;
              </button>
            </div>
          </div>
        ) : confirmedOrder ? (
          <div className="max-w-xl mx-auto bg-[#161313] border border-emerald-700/60 p-8 sm:p-10 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 bg-emerald-950 border border-emerald-600 text-emerald-400 mx-auto flex items-center justify-center">
              <CheckIcon className="w-8 h-8" />
            </div>
            <h2 className="font-heading text-3xl font-extrabold uppercase text-white tracking-wider">
              ORDER CONFIRMED
            </h2>
            <p className="text-xs font-mono text-zinc-300 leading-relaxed">
              Thank you for ordering from GymNation. Your order{' '}
              <strong className="text-[#F2B91D]">{confirmedOrder.orderNumber}</strong> has been placed
              for <strong className="text-white">₹{(confirmedOrder.total / 100).toLocaleString('en-IN')}</strong>.
            </p>
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/products"
                className="px-6 py-3 bg-[#F2B91D] hover:bg-white text-black font-mono font-bold text-xs uppercase tracking-wider transition-colors"
              >
                CONTINUE SHOPPING
              </Link>
              <Link
                href="/profile"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-mono font-bold text-xs uppercase tracking-wider border border-white/20 transition-colors"
              >
                VIEW PROFILE
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="max-w-lg mx-auto bg-[#161313] border border-white/15 p-10 text-center space-y-5">
            <h2 className="font-heading text-2xl font-bold uppercase text-white">YOUR CART IS EMPTY</h2>
            <p className="text-xs font-mono text-zinc-400">
              Add supplements or Men&apos;s Health products to your cart before proceeding to checkout.
            </p>
            <Link
              href="/products"
              className="inline-block px-6 py-3 bg-[#F2B91D] text-black font-mono font-bold text-xs uppercase tracking-wider hover:bg-white transition-colors"
            >
              BROWSE PRODUCTS →
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Shipping, Contact & Payment Method */}
            <div className="lg:col-span-7 bg-[#161313] border border-white/15 p-6 sm:p-8 space-y-6">
              {error && (
                <div className="p-3.5 bg-red-950/70 border border-red-600 text-red-200 text-xs font-mono">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <h2 className="font-heading text-xl font-bold uppercase text-[#F2B91D] tracking-wider border-b border-white/10 pb-2">
                  1. CONTACT & SHIPPING DETAILS
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                  <div>
                    <label className="block text-zinc-400 uppercase mb-1">FULL NAME *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rahul Patel"
                      className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 uppercase mb-1">MOBILE NUMBER (10 DIGITS) *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                    />
                  </div>
                </div>

                <div className="text-xs font-mono">
                  <label className="block text-zinc-400 uppercase mb-1">EMAIL ADDRESS *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="athlete@gymnation.in"
                    className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                  />
                </div>

                <div className="text-xs font-mono">
                  <label className="block text-zinc-400 uppercase mb-1">ADDRESS LINE 1 (HOUSE / STREET / AREA) *</label>
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Flat 402, Skyview Residency, Bhatar"
                    className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                  />
                </div>

                <div className="text-xs font-mono">
                  <label className="block text-zinc-400 uppercase mb-1">LANDMARK / APARTMENT (OPTIONAL)</label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Near Bhatar Char Rasta"
                    className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                  <div>
                    <label className="block text-zinc-400 uppercase mb-1">CITY *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 uppercase mb-1">STATE *</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 uppercase mb-1">PIN CODE (6 DIGITS) *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                    />
                  </div>
                </div>

                <div className="text-xs font-mono">
                  <label className="block text-zinc-400 uppercase mb-1">DELIVERY NOTES (OPTIONAL)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Call before delivery, etc."
                    className="w-full bg-[#0B0A0A] border border-white/15 px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F2B91D]"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-3 pt-2">
                <h2 className="font-heading text-xl font-bold uppercase text-[#F2B91D] tracking-wider border-b border-white/10 pb-2">
                  2. PAYMENT METHOD
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  {[
                    { id: 'ONLINE', title: 'ONLINE PAY', sub: 'UPI / Cards / Netbanking' },
                    { id: 'COD', title: 'CASH ON DELIVERY', sub: 'Pay at doorstep' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id as any)}
                      className={`p-3.5 border text-left transition-colors ${
                        paymentMethod === m.id
                          ? 'bg-[#7A1F25]/30 border-[#F2B91D] text-white'
                          : 'bg-[#0B0A0A] border-white/15 text-zinc-400 hover:border-white/40'
                      }`}
                    >
                      <div className="font-bold uppercase text-white">{m.title}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Shiprocket Courier Selection (Weight + Zone Based) */}
              {paymentMethod !== 'STORE_PICKUP' &&
                !serverPricing?.shippingRule?.isFreeShipping &&
                (serverPricing?.shippingRule?.availableCouriers?.length ?? 0) > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <h2 className="font-heading text-xl font-bold uppercase text-[#F2B91D] tracking-wider">
                        3. COURIER PARTNER (SHIPROCKET)
                      </h2>
                      <span className="text-[10px] font-mono text-zinc-400 uppercase">
                        WEIGHT: {serverPricing?.shippingRule?.totalWeightKg?.toFixed(2)} KG &bull; PIN: {pincode}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                      {serverPricing!.shippingRule!.availableCouriers!.slice(0, 6).map((c) => {
                        const isSelected =
                          (serverPricing?.shippingRule?.selectedCourier?.courierId ?? selectedCourierId) === c.courierId;
                        return (
                          <button
                            key={c.courierId}
                            type="button"
                            onClick={() => setSelectedCourierId(c.courierId)}
                            className={`p-3 border text-left transition-colors flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-[#7A1F25]/30 border-[#F2B91D] text-white'
                                : 'bg-[#0B0A0A] border-white/15 text-zinc-400 hover:border-white/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{c.courierName}</div>
                              <div className="text-[10px] text-zinc-400 mt-0.5">
                                Est: {c.etd}{c.zone ? ` • Zone ${c.zone.replace('z_', '').toUpperCase()}` : ''}
                              </div>
                            </div>
                            <div className="font-bold text-[#F2B91D] shrink-0">₹{c.rate}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* Right: Server-Verified Order Summary & Coupon */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#161313] border border-white/15 p-6 space-y-5 sticky top-24">
                <h2 className="font-heading text-xl font-bold uppercase text-[#F2B91D] tracking-wider border-b border-white/10 pb-2">
                  ORDER SUMMARY ({items.length})
                </h2>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 text-xs font-mono border-b border-white/10 pb-2.5">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{item.name}</div>
                        <div className="text-[10px] text-zinc-400">
                          {item.variantLabel} &times; {item.qty}
                        </div>
                      </div>
                      <div className="text-[#F2B91D] font-bold shrink-0">
                        ₹{((item.pricePaise * item.qty) / 100).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Promo Coupon */}
                <div className="space-y-2 pt-1">
                  <label className="block text-[10px] font-mono text-zinc-400 uppercase">PROMO COUPON CODE</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="E.G. WELCOME10"
                      className="flex-1 bg-[#0B0A0A] border border-white/15 px-3 py-2 text-xs font-mono text-white uppercase focus:outline-none focus:border-[#F2B91D]"
                    />
                    {appliedCouponCode ? (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="px-3 py-2 bg-red-950/70 border border-red-700 text-red-300 text-xs font-mono uppercase"
                      >
                        REMOVE
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={applyingCoupon}
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 bg-[#7A1F25] hover:bg-[#92262D] text-white text-xs font-mono font-bold uppercase disabled:opacity-50"
                      >
                        {applyingCoupon ? '...' : 'APPLY'}
                      </button>
                    )}
                  </div>
                  {couponError && <p className="text-[11px] font-mono text-red-400">{couponError}</p>}
                  {appliedCouponCode && (
                    <p className="text-[11px] font-mono text-emerald-400">
                      ✓ Coupon {appliedCouponCode} applied!
                    </p>
                  )}
                </div>

                {/* Server-Verified Totals */}
                <div className="space-y-2 text-xs font-mono border-t border-white/10 pt-4">
                  <div className="flex justify-between text-zinc-400">
                    <span>SUBTOTAL (GST INCL.):</span>
                    <span className="text-white">₹{(displaySubtotal / 100).toLocaleString('en-IN')}</span>
                  </div>
                  {displayDiscount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>COUPON DISCOUNT:</span>
                      <span>-₹{(displayDiscount / 100).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-400 gap-2">
                    <span className="truncate">
                      SHIPPING
                      {serverPricing?.shippingRule?.selectedCourier
                        ? ` (${serverPricing.shippingRule.selectedCourier.courierName} • ${serverPricing.shippingRule.totalWeightKg}kg)`
                        : ''}
                      :
                    </span>
                    <span className="text-white shrink-0">
                      {displayShipping === 0 ? 'FREE' : `₹${(displayShipping / 100).toLocaleString('en-IN')}`}
                    </span>
                  </div>
                  {displayTax > 0 && (
                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>INCLUDED GST BREAKUP:</span>
                      <span>₹{(displayTax / 100).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-[#F2B91D] border-t border-white/15 pt-3">
                    <span>TOTAL PAYABLE:</span>
                    <span>
                      {pricingLoading
                        ? 'CALCULATING...'
                        : `₹${(displayTotal / 100).toLocaleString('en-IN')}`}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || pricingLoading}
                  className="w-full py-4 bg-[#F2B91D] hover:bg-white text-black font-heading font-extrabold text-base uppercase tracking-wider transition-colors shadow-lg disabled:opacity-50"
                >
                  {submitting
                    ? 'PROCESSING ORDER...'
                    : paymentMethod === 'ONLINE'
                    ? `PAY ₹${(displayTotal / 100).toLocaleString('en-IN')} SECURELY →`
                    : `PLACE ORDER (₹${(displayTotal / 100).toLocaleString('en-IN')}) →`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
