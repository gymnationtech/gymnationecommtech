'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiClient } from '../../lib/api';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { CheckIcon, MapPinIcon, SearchIcon } from '../../components/common/Icons';

interface TimelineStage {
  key: string;
  label: string;
  completed: boolean;
  date?: string;
}

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  items?: Array<{
    id: string;
    nameSnapshot?: string;
    skuSnapshot?: string;
    priceSnapshot?: number;
    productName?: string;
    name?: string;
    variantLabel?: string;
    quantity?: number;
    qty?: number;
    unitPrice?: number;
    totalPrice?: number;
  }>;
  shippingAddress?: {
    name?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
  };
  shipment?: {
    awb?: string;
    awbCode?: string;
    courierName?: string;
    trackingUrl?: string;
    status?: string;
  } | null;
  liveTracking?: {
    etd?: string | null;
    currentStatus?: string | null;
    activities?: Array<{ date?: string; activity?: string; location?: string }>;
  } | null;
  timeline?: TimelineStage[];
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('order') || searchParams.get('orderNumber') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrder.toUpperCase());
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);

  const performTrack = async (ordNo: string, phoneNum?: string) => {
    const cleanOrder = ordNo.trim().toUpperCase();
    if (!cleanOrder) {
      setError('Please enter your Order Number (e.g. GN-2026-000001).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get('/orders/track', {
        params: {
          orderNumber: cleanOrder,
          ...(phoneNum && phoneNum.trim() ? { phone: phoneNum.trim() } : {}),
        },
      });
      if (res.data?.success && res.data?.data) {
        setTrackedOrder(res.data.data);
      } else {
        setTrackedOrder(null);
        setError(res.data?.message || 'No matching order found.');
      }
    } catch (err: any) {
      setTrackedOrder(null);
      setError(err?.response?.data?.message || 'Unable to locate order. Please verify your Order Number.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder.trim()) {
      performTrack(initialOrder);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performTrack(orderNumber, phone);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900">
      <PageHeaderBanner
        title="TRACK YOUR"
        accentWord="Order"
        eyebrow="LIVE SHIPMENT & STATUS LOOKUP"
        subtitle="Check real-time dispatch milestones, courier partner, and AWB tracking details using your Order ID."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Track Order"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-10 space-y-6">
        {/* Search Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-6 space-y-1.5">
              <label className="block text-xs font-sans font-semibold uppercase tracking-wide text-zinc-600">
                Order Number *
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="E.G. GN-2026-000001"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-sm text-zinc-900 uppercase focus:outline-none focus:border-[#841716]"
              />
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <label className="block text-xs font-sans font-semibold uppercase tracking-wide text-zinc-600">
                Phone (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full bg-[#F8FAFC] border border-zinc-300 rounded-md px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-[#841716]"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-[42px] px-5 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-sm"
              >
                <SearchIcon className="w-4 h-4" />
                <span>{loading ? 'TRACKING...' : 'TRACK ORDER'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}
        </form>

        {/* Tracked Order Result Card */}
        {trackedOrder && (
          <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 shadow-sm space-y-6">
            {/* Header Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
              <div>
                <div className="text-xs text-zinc-500 uppercase tracking-wide font-semibold">Order ID</div>
                <div className="font-heading text-xl font-bold text-[#841716]">{trackedOrder.orderNumber}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#841716]/10 border border-[#841716]/25 text-[#841716] text-xs font-bold uppercase">
                  {trackedOrder.status.replace(/_/g, ' ')}
                </span>
                <span className="px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-semibold uppercase">
                  {trackedOrder.paymentMethod} &bull; {trackedOrder.paymentStatus}
                </span>
              </div>
            </div>

            {/* 5-Stage Progress Timeline */}
            {trackedOrder.timeline && trackedOrder.timeline.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Shipment Progress
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {trackedOrder.timeline.map((stage) => (
                    <div
                      key={stage.key}
                      className={`p-3 rounded-lg border text-xs transition-colors ${
                        stage.completed
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                          : 'bg-[#F8FAFC] border-zinc-200 text-zinc-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {stage.completed ? (
                          <CheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="w-3 h-3 rounded-full border border-zinc-400 inline-block shrink-0" />
                        )}
                        <span className="leading-snug">{stage.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Courier, ETD & AWB Banner */}
            {(trackedOrder.shipment?.awb || trackedOrder.shipment?.awbCode) ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-zinc-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <div>
                      <span className="text-zinc-500">Courier Partner: </span>
                      <strong className="text-zinc-900">{trackedOrder.shipment.courierName || 'Express Courier'}</strong>
                    </div>
                    <div>
                      <span className="text-zinc-500">AWB Tracking No: </span>
                      <strong className="text-[#841716]">
                        {trackedOrder.shipment.awb || trackedOrder.shipment.awbCode}
                      </strong>
                    </div>
                    {trackedOrder.liveTracking?.etd && (
                      <div>
                        <span className="text-zinc-500">Estimated Delivery Date: </span>
                        <strong className="text-emerald-700">{trackedOrder.liveTracking.etd}</strong>
                      </div>
                    )}
                  </div>
                  {trackedOrder.shipment.trackingUrl && (
                    <a
                      href={trackedOrder.shipment.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      Live Courier Tracking &rarr;
                    </a>
                  )}
                </div>

                {trackedOrder.liveTracking?.activities && trackedOrder.liveTracking.activities.length > 0 && (
                  <div className="p-4 rounded-lg border border-zinc-200 bg-white space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                      Live Courier Scan History
                    </div>
                    <div className="space-y-2 border-l-2 border-[#841716]/30 pl-3.5">
                      {trackedOrder.liveTracking.activities.map((act, idx) => (
                        <div key={idx} className="text-xs space-y-0.5">
                          <div className="font-semibold text-zinc-900">{act.activity}</div>
                          <div className="text-[11px] text-zinc-500">
                            {[act.location, act.date].filter(Boolean).join(' • ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-600">
                Courier AWB tracking number will appear here as soon as your parcel is dispatched from our Surat hub.
              </div>
            )}

            {/* Items & Summary Split */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-zinc-200">
              {/* Items */}
              <div className="space-y-3">
                <h3 className="font-heading font-bold text-sm uppercase text-zinc-900">
                  Items Ordered ({trackedOrder.items?.length || 0})
                </h3>
                <div className="space-y-2">
                  {trackedOrder.items?.map((item) => {
                    const qty = item.qty ?? item.quantity ?? 1;
                    const unitPaise = item.priceSnapshot ?? item.unitPrice ?? 0;
                    const price = item.totalPrice ?? unitPaise * qty;
                    const itemTitle = item.nameSnapshot || item.productName || item.name || 'Supplement Product';
                    const subMeta = item.variantLabel || (item.skuSnapshot ? `SKU: ${item.skuSnapshot}` : '');
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-md bg-[#F8FAFC] border border-zinc-200 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-900 truncate">
                            {itemTitle}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {subMeta ? `${subMeta} • ` : ''}Qty: {qty}
                          </div>
                        </div>
                        {price > 0 && (
                          <div className="font-bold text-[#841716] shrink-0">
                            ₹{(price / 100).toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Address + Amount */}
              <div className="space-y-4">
                {trackedOrder.shippingAddress && (
                  <div className="space-y-1.5 text-xs">
                    <h3 className="font-heading font-bold text-sm uppercase text-zinc-900 flex items-center gap-1.5">
                      <MapPinIcon className="w-4 h-4 text-[#841716]" />
                      Delivery Address
                    </h3>
                    <div className="p-3 rounded-md bg-[#F8FAFC] border border-zinc-200 text-zinc-600 space-y-0.5">
                      <div className="font-semibold text-zinc-900">{trackedOrder.shippingAddress.name}</div>
                      <div>{trackedOrder.shippingAddress.line1}</div>
                      {trackedOrder.shippingAddress.line2 && <div>{trackedOrder.shippingAddress.line2}</div>}
                      <div>
                        {trackedOrder.shippingAddress.city}, {trackedOrder.shippingAddress.state} &ndash;{' '}
                        {trackedOrder.shippingAddress.pincode}
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-md bg-[#F8FAFC] border border-zinc-200 text-xs space-y-1.5">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span>₹{(trackedOrder.subtotal / 100).toLocaleString('en-IN')}</span>
                  </div>
                  {trackedOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>-₹{(trackedOrder.discount / 100).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-600">
                    <span>Delivery (Pan-India)</span>
                    <span className="font-bold text-emerald-700">
                      {trackedOrder.shippingFee === 0
                        ? 'FREE'
                        : `₹${(trackedOrder.shippingFee / 100).toLocaleString('en-IN')}`}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-[#841716] border-t border-zinc-200 pt-2">
                    <span>Total Paid / Payable</span>
                    <span>₹{(trackedOrder.total / 100).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Links Help Card */}
        <div className="bg-white border border-zinc-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
          <div>
            Logged-in customer? View all past orders directly inside your{' '}
            <Link href="/profile" className="text-[#841716] font-semibold hover:underline">
              Customer Profile
            </Link>
            .
          </div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <Link href="/shipping-policy" className="text-[#841716] hover:underline">
              Shipping Policy
            </Link>
            <Link href="/refund-policy" className="text-[#841716] hover:underline">
              Refund Policy
            </Link>
            <Link href="/contact" className="text-[#841716] hover:underline">
              Need Help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-10 text-xs text-zinc-500 uppercase">
          Loading Order Tracker...
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
