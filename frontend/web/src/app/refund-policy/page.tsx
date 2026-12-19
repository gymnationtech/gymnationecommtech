import React from 'react';
import Link from 'next/link';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';

export const metadata = {
  title: 'Refund & Cancellation Policy | Gymnation – The Fitness Hub',
  description:
    'Learn about order cancellation, unopened supplement returns, damaged item replacements, and Razorpay refund timelines at Gymnation.',
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-800">
      <PageHeaderBanner
        title="REFUND &"
        accentWord="Cancellation"
        eyebrow="CUSTOMER PROTECTION POLICY"
        subtitle="Transparent guidelines for supplement order cancellations, returns, replacements, and refund timelines."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Refund Policy"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 shadow-sm space-y-8 text-sm leading-relaxed">
          <div className="text-xs text-zinc-500 border-b border-zinc-200 pb-4 flex flex-wrap justify-between gap-2">
            <span>Effective Date: December 2026</span>
            <span>Applies to Supplements &amp; Memberships</span>
          </div>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              1. Order Cancellations
            </h2>
            <p className="text-zinc-600">
              You may request cancellation of a supplement order before it is packed and handed over to our courier partner. To cancel immediately, please call <a href="tel:+918511031349" className="text-[#841716] font-semibold hover:underline">+91 85110 31349</a> or email <a href="mailto:gymnationsurat09@gmail.com" className="text-[#841716] font-semibold hover:underline">gymnationsurat09@gmail.com</a> with your Order Number. Once dispatched, orders cannot be cancelled prior to delivery.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              2. Returns &amp; Replacements (7-Day Window)
            </h2>
            <p className="text-zinc-600">
              Due to hygiene and safety standards for consumable health supplements, products are eligible for return or free replacement within <strong>7 days of delivery</strong> only under the following conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li>You received an incorrect item, flavour, or pack size different from your order.</li>
              <li>The product arrived damaged in transit, leaked, or with a broken outer seal upon delivery.</li>
              <li>The product received is past its expiry date.</li>
            </ul>
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
              <strong>Important:</strong> Please record a continuous <strong>unboxing video</strong> showing the sealed shipping label and product condition when opening your parcel, and share it within 48 hours of delivery for rapid replacement approval.
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              3. Non-Returnable Items
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li>Opened, used, or unsealed supplement tubs, pouches, or bottles (unless verified damaged/defective on unboxing).</li>
              <li>Taste/flavour preference after opening the manufacturer seal.</li>
              <li>Active Gym Memberships and Personal Training packages once activated (eligible for documented medical hold where applicable).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              4. Refund Processing Timeline
            </h2>
            <p className="text-zinc-600">
              Once your cancellation or returned item passes inspection at our Surat hub, approved refunds are initiated within <strong>24&ndash;48 hours</strong> back to your original payment method (UPI, Card, Netbanking via Razorpay) and typically reflect in your bank account within <strong>5&ndash;7 business days</strong>. For COD orders, refunds are settled via UPI or NEFT bank transfer after verification.
            </p>
          </section>

          <div className="pt-4 border-t border-zinc-200 flex flex-wrap gap-4 text-xs font-semibold">
            <Link href="/shipping-policy" className="text-[#841716] hover:underline">Shipping Policy &rarr;</Link>
            <Link href="/track-order" className="text-[#841716] hover:underline">Track Your Order &rarr;</Link>
            <Link href="/contact" className="text-[#841716] hover:underline">Contact Support &rarr;</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
