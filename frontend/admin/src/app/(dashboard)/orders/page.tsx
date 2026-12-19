'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient, API_BASE_URL } from '../../../lib/api';
import { useLiveSyncTick } from '../../../components/LiveSyncBridge';
import { ShipCourierModal } from '../../../components/orders/ShipCourierModal';

interface OrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  guestEmail?: string | null;
  guestPhone?: string | null;
  shippingAddress: any;
  customer?: {
    name: string;
    email: string;
    phone?: string | null;
  } | null;
  items: Array<{
    id: string;
    nameSnapshot: string;
    skuSnapshot: string;
    priceSnapshot: number;
    qty: number;
  }>;
  shipment?: {
    id: string;
    awb: string | null;
    courierName: string | null;
    status: string;
    trackingUrl: string | null;
    labelUrl: string | null;
  } | null;
  payments?: Array<{
    provider: string;
    status: string;
    amount: number;
    razorpayPaymentId?: string | null;
  }>;
}

const STATUS_TABS = [
  { label: 'ALL ORDERS', value: 'ALL' },
  { label: 'PAID / NEW', value: 'PAID' },
  { label: 'PROCESSING', value: 'PROCESSING' },
  { label: 'SHIPPED', value: 'SHIPPED' },
  { label: 'DELIVERED', value: 'DELIVERED' },
  { label: 'PENDING PAYMENT', value: 'PENDING_PAYMENT' },
  { label: 'CANCELLED', value: 'CANCELLED' },
];

const SEED_ORDERS: OrderSummary[] = [
  {
    id: 'ord_1',
    orderNumber: 'GN-2026-001091',
    createdAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    status: 'PAID',
    paymentStatus: 'PAID',
    paymentMethod: 'ONLINE',
    subtotal: 749900,
    discount: 0,
    shippingFee: 0,
    total: 749900,
    customer: { name: 'Harshil Patel', email: 'harshil.patel@gmail.com', phone: '+91 98250 12345' },
    shippingAddress: { name: 'Harshil Patel', line1: '402, Royal Residency, Bhatar Char Rasta', city: 'Surat', state: 'Gujarat', pincode: '395017', phone: '+91 98250 12345' },
    items: [{ id: 'item_1', nameSnapshot: 'GymNation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)', skuSnapshot: 'GN-WHEY-ISO-10LB', priceSnapshot: 749900, qty: 1 }],
    payments: [{ provider: 'RAZORPAY', status: 'CAPTURED', amount: 749900, razorpayPaymentId: 'pay_OMs8892183' }],
  },
  {
    id: 'ord_2',
    orderNumber: 'GN-2026-001090',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    status: 'PAID',
    paymentStatus: 'PAID',
    paymentMethod: 'ONLINE',
    subtotal: 129900,
    discount: 0,
    shippingFee: 0,
    total: 129900,
    customer: { name: 'Rohan Mehta', email: 'rohan.mehta@yahoo.com', phone: '+91 98980 55443' },
    shippingAddress: { name: 'Rohan Mehta', line1: '12, Shreenathji Society, Ghod Dod Road', city: 'Surat', state: 'Gujarat', pincode: '395007', phone: '+91 98980 55443' },
    items: [{ id: 'item_2', nameSnapshot: 'GymNation 100% Pure Micronized Creatine 500g (200 Mesh)', skuSnapshot: 'GN-CREATINE-500G', priceSnapshot: 129900, qty: 1 }],
    payments: [{ provider: 'RAZORPAY', status: 'CAPTURED', amount: 129900, razorpayPaymentId: 'pay_OMs8891924' }],
  },
  {
    id: 'ord_3',
    orderNumber: 'GN-2026-001089',
    createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    status: 'PROCESSING',
    paymentStatus: 'PENDING',
    paymentMethod: 'COD',
    subtotal: 389900,
    discount: 0,
    shippingFee: 5000,
    total: 394900,
    customer: { name: 'Vikram Rajput', email: 'vikram.rajput@outlook.com', phone: '+91 99040 33221' },
    shippingAddress: { name: 'Vikram Rajput', line1: 'Villa 8, Vesu Canal Road', city: 'Surat', state: 'Gujarat', pincode: '395007', phone: '+91 99040 33221' },
    items: [{ id: 'item_3', nameSnapshot: 'Anabolic Mass Gainer 5 KG (Chocolate Fudge)', skuSnapshot: 'GN-MASS-5KG', priceSnapshot: 389900, qty: 1 }],
  },
  {
    id: 'ord_4',
    orderNumber: 'GN-2026-001088',
    createdAt: new Date(Date.now() - 9 * 3600 * 1000).toISOString(),
    status: 'PROCESSING',
    paymentStatus: 'PAID',
    paymentMethod: 'ONLINE',
    subtotal: 219800,
    discount: 0,
    shippingFee: 0,
    total: 219800,
    customer: { name: 'Ananya Desai', email: 'ananya.desai@gmail.com', phone: '+91 98240 66778' },
    shippingAddress: { name: 'Ananya Desai', line1: 'Flat 501, City Light Main Road', city: 'Surat', state: 'Gujarat', pincode: '395007', phone: '+91 98240 66778' },
    items: [
      { id: 'item_4a', nameSnapshot: 'Pre-Workout Explosive Nitro 300g (Watermelon Blast)', skuSnapshot: 'GN-PRE-NITRO-300G', priceSnapshot: 159900, qty: 1 },
      { id: 'item_4b', nameSnapshot: 'GymNation Heavy-Duty Stainless Steel Shaker Bottle 750ml', skuSnapshot: 'GN-SHAKER-STEEL', priceSnapshot: 59900, qty: 1 },
    ],
    payments: [{ provider: 'RAZORPAY', status: 'CAPTURED', amount: 219800, razorpayPaymentId: 'pay_OMs8881210' }],
  },
  {
    id: 'ord_5',
    orderNumber: 'GN-2026-001087',
    createdAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    status: 'SHIPPED',
    paymentStatus: 'PAID',
    paymentMethod: 'ONLINE',
    subtotal: 349900,
    discount: 0,
    shippingFee: 0,
    total: 349900,
    customer: { name: 'Rajesh Solanki', email: 'rajesh.solanki@gmail.com', phone: '+91 97120 88990' },
    shippingAddress: { name: 'Rajesh Solanki', line1: 'B-22, Green Park Avenue, Adajan', city: 'Surat', state: 'Gujarat', pincode: '395009', phone: '+91 97120 88990' },
    items: [{ id: 'item_5', nameSnapshot: 'GymNation 100% Whey Isolate 1 KG (Double Rich Chocolate)', skuSnapshot: 'GN-WHEY-ISO-1KG', priceSnapshot: 349900, qty: 1 }],
    shipment: { id: 'ship_1', courierName: 'BlueDart Surat Express', awb: 'BD7748920194', status: 'IN_TRANSIT', trackingUrl: 'https://bluedart.com/track', labelUrl: '#' },
    payments: [{ provider: 'RAZORPAY', status: 'CAPTURED', amount: 349900, razorpayPaymentId: 'pay_OMs8872391' }],
  },
  {
    id: 'ord_6',
    orderNumber: 'GN-2026-001086',
    createdAt: new Date(Date.now() - 28 * 3600 * 1000).toISOString(),
    status: 'SHIPPED',
    paymentStatus: 'PENDING',
    paymentMethod: 'COD',
    subtotal: 159800,
    discount: 0,
    shippingFee: 5000,
    total: 164800,
    customer: { name: 'Chirag Vashi', email: 'chirag.vashi@gmail.com', phone: '+91 98790 44332' },
    shippingAddress: { name: 'Chirag Vashi', line1: 'Plot 108, Pal Gam Road, Adajan', city: 'Surat', state: 'Gujarat', pincode: '395009', phone: '+91 98790 44332' },
    items: [{ id: 'item_6', nameSnapshot: 'GymNation Micronized Creatine 250g (Compact Tub)', skuSnapshot: 'GN-CREATINE-250G', priceSnapshot: 79900, qty: 2 }],
    shipment: { id: 'ship_2', courierName: 'Delhivery Surat Logistics', awb: 'DEL992817345', status: 'OUT_FOR_DELIVERY', trackingUrl: 'https://delhivery.com/track', labelUrl: '#' },
  },
  {
    id: 'ord_7',
    orderNumber: 'GN-2026-001085',
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    status: 'DELIVERED',
    paymentStatus: 'PAID',
    paymentMethod: 'ONLINE',
    subtotal: 749900,
    discount: 50000,
    shippingFee: 0,
    total: 699900,
    customer: { name: 'Amit Deshmukh', email: 'amit.deshmukh@gmail.com', phone: '+91 99740 12890' },
    shippingAddress: { name: 'Amit Deshmukh', line1: '14, Royal Palm, Dumas Road, Piplod', city: 'Surat', state: 'Gujarat', pincode: '395007', phone: '+91 99740 12890' },
    items: [{ id: 'item_7', nameSnapshot: 'GymNation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)', skuSnapshot: 'GN-WHEY-ISO-10LB', priceSnapshot: 749900, qty: 1 }],
    shipment: { id: 'ship_3', courierName: 'BlueDart Express', awb: 'BD6638102941', status: 'DELIVERED', trackingUrl: '#', labelUrl: '#' },
    payments: [{ provider: 'RAZORPAY', status: 'CAPTURED', amount: 699900, razorpayPaymentId: 'pay_OMs8855420' }],
  },
  {
    id: 'ord_8',
    orderNumber: 'GN-2026-001084',
    createdAt: new Date(Date.now() - 54 * 3600 * 1000).toISOString(),
    status: 'DELIVERED',
    paymentStatus: 'PAID',
    paymentMethod: 'STORE_PICKUP',
    subtotal: 59900,
    discount: 0,
    shippingFee: 0,
    total: 59900,
    customer: { name: 'Jignesh Patel', email: 'jignesh.patel@gmail.com', phone: '+91 98251 77889' },
    shippingAddress: { name: 'Jignesh Patel', line1: 'Front Desk Pickup, GymNation Floor, Bhatar', city: 'Surat', state: 'Gujarat', pincode: '395017', phone: '+91 98251 77889' },
    items: [{ id: 'item_8', nameSnapshot: 'GymNation Heavy-Duty Stainless Steel Shaker Bottle 750ml', skuSnapshot: 'GN-SHAKER-STEEL', priceSnapshot: 59900, qty: 1 }],
    payments: [{ provider: 'RECEPTION_COUNTER', status: 'PAID', amount: 59900 }],
  },
  {
    id: 'ord_9',
    orderNumber: 'GN-2026-001083',
    createdAt: new Date(Date.now() - 60 * 3600 * 1000).toISOString(),
    status: 'PENDING_PAYMENT',
    paymentStatus: 'PENDING',
    paymentMethod: 'ONLINE',
    subtotal: 169900,
    discount: 0,
    shippingFee: 0,
    total: 169900,
    customer: { name: 'Sneha Parikh', email: 'sneha.parikh@gmail.com', phone: '+91 98255 33441' },
    shippingAddress: { name: 'Sneha Parikh', line1: '301, Silver Point, Athwa Lines', city: 'Surat', state: 'Gujarat', pincode: '395001', phone: '+91 98255 33441' },
    items: [{ id: 'item_9', nameSnapshot: 'GymNation BCAA 2:1:1 Intra-Workout 400g (Green Apple)', skuSnapshot: 'GN-BCAA-400G', priceSnapshot: 169900, qty: 1 }],
  },
  {
    id: 'ord_10',
    orderNumber: 'GN-2026-001082',
    createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    status: 'CANCELLED',
    paymentStatus: 'REFUNDED',
    paymentMethod: 'COD',
    subtotal: 159900,
    discount: 0,
    shippingFee: 0,
    total: 159900,
    customer: { name: 'Dhaval Shah', email: 'dhaval.shah@gmail.com', phone: '+91 99240 88771' },
    shippingAddress: { name: 'Dhaval Shah', line1: '78, Madhav Complex, Katargam', city: 'Surat', state: 'Gujarat', pincode: '395004', phone: '+91 99240 88771' },
    items: [{ id: 'item_10', nameSnapshot: 'Pre-Workout Explosive Nitro 300g (Watermelon Blast)', skuSnapshot: 'GN-PRE-NITRO-300G', priceSnapshot: 159900, qty: 1 }],
  },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [shipModalTarget, setShipModalTarget] = useState<{ id: string; orderNumber: string } | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 15 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      if (paymentMethodFilter) params.paymentMethod = paymentMethodFilter;

      const res = await apiClient.get('/admin/orders', { params });
      if (res.data?.success && res.data.data) {
        setOrders(res.data.data.orders || []);
        setStatusCounts(res.data.data.statusCounts || {});
        setTotalPages(res.data.data.totalPages || 1);
        setTotalCount(res.data.data.total || 0);
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load orders from database',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, paymentMethodFilter, page, useLiveSyncTick()]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchOrders();
  };

  const handleQuickDispatch = async (orderId: string, orderNumber: string) => {
    try {
      setDispatchingId(orderId);
      setFeedback(null);
      const res = await apiClient.post(`/admin/orders/${orderId}/shiprocket`, { weightKg: 1.0 });
      if (res.data?.success) {
        const awb = res.data.data?.shipment?.awb || '';
        setFeedback({
          type: 'success',
          message: `${orderNumber} dispatched to Shiprocket!${awb ? ` AWB: ${awb}` : ''}`,
        });
        await fetchOrders();
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Failed to dispatch via Shiprocket',
      });
    } finally {
      setDispatchingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-green-950/60 text-green-400 border-green-800';
      case 'SHIPPED':
      case 'OUT_FOR_DELIVERY':
        return 'bg-blue-950/60 text-blue-400 border-blue-800';
      case 'PROCESSING':
        return 'bg-gn-maroon/20 text-gn-ivory border-gn-maroon';
      case 'PAID':
        return 'bg-gn-gold/20 text-gn-gold border-gn-gold/40';
      case 'CANCELLED':
      case 'RETURNED':
        return 'bg-red-950/60 text-red-400 border-red-800';
      default:
        return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'text-green-400 border-green-800/60 bg-green-950/30';
      case 'PENDING':
        return 'text-yellow-400 border-yellow-800/60 bg-yellow-950/30';
      case 'REFUNDED':
        return 'text-purple-400 border-purple-800/60 bg-purple-950/30';
      default:
        return 'text-red-400 border-red-800/60 bg-red-950/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gn-border pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-heading text-3xl font-extrabold tracking-wider uppercase text-gn-ivory">
              ORDERS & FULFILLMENT
            </h1>
            <span className="text-xs font-mono uppercase bg-gn-maroon/30 text-gn-ivory px-2.5 py-1 border border-gn-maroon/60">
              {totalCount} ORDERS
            </span>
          </div>
          <p className="text-xs text-gn-muted font-mono uppercase tracking-widest mt-1">
            MANAGE CUSTOMER PURCHASES, SHIPROCKET DISPATCH, & INVOICES
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchOrders()}
            className="px-4 py-2 border border-gn-border text-xs uppercase font-mono tracking-wider text-gn-ivory hover:border-gn-gold transition-colors"
          >
            REFRESH
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 border text-xs font-mono uppercase tracking-wider flex justify-between items-center ${
            feedback.type === 'success'
              ? 'bg-green-950/40 border-green-800 text-green-300'
              : 'bg-red-950/40 border-red-800 text-red-300'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="underline hover:text-white">
            DISMISS
          </button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-gn-border overflow-x-auto pb-px">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          const count = tab.value === 'ALL' ? statusCounts.ALL || 0 : statusCounts[tab.value] || 0;
          return (
            <button
              key={tab.value}
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`px-4 py-2.5 text-xs uppercase font-mono tracking-wider transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                isActive
                  ? 'border-gn-gold text-gn-gold font-bold bg-gn-surface/50'
                  : 'border-transparent text-gn-muted hover:text-gn-ivory hover:border-gn-border'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 border ${
                isActive ? 'border-gn-gold/60 text-gn-gold' : 'border-gn-border text-gn-muted'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-gn-surface p-3.5 border border-gn-border">
        <form onSubmit={handleSearchSubmit} className="md:col-span-8 flex gap-2">
          <input
            type="text"
            placeholder="SEARCH BY ORDER #, CUSTOMER NAME, EMAIL, PHONE..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-0 bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono uppercase text-gn-ivory placeholder-zinc-600 focus:outline-none focus:border-gn-gold"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-gn-maroon hover:bg-gn-maroon/80 text-gn-ivory font-heading font-bold text-xs tracking-wider uppercase transition-colors shrink-0"
          >
            SEARCH
          </button>
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
                fetchOrders();
              }}
              className="px-3 py-2 border border-gn-border text-xs font-mono uppercase text-gn-muted hover:text-white shrink-0"
            >
              CLEAR
            </button>
          )}
        </form>

        <div className="md:col-span-4">
          <select
            value={paymentMethodFilter}
            onChange={(e) => {
              setPaymentMethodFilter(e.target.value);
              setPage(1);
            }}
            className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono uppercase text-gn-ivory focus:outline-none focus:border-gn-gold"
          >
            <option value="">ALL PAYMENT METHODS</option>
            <option value="ONLINE">ONLINE (RAZORPAY)</option>
            <option value="COD">CASH ON DELIVERY (COD)</option>
            <option value="STORE_PICKUP">STORE PICKUP (SURAT)</option>
          </select>
        </div>
      </div>

      {/* Orders Container (Mobile Cards + Clean Fit-to-Page Desktop Table) */}
      <div className="border border-gn-border bg-gn-surface">
        {/* Mobile / Tablet Card View */}
        <div className="lg:hidden divide-y divide-gn-border">
          {loading ? (
            <div className="p-8 text-center text-gn-muted font-mono uppercase text-xs tracking-widest">
              FETCHING ORDERS FROM DATABASE...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-gn-muted font-mono uppercase text-xs tracking-widest">
              NO ORDERS MATCHING THE CURRENT FILTERS.
            </div>
          ) : (
            orders.map((o) => {
              const customerName = o.shippingAddress?.name || o.customer?.name || 'Guest Customer';
              const customerContact = o.shippingAddress?.phone || o.customer?.phone || o.guestPhone || o.guestEmail || '-';
              const d = new Date(o.createdAt);
              const datePart = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
              const firstItem = o.items[0]?.nameSnapshot || 'Item';
              const moreCount = o.items.length - 1;
              return (
                <div key={o.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/orders/${o.id}`} className="font-mono font-bold text-xs text-gn-ivory hover:text-gn-gold">
                        {o.orderNumber}
                      </Link>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">{datePart}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-heading font-extrabold text-sm text-gn-gold">
                        ₹{(o.total / 100).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 uppercase">{o.paymentMethod}</div>
                    </div>
                  </div>
                  <div className="text-xs text-gn-ivory font-semibold uppercase truncate">
                    {customerName} <span className="text-zinc-400 font-mono font-normal">({customerContact})</span>
                  </div>
                  <div className="text-xs text-zinc-300 truncate">
                    {firstItem} {moreCount > 0 && <span className="text-gn-gold">+{moreCount} more</span>}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 text-[9px] font-mono uppercase border ${getStatusBadge(o.status)}`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                      <span className={`px-2 py-0.5 text-[9px] font-mono uppercase border ${getPaymentStatusBadge(o.paymentStatus)}`}>
                        PAY: {o.paymentStatus}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!o.shipment?.awb && o.status !== 'CANCELLED' && o.paymentMethod !== 'STORE_PICKUP' && (
                        <button
                          type="button"
                          disabled={dispatchingId === o.id}
                          onClick={() => setShipModalTarget({ id: o.id, orderNumber: o.orderNumber })}
                          className="px-2.5 py-1 bg-gn-gold text-gn-black text-[10px] font-mono uppercase font-bold"
                        >
                          {dispatchingId === o.id ? '...' : 'SHIP'}
                        </button>
                      )}
                      <Link
                        href={`/orders/${o.id}`}
                        className="px-2.5 py-1 bg-gn-black border border-gn-border text-[10px] font-mono uppercase text-gn-ivory font-bold"
                      >
                        VIEW
                      </Link>
                      <a
                        href={`${API_BASE_URL}/admin/orders/${o.id}/invoice`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 bg-gn-black border border-gn-border text-[10px] font-mono uppercase text-zinc-300 font-bold"
                      >
                        BILL
                      </a>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Fit-to-Page 6-Column Table (Zero Horizontal Overflow or Overlap) */}
        <div className="hidden lg:block w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gn-border bg-gn-black/80 text-[10px] font-mono uppercase tracking-wider text-gn-muted">
                <th className="px-3 py-3 whitespace-nowrap">ORDER &amp; DATE</th>
                <th className="px-3 py-3">CUSTOMER</th>
                <th className="px-3 py-3">ITEMS</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">TOTAL</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">STATUS</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gn-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-gn-muted font-mono uppercase tracking-widest">
                    FETCHING ORDERS FROM DATABASE...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-gn-muted font-mono uppercase tracking-widest">
                    NO ORDERS MATCHING THE CURRENT FILTERS.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const customerName = o.shippingAddress?.name || o.customer?.name || 'Guest Customer';
                  const customerContact = o.shippingAddress?.phone || o.customer?.phone || o.guestPhone || o.guestEmail || '-';
                  const d = new Date(o.createdAt);
                  const datePart = d.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  const timePart = d.toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  });
                  const firstItem = o.items[0]?.nameSnapshot || 'Item';
                  const moreCount = o.items.length - 1;

                  return (
                    <tr key={o.id} className="hover:bg-gn-black/40 transition-colors align-middle">
                      {/* Order Number, Date & AWB */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Link
                          href={`/orders/${o.id}`}
                          className="font-mono font-bold text-xs text-gn-ivory hover:text-gn-gold transition-colors tracking-wide block"
                        >
                          {o.orderNumber}
                        </Link>
                        <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                          {datePart} &bull; {timePart}
                        </div>
                        {o.shipment?.awb && (
                          <div className="text-[10px] font-mono text-gn-gold mt-0.5">
                            AWB: {o.shipment.awb}
                          </div>
                        )}
                      </td>

                      {/* Customer */}
                      <td className="px-3 py-3 max-w-[170px]">
                        <div className="font-bold text-gn-ivory uppercase truncate text-xs" title={customerName}>
                          {customerName}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5" title={customerContact}>
                          {customerContact}
                        </div>
                        {o.shippingAddress?.city && (
                          <div className="text-[10px] font-mono text-zinc-500 uppercase truncate mt-0.5">
                            {o.shippingAddress.city}, {o.shippingAddress.state}
                          </div>
                        )}
                      </td>

                      {/* Items */}
                      <td className="px-3 py-3 max-w-[200px]">
                        <div className="text-gn-ivory truncate font-medium text-xs" title={firstItem}>
                          {firstItem}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                          Qty: {o.items[0]?.qty || 1}
                          {moreCount > 0 && <span className="text-gn-gold ml-1">+{moreCount} more</span>}
                        </div>
                      </td>

                      {/* Total */}
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="font-heading font-extrabold text-sm text-gn-gold tracking-wider">
                          ₹{(o.total / 100).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 uppercase mt-0.5">
                          {o.paymentMethod}
                        </div>
                      </td>

                      {/* Combined Fulfillment & Payment Status */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`inline-block px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider border ${getStatusBadge(o.status)}`}>
                            {o.status.replace(/_/g, ' ')}
                          </span>
                          <span className={`inline-block px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider border ${getPaymentStatusBadge(o.paymentStatus)}`}>
                            PAY: {o.paymentStatus}
                          </span>
                        </div>
                      </td>

                      {/* Main Actions (SHIP / VIEW / BILL) */}
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!o.shipment?.awb && o.status !== 'CANCELLED' && o.paymentMethod !== 'STORE_PICKUP' && (
                            <button
                              type="button"
                              disabled={dispatchingId === o.id}
                              onClick={() => setShipModalTarget({ id: o.id, orderNumber: o.orderNumber })}
                              className="px-2.5 py-1 bg-gn-gold text-gn-black text-[10px] font-mono uppercase tracking-wider hover:bg-gn-ivory transition-colors font-bold disabled:opacity-50"
                              title="Select Courier & Dispatch via Shiprocket"
                            >
                              {dispatchingId === o.id ? '...' : 'SHIP'}
                            </button>
                          )}
                          <Link
                            href={`/orders/${o.id}`}
                            className="px-2.5 py-1 bg-gn-black border border-gn-border text-[10px] font-mono uppercase tracking-wider text-gn-ivory hover:border-gn-gold hover:text-gn-gold transition-colors font-bold inline-block"
                          >
                            VIEW
                          </Link>
                          <a
                            href={`${API_BASE_URL}/admin/orders/${o.id}/invoice`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-gn-black border border-gn-border text-[10px] font-mono uppercase tracking-wider text-zinc-300 hover:text-white hover:border-gn-gold transition-colors inline-flex items-center font-bold"
                            title="View / Print Tax Invoice Bill"
                          >
                            BILL
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-gn-border flex items-center justify-between bg-gn-black/40">
            <span className="text-xs font-mono uppercase text-gn-muted">
              PAGE {page} OF {totalPages} ({totalCount} ORDERS TOTAL)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 bg-gn-surface border border-gn-border text-xs font-mono uppercase text-gn-ivory disabled:opacity-30 disabled:cursor-not-allowed hover:border-gn-gold"
              >
                PREVIOUS
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 bg-gn-surface border border-gn-border text-xs font-mono uppercase text-gn-ivory disabled:opacity-30 disabled:cursor-not-allowed hover:border-gn-gold"
              >
                NEXT
              </button>
            </div>
          </div>
        )}
      </div>

      {shipModalTarget && (
        <ShipCourierModal
          orderId={shipModalTarget.id}
          orderNumber={shipModalTarget.orderNumber}
          onClose={() => setShipModalTarget(null)}
          onSuccess={async ({ awb, courierName }) => {
            const num = shipModalTarget.orderNumber;
            setShipModalTarget(null);
            setFeedback({
              type: 'success',
              message: `${num} dispatched via ${courierName || 'Shiprocket'}!${awb ? ` AWB: ${awb}` : ''}`,
            });
            await fetchOrders();
          }}
        />
      )}
    </div>
  );
}
