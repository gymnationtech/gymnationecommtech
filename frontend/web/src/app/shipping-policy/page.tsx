import React from 'react';
import Link from 'next/link';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';

export const metadata = {
  title: 'Shipping & Delivery Policy | Gymnation – The Fitness Hub',
  description:
    'Free Pan-India Delivery on every order from Gymnation Surat. View dispatch timelines, COD availability, and tracking instructions.',
};

export default function ShippingPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-800">
      <PageHeaderBanner
        title="SHIPPING &"
        accentWord="Delivery"
        eyebrow="FREE PAN-INDIA DISPATCH"
        subtitle="Fast, insured Pan-India supplement delivery with ₹0 shipping fees on all orders."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Shipping Policy"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 shadow-sm space-y-8 text-sm leading-relaxed">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="font-heading font-bold text-sm uppercase text-emerald-800">
                Free Delivery Pan-India
              </div>
              <p className="text-xs text-emerald-700">
                Every supplement order placed on Gymnation qualifies for FREE standard shipping across India — no minimum cart value required.
              </p>
            </div>
            <Link
              href="/track-order"
              className="px-4 py-2 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white text-xs font-bold uppercase tracking-wider shrink-0"
            >
              Track Order &rarr;
            </Link>
          </div>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              1. Order Processing &amp; Dispatch Time
            </h2>
            <p className="text-zinc-600">
              All orders verified before 3:00 PM IST (Monday to Saturday) are packed and dispatched from our Bhatar, Surat fulfillment hub within <strong>24&ndash;48 business hours</strong>. Orders placed on Sundays or public holidays are dispatched on the next business day.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              2. Estimated Delivery Timelines
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li><strong>Surat City (395xxx):</strong> 1&ndash;2 business days (or Direct Reception Pickup available).</li>
              <li><strong>Gujarat State:</strong> 2&ndash;4 business days.</li>
              <li><strong>Metro Cities &amp; Rest of India:</strong> 3&ndash;6 business days depending on courier PIN code connectivity.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              3. Courier Partners &amp; Order Tracking
            </h2>
            <p className="text-zinc-600">
              We ship via trusted national surface and express courier partners (including Delhivery, Xpressbees, Blue Dart, and Shadowfax). Once shipped, your Air Waybill (AWB) tracking number is updated on your <Link href="/profile" className="text-[#841716] font-semibold hover:underline">Customer Profile</Link> and accessible anytime on our <Link href="/track-order" className="text-[#841716] font-semibold hover:underline">Track Order</Link> page.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              4. Cash on Delivery (COD) &amp; Undelivered Parcels
            </h2>
            <p className="text-zinc-600">
              Cash on Delivery is available across serviceable Indian PIN codes. Please keep your phone reachable when our delivery executive attempts delivery (couriers typically make up to 3 attempts). If a package returns due to an incorrect address or repeated non-response, our team will reach out to reschedule dispatch.
            </p>
          </section>

          <div className="pt-4 border-t border-zinc-200 flex flex-wrap gap-4 text-xs font-semibold">
            <Link href="/refund-policy" className="text-[#841716] hover:underline">Refund &amp; Cancellation Policy &rarr;</Link>
            <Link href="/privacy-policy" className="text-[#841716] hover:underline">Privacy Policy &rarr;</Link>
            <Link href="/terms" className="text-[#841716] hover:underline">Terms &amp; Conditions &rarr;</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
