import React from 'react';
import Link from 'next/link';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';

export const metadata = {
  title: 'Privacy Policy | Gymnation – The Fitness Hub',
  description:
    'Read how Gymnation collects, stores, and protects your personal information for supplement orders, memberships, and account services.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-800">
      <PageHeaderBanner
        title="PRIVACY"
        accentWord="Policy"
        eyebrow="LEGAL & DATA PROTECTION"
        subtitle="How Gymnation – The Fitness Hub collects, uses, and safeguards your personal and payment information."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Privacy Policy"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 shadow-sm space-y-8 text-sm leading-relaxed">
          <div className="text-xs text-zinc-500 border-b border-zinc-200 pb-4 flex flex-wrap justify-between gap-2">
            <span>Effective Date: December 2026</span>
            <span>Gymnation &ndash; The Fitness Hub, Bhatar, Surat</span>
          </div>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              1. Information We Collect
            </h2>
            <p className="text-zinc-600">
              When you browse our store, register an account, purchase nutritional supplements, or sign up for a gym membership or Personal Training enquiry at Gymnation, we may collect:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li>Contact details such as your full name, email address, and mobile number.</li>
              <li>Shipping and billing addresses including city, state, and 6-digit PIN code.</li>
              <li>Order history, cart preferences, wishlist items, and membership/enquiries submitted on our website.</li>
              <li>Technical details such as device browser type and session tokens necessary to keep your cart and login secure.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              2. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-600">
              <li>To process supplement orders, verify payments, generate invoices, and dispatch shipments Pan-India.</li>
              <li>To coordinate gym memberships, personal trainer callbacks, and store pickup verification at our Surat hub.</li>
              <li>To send order confirmation updates, tracking details, and customer support responses.</li>
              <li>To prevent unauthorized transactions, fraud, and misuse of promo codes.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              3. Payment &amp; Third-Party Services
            </h2>
            <p className="text-zinc-600">
              Online payments are securely processed via <strong>Razorpay</strong> using encrypted HTTPS connections. Gymnation does not store your full debit/credit card numbers, CVV, or UPI PINs on our servers. Delivery addresses and contact numbers are shared with authorized logistics partners (such as Shiprocket &amp; partner couriers) solely to fulfill your shipment.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              4. Cookies &amp; Local Storage
            </h2>
            <p className="text-zinc-600">
              We use browser local storage and essential session tokens to remember items in your shopping cart, wishlist, and signed-in customer profile so your experience remains seamless across visits.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-heading text-lg font-bold text-[#841716] uppercase tracking-wide">
              5. Your Rights &amp; Contact
            </h2>
            <p className="text-zinc-600">
              You may request updates or deletion of your account information at any time by contacting our Surat reception desk:
            </p>
            <div className="p-4 bg-[#F8FAFC] border border-zinc-200 rounded-md text-xs space-y-1 text-zinc-700">
              <p><strong>Entity:</strong> Gymnation &ndash; The Fitness Hub</p>
              <p><strong>Address:</strong> 2nd floor, Sheetal Shopping Centre, Shop No. 1 to 7, Bhatar Rd, beside Turning Point Complex, IOC Colony, Subhash Nagar, Athwa, Surat, Gujarat 395001</p>
              <p><strong>Phone:</strong> +91 85110 31349 / +91 99049 99037 / +91 99049 99091</p>
              <p><strong>Email:</strong> gymnationsurat09@gmail.com</p>
            </div>
          </section>

          <div className="pt-4 border-t border-zinc-200 flex flex-wrap gap-4 text-xs font-semibold">
            <Link href="/terms" className="text-[#841716] hover:underline">Terms &amp; Conditions &rarr;</Link>
            <Link href="/refund-policy" className="text-[#841716] hover:underline">Refund &amp; Cancellation Policy &rarr;</Link>
            <Link href="/shipping-policy" className="text-[#841716] hover:underline">Shipping Policy &rarr;</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
