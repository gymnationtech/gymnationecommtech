'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { DigitalMembershipCard, DigitalCardData } from '../../components/membership/DigitalMembershipCard';
import { apiClient, API_BASE_URL } from '../../lib/api';
import { validateIndianPhone, validateName } from '../../lib/validation';

export default function CustomerProfilePage() {
  const router = useRouter();
  const { customer, isAuthenticated, logout, openAuthModal, updateProfile } = useCustomerAuth();
  const [membershipCard, setMembershipCard] = useState<DigitalCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [trackOrderInput, setTrackOrderInput] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    if (customer) {
      setEditName(customer.name || '');
      setEditPhone(customer.phone || '');
    }
  }, [customer]);

  useEffect(() => {
    const fetchMemberCard = async () => {
      if (!customer) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Fetch official active/expired membership pass from backend DB
        const res = await apiClient.get('/membership/my-card', {
          params: {
            email: customer.email,
            phone: customer.phone,
          },
        });

        if (res.data?.success && res.data.data && res.data.data.status !== 'CANCELLED') {
          setMembershipCard(res.data.data);
          return;
        }
        setMembershipCard(null);
      } catch {
        // No active/purchased membership pass in DB
        setMembershipCard(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMemberCard();

    const fetchMyOrders = async () => {
      if (!customer) {
        setOrdersLoading(false);
        return;
      }
      try {
        setOrdersLoading(true);
        const res = await apiClient.get('/orders/my-orders');
        if (res.data?.success && Array.isArray(res.data.data)) {
          setMyOrders(res.data.data);
        }
      } catch {
        setMyOrders([]);
      } finally {
        setOrdersLoading(false);
      }
    };
    fetchMyOrders();
  }, [customer]);

  const handleTrackByNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackOrderInput.trim().toUpperCase();
    if (!clean) return;
    try {
      setTrackingLoading(true);
      setTrackError(null);
      const res = await apiClient.get('/orders/track', { params: { orderNumber: clean } });
      if (res.data?.success && res.data.data) {
        setTrackedOrder(res.data.data);
      }
    } catch (err: any) {
      setTrackedOrder(null);
      setTrackError(err.response?.data?.message || 'Order not found. Check your order number.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const nameCheck = validateName(editName);
    if (!nameCheck.isValid) {
      setProfileMsg({ type: 'error', text: nameCheck.error || 'Please enter a valid full name.' });
      return;
    }
    let cleanPhone: string | undefined;
    if (editPhone.trim()) {
      const phoneCheck = validateIndianPhone(editPhone);
      if (!phoneCheck.isValid) {
        setProfileMsg({ type: 'error', text: phoneCheck.error || 'Please enter a valid 10-digit Indian phone.' });
        return;
      }
      cleanPhone = phoneCheck.cleanPhone;
    }
    try {
      setSavingProfile(true);
      await updateProfile(editName.trim(), cleanPhone);
      setIsEditingProfile(false);
      setProfileMsg({ type: 'success', text: 'Profile information updated successfully.' });
    } catch (err: any) {
      setProfileMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  if (!isAuthenticated || !customer) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 pb-24">
        <PageHeaderBanner
          title="ATHLETE"
          accentWord="Profile"
          eyebrow="GYMNATION DIGITAL MEMBERSHIP DESK • SURAT"
          subtitle="Sign in or register your account to access your official digital gym pass, scan QR code at turnstile, and download PDF pass."
          bgImage="/membership_header.jpg"
          breadcrumbLabel="Athlete Profile"
        />

        <div className="max-w-md mx-auto px-6 -mt-8 relative z-10 text-center">
          <div className="p-8 bg-white border border-zinc-200 shadow-2xl space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#F2B91D]/20 text-[#B91C1C] mx-auto flex items-center justify-center font-bold text-2xl">
              👤
            </div>
            <h2 className="font-heading text-2xl font-bold uppercase text-zinc-900 tracking-wide">
              ACCOUNT SIGN-IN REQUIRED
            </h2>
            <p className="text-xs font-mono text-zinc-700 leading-relaxed">
              Please sign in or create an account to view and download your Digital Membership Card.
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                onClick={() => openAuthModal('login')}
                className="py-3 bg-[#F2B91D] hover:bg-yellow-400 text-black font-sans font-semibold text-xs uppercase tracking-widest transition-colors"
              >
                LOGIN TO ACCOUNT →
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="py-3 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-sans font-semibold text-xs uppercase tracking-widest transition-colors"
              >
                REGISTER NEW ATHLETE
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 pb-24">
      {/* Cinematic Banner */}
      <PageHeaderBanner
        title="ATHLETE"
        accentWord="Pass"
        eyebrow="GYMNATION DIGITAL MEMBERSHIP DESK • SURAT"
        subtitle={`Welcome back, ${customer.name}. Your active membership pass, valid till ${
          membershipCard ? new Date(membershipCard.endDate).toLocaleDateString('en-IN') : 'active period'
        }, is ready for turnstile scan and PDF download.`}
        bgImage="/membership_header.jpg"
        breadcrumbLabel="Digital Pass"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 -mt-6 relative z-10 space-y-10">
        {/* Top Profile Strip */}
        <div className="p-5 sm:p-6 bg-white border border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-[#7A1F25] to-[#F2B91D] text-zinc-900 flex items-center justify-center font-sans font-bold text-xl border-2 border-[#B91C1C]">
              {customer.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-sans font-bold text-xl text-zinc-900">
                  {customer.name}
                </h1>
                {membershipCard ? (
                  <span className={`px-2 py-0.5 font-mono text-[10px] font-semibold uppercase border ${
                    membershipCard.status === 'ACTIVE'
                      ? 'bg-emerald-950/80 text-emerald-400 border-emerald-600'
                      : 'bg-red-950/80 text-red-400 border-red-600'
                  }`}>
                    {membershipCard.status === 'ACTIVE' ? 'ACTIVE MEMBER' : 'EXPIRED PASS'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-zinc-900 text-zinc-500 border border-zinc-700 font-mono text-[10px] font-semibold uppercase">
                    REGISTERED USER
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-zinc-500 mt-0.5">
                {customer.email} {customer.phone ? `• ${customer.phone}` : '• Phone not added'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setProfileMsg(null);
                setIsEditingProfile((prev) => !prev);
              }}
              className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-sans font-bold text-xs uppercase tracking-wider transition-colors border border-zinc-200"
            >
              {isEditingProfile ? 'CLOSE EDIT' : '✎ EDIT PROFILE'}
            </button>
            <Link
              href="/membership"
              className="px-4 py-2.5 bg-[#F2B91D] hover:bg-yellow-400 text-black font-sans font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
            >
              <span>{membershipCard ? '⚡ UPGRADE PLAN' : '🏋️ PURCHASE GYM MEMBERSHIP'}</span>
            </Link>
            <button
              onClick={logout}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-sans font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2 border border-red-500 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>LOG OUT</span>
            </button>
          </div>
        </div>

        {profileMsg && (
          <div
            className={`p-4 text-xs font-mono border ${
              profileMsg.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                : 'bg-red-950/60 border-red-700 text-red-300'
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        {isEditingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="p-6 bg-white border border-[#B91C1C] space-y-4 shadow-xl"
          >
            <h2 className="font-heading text-xl font-bold uppercase text-zinc-900 tracking-wide">
              UPDATE PROFILE INFORMATION
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <label className="block text-zinc-500 uppercase mb-1">FULL NAME *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 focus:outline-none focus:border-[#B91C1C]"
                />
              </div>
              <div>
                <label className="block text-zinc-500 uppercase mb-1">MOBILE NUMBER (10-DIGIT INDIA)</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full bg-[#F8FAFC] border border-zinc-200 px-3.5 py-2.5 text-zinc-900 focus:outline-none focus:border-[#B91C1C]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-2 bg-[#F8FAFC] border border-zinc-200 text-zinc-500 hover:text-zinc-900 text-xs font-mono uppercase"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2 bg-[#F2B91D] hover:bg-yellow-400 text-black font-mono font-bold text-xs uppercase tracking-wider disabled:opacity-50"
              >
                {savingProfile ? 'SAVING...' : 'SAVE PROFILE'}
              </button>
            </div>
          </form>
        )}

        {/* Digital Membership Card Display Area */}
        <div className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <span className="text-xs font-mono font-medium uppercase text-[#B91C1C] tracking-widest">
              OFFICIAL GYMNATION IDENTIFICATION
            </span>
            <h2 className="font-heading text-3xl font-bold uppercase text-zinc-900 tracking-wide">
              DIGITAL MEMBERSHIP CARD
            </h2>
            <p className="text-xs font-mono text-zinc-500">
              Present this card on your smartphone at Bhatar turnstiles or print out the physical card using the button below.
            </p>
          </div>

          {loading ? (
            <div className="p-12 text-center bg-white border border-zinc-200 max-w-lg mx-auto font-mono text-xs text-zinc-500 uppercase">
              CHECKING MEMBERSHIP STATUS...
            </div>
          ) : membershipCard ? (
            <DigitalMembershipCard card={membershipCard} showPrintButton={true} />
          ) : (
            <div className="p-12 text-center bg-white border border-zinc-200 space-y-4 max-w-lg mx-auto">
              <span className="text-4xl block">🏋️</span>
              <h3 className="font-heading text-xl font-bold uppercase text-zinc-900">
                NO ACTIVE MEMBERSHIP PASS
              </h3>
              <p className="text-xs font-mono text-zinc-500">
                You have not purchased a gym membership yet. Purchase a plan to activate your official GymNation Digital Pass.
              </p>
              <Link
                href="/membership"
                className="inline-block px-6 py-3 bg-[#F2B91D] text-black font-sans font-semibold text-xs uppercase tracking-widest hover:bg-yellow-400 transition-colors"
              >
                PURCHASE GYM MEMBERSHIP →
              </Link>
            </div>
          )}
        </div>

        {/* My Orders & Shiprocket Live Tracking Section */}
        <div className="space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-4">
            <div>
              <span className="text-xs font-mono font-medium uppercase text-[#B91C1C] tracking-widest">
                ORDER HISTORY &amp; COURIER TRACKING
              </span>
              <h2 className="font-heading text-3xl font-bold uppercase text-zinc-900 tracking-wide">
                MY ORDERS &amp; TRACKING
              </h2>
            </div>

            <form onSubmit={handleTrackByNumber} className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                value={trackOrderInput}
                onChange={(e) => setTrackOrderInput(e.target.value.toUpperCase())}
                placeholder="Order ID (e.g. GN-2026-000001)"
                className="flex-1 sm:w-64 bg-white border border-zinc-200 px-3 py-2 text-xs font-mono text-zinc-900 uppercase focus:outline-none focus:border-[#B91C1C]"
              />
              <button
                type="submit"
                disabled={trackingLoading}
                className="px-4 py-2 bg-[#F2B91D] hover:bg-yellow-400 text-black font-mono font-bold text-xs uppercase tracking-wider disabled:opacity-50"
              >
                {trackingLoading ? '...' : 'TRACK'}
              </button>
            </form>
          </div>

          {trackError && (
            <div className="p-3 bg-red-950/60 border border-red-700 text-red-300 text-xs font-mono">
              {trackError}
            </div>
          )}

          {trackedOrder && (
            <div className="p-5 bg-white border border-[#B91C1C] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                <div className="font-mono text-xs">
                  <span className="text-zinc-500">TRACKED ORDER: </span>
                  <strong className="text-[#B91C1C] text-sm">{trackedOrder.orderNumber}</strong>
                </div>
                <span className="px-2.5 py-0.5 bg-[#841716] border border-[#841716] rounded text-white font-mono text-[10px] font-bold uppercase">
                  {trackedOrder.status}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {trackedOrder.timeline?.map((stage: any) => (
                  <div
                    key={stage.key}
                    className={`p-2.5 border rounded text-[10px] font-mono uppercase ${
                      stage.completed
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                        : 'bg-[#F8FAFC] border-zinc-200 text-zinc-500'
                    }`}
                  >
                    {stage.completed ? '✓ ' : '○ '}
                    {stage.label}
                  </div>
                ))}
              </div>
              {(trackedOrder.shipment?.awb || trackedOrder.shipment?.awbCode) && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs font-mono bg-[#F8FAFC] p-3 border border-zinc-200 rounded">
                  <div>
                    <span className="text-zinc-500">COURIER: </span>
                    <span className="text-zinc-900 font-bold">{trackedOrder.shipment.courierName || 'Shiprocket Partner'}</span>
                    <span className="text-zinc-500 mx-2">|</span>
                    <span className="text-zinc-500">AWB: </span>
                    <span className="text-[#841716] font-bold">
                      {trackedOrder.shipment.awb || trackedOrder.shipment.awbCode}
                    </span>
                  </div>
                  {trackedOrder.shipment.trackingUrl && (
                    <a
                      href={trackedOrder.shipment.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-[#F2B91D] text-black font-bold uppercase text-[10px] hover:bg-yellow-400"
                    >
                      LIVE SHIPROCKET TRACKING →
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {ordersLoading ? (
            <div className="p-8 text-center bg-white border border-zinc-200 font-mono text-xs text-zinc-500 uppercase">
              LOADING YOUR ORDERS...
            </div>
          ) : myOrders.length === 0 ? (
            <div className="p-8 text-center bg-white border border-zinc-200 space-y-3">
              <p className="text-xs font-mono text-zinc-500 uppercase">
                NO ORDERS FOUND FOR YOUR ACCOUNT YET.
              </p>
              <Link
                href="/products"
                className="inline-block px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-mono font-bold text-xs uppercase"
              >
                SHOP SUPPLEMENTS →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myOrders.map((ord) => (
                <div key={ord.id} className="p-5 bg-white border border-zinc-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
                    <div>
                      <div className="font-heading text-lg font-bold text-[#B91C1C] tracking-wider">
                        {ord.orderNumber}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 uppercase">
                        {new Date(ord.createdAt).toLocaleString('en-IN')} &bull; {ord.paymentMethod} ({ord.paymentStatus})
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-zinc-900">
                        ₹{(ord.total / 100).toLocaleString('en-IN')}
                      </span>
                      <span className="px-2.5 py-1 bg-[#B91C1C] border border-[#B91C1C] text-[#B91C1C] font-mono text-[10px] font-bold uppercase">
                        {ord.status}
                      </span>
                      <a
                        href={`${API_BASE_URL}/orders/${ord.id}/invoice`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 bg-white hover:bg-[#F2B91D] text-black font-mono font-bold text-[10px] uppercase tracking-wider transition-colors"
                      >
                        VIEW BILL
                      </a>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs font-mono text-zinc-700">
                    {ord.items?.map((it: any) => (
                      <div key={it.id} className="flex justify-between">
                        <span>
                          {it.nameSnapshot} &times; {it.qty}
                        </span>
                        <span className="text-zinc-500">
                          ₹{((it.priceSnapshot * it.qty) / 100).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {ord.timeline?.map((stage: any) => (
                      <div
                        key={stage.key}
                        className={`p-2 border rounded text-[10px] font-mono uppercase ${
                          stage.completed
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                            : 'bg-[#F8FAFC] border-zinc-200 text-zinc-500'
                        }`}
                      >
                        {stage.completed ? '✓ ' : '○ '}
                        {stage.label}
                      </div>
                    ))}
                  </div>

                  {(ord.shipment?.awb || ord.shipment?.awbCode) ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-[#F8FAFC] p-3 border border-zinc-200 rounded">
                      <div>
                        <span className="text-zinc-500">COURIER: </span>
                        <span className="text-zinc-900 font-bold">{ord.shipment.courierName || 'Shiprocket'}</span>
                        <span className="text-zinc-500 mx-2">|</span>
                        <span className="text-zinc-500">AWB: </span>
                        <span className="text-[#841716] font-bold">
                          {ord.shipment.awb || ord.shipment.awbCode}
                        </span>
                      </div>
                      {ord.shipment.trackingUrl && (
                        <a
                          href={ord.shipment.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1 bg-[#F2B91D] text-black font-bold uppercase text-[10px] hover:bg-yellow-400"
                        >
                          LIVE TRACKING →
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="text-[10px] font-mono text-zinc-500 uppercase">
                      Courier AWB &amp; Shiprocket live tracking link will appear here once dispatched from Admin Panel.
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Member Benefits & Facility Guidelines */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-xs font-mono">
          <div className="p-5 bg-white border border-zinc-200 space-y-1.5">
            <div className="text-[#B91C1C] font-bold uppercase tracking-wider text-sm font-heading">
              01 &bull; TURNSTILE CHECK-IN
            </div>
            <p className="text-zinc-500 leading-relaxed text-[11px]">
              Scan your digital card QR code or quote your Member ID at the front desk when entering the Bhatar training floor.
            </p>
          </div>

          <div className="p-5 bg-white border border-zinc-200 space-y-1.5">
            <div className="text-[#B91C1C] font-bold uppercase tracking-wider text-sm font-heading">
              02 &bull; COMPLIMENTARY INBODY SCAN
            </div>
            <p className="text-zinc-500 leading-relaxed text-[11px]">
              Show this pass to request your complimentary monthly InBody composition report and personal trainer consult.
            </p>
          </div>

          <div className="p-5 bg-white border border-zinc-200 space-y-1.5">
            <div className="text-[#B91C1C] font-bold uppercase tracking-wider text-sm font-heading">
              03 &bull; LOCKER & STEAM ACCESS
            </div>
            <p className="text-zinc-500 leading-relaxed text-[11px]">
              Active pass holders enjoy free RFID electronic lockers and shower/steam facilities Monday through Sunday.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
