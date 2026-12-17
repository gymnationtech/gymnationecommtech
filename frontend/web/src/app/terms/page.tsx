import React from 'react';
import Link from 'next/link';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';

export const metadata = {
  title: 'Terms & Conditions | GymNation – The Fitness Hub',
  description:
    'Terms and Conditions governing supplement purchases, memberships, pricing, and usage of the GymNation website.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-800">
      <PageHeaderBanner
        title="TERMS &"
        accentWord="Conditions"
        eyebrow="USER AGREEMENT"
        subtitle="Please read these terms carefully before placing a supplement order or registering for a membership at GymNation."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Terms & Conditions"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 shadow-sm space-y-8 text-sm leading-relaxed">
          <div className="text-xs text-zinc-500 border-b border-zinc-200 pb-4 flex flex-wrap justify-between gap-2">
            <span>Last Updated: December 2026</span>
            <span>Jurisdiction: Surat, Gujarat, India</span>
          </div>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              1. Acceptance of Terms
            </h2>
            <p className="text-zinc-600">
              By accessing or using the GymNation website, purchasing supplements, or enrolling in gym memberships or Personal Training programs, you agree to be bound by these Terms &amp; Conditions and our related store policies.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              2. Product Authenticity &amp; Health Advisory
            </h2>
            <p className="text-zinc-600">
              All nutritional supplements sold through GymNation are 100% genuine, sealed products sourced from authorized distributors and brand partners. Nutritional supplements are intended for healthy adults (18+) as part of a balanced diet and exercise regimen and are not intended to diagnose, treat, cure, or prevent any medical condition. Consult a certified physician or nutritionist before starting any supplement if you have pre-existing medical conditions, allergies, or are pregnant/nursing.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              3. Pricing, Orders &amp; Payments
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li>All prices are listed in Indian Rupees (INR) and are inclusive of applicable GST unless stated otherwise.</li>
              <li>We offer Online Payments (UPI, Cards, Netbanking via Razorpay) and Cash on Delivery (COD) subject to PIN code serviceability and order limits.</li>
              <li>GymNation reserves the right to cancel or refuse an order in case of pricing errors, suspected fraud, or stock unavailability; any prepaid amount for a cancelled order is refunded in full.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              4. Gym Memberships &amp; Personal Training
            </h2>
            <p className="text-zinc-600">
              Gym memberships and Personal Training packages are valid strictly for the registered member, are non-transferable, and are subject to gym floor rules, attire/hygiene standards, and operating hours at our Bhatar, Surat facility.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              5. Governing Law &amp; Support
            </h2>
            <p className="text-zinc-600">
              These terms are governed by the laws of India, with exclusive jurisdiction vested in the courts of Surat, Gujarat. For queries, email <a href="mailto:gymnationsurat09@gmail.com" className="text-[#841716] font-semibold hover:underline">gymnationsurat09@gmail.com</a> or call +91 85110 31349.
            </p>
          </section>

          <div className="pt-4 border-t border-zinc-200 flex flex-wrap gap-4 text-xs font-semibold">
            <Link href="/privacy-policy" className="text-[#841716] hover:underline">Privacy Policy &rarr;</Link>
            <Link href="/refund-policy" className="text-[#841716] hover:underline">Refund &amp; Cancellation Policy &rarr;</Link>
            <Link href="/shipping-policy" className="text-[#841716] hover:underline">Shipping Policy &rarr;</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
