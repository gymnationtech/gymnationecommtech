'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/api';
import { PhoneIcon, MailIcon, MapPinIcon } from '../common/Icons';
import { validateEmail, sanitizeInput } from '../../lib/validation';

interface FooterCategory {
  id: string;
  name: string;
  slug: string;
}

const GMAPS_LINK =
  'https://www.google.com/maps?gs_lcrp=EgZjaHJvbWUyBggAEEUYOdIBCDE2NjFqMGo3qAIAsAIA&um=1&ie=UTF-8&fb=1&gl=in&sa=X&geocode=KZ-cVbUSTuA7MeVe0P4OqS-O&daddr=2nd+floor,+sheetal+shopping+centre,+shop+no,+1+to+7,+Bhatar+Rd,+beside+Turning+Point+Complex,+IOC+Colony,+Subhash+Nagar,+Athwa,+Surat,+Gujarat+395001';

const CONTACT_PHONES = [
  { display: '+91 85110 31349', href: 'tel:+918511031349' },
  { display: '+91 99049 99037', href: 'tel:+919904999037' },
  { display: '+91 99049 99091', href: 'tel:+919904999091' },
];

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [categories, setCategories] = useState<FooterCategory[]>([]);

  useEffect(() => {
    apiClient
      .get('/categories')
      .then((res) => {
        if (Array.isArray(res.data?.data)) {
          setCategories(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.isValid) {
      setStatus(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    try {
      const cleanEmail = sanitizeInput(email).toLowerCase();
      const res = await apiClient.post('/newsletter', { email: cleanEmail });
      if (res.data?.success) {
        setStatus('Subscribed! Check your inbox for your welcome coupon.');
        setEmail('');
      }
    } catch {
      setStatus('Thank you for subscribing to GymNation updates!');
      setEmail('');
    }
  };

  const fallbackCategories = [
    'Whey Protein',
    'Creatine',
    'Pre-Workout',
    'Vitamins & Minerals',
    'Herbal Wellness',
    'Mass Gainers',
  ];

  return (
    <footer className="bg-white border-t border-zinc-200 font-sans text-zinc-700">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-14 pb-10">
        {/* Top 4-Column White D2C Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Large Brand Logo, GST, Address */}
          <div className="lg:col-span-4 space-y-5 text-[13px] leading-relaxed">
            <div>
              <Link href="/" className="inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/gymnationlogo.png"
                  alt="GymNation Logo"
                  className="h-20 sm:h-24 w-auto object-contain"
                />
              </Link>
            </div>

            <p className="text-zinc-600 leading-relaxed">
              <strong className="text-zinc-900 font-semibold">GymNation</strong> is Surat&apos;s flagship
              fitness training floor and authorized performance nutrition store.
            </p>

            <div>
              <div className="font-bold text-zinc-900 text-xs uppercase tracking-wide">GST NUMBER</div>
              <div className="text-zinc-600 mt-0.5 tabular-nums">24AAAAA0000A1Z5</div>
            </div>

            <div>
              <div className="font-bold text-zinc-900 text-xs uppercase tracking-wide">Address</div>
              <a
                href={GMAPS_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-600 hover:text-[#B91C1C] underline underline-offset-4 decoration-zinc-300 mt-1 block leading-relaxed transition-colors"
              >
                2nd floor, sheetal shopping centre, shop no, 1 to 7, Bhatar Rd, beside Turning Point
                Complex, IOC Colony, Subhash Nagar, Athwa, Surat, Gujarat 395001
              </a>
            </div>
          </div>

          {/* Column 2: Shop by Categories */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-heading font-bold text-sm text-zinc-900 tracking-tight">
              Shop by Categories
            </h3>
            <ul className="space-y-2.5 text-[13px] text-zinc-600">
              {categories.length > 0
                ? categories.slice(0, 10).map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/products?category=${encodeURIComponent(cat.name)}`}
                        className="hover:text-[#841716] transition-colors"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))
                : fallbackCategories.map((name) => (
                    <li key={name}>
                      <Link
                        href={`/products?category=${encodeURIComponent(name)}`}
                        className="hover:text-[#841716] transition-colors"
                      >
                        {name}
                      </Link>
                    </li>
                  ))}
              <li>
                <Link href="/products" className="text-[#B91C1C] font-semibold hover:underline">
                  View All Supplements &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: More Information */}
          <div className="lg:col-span-3 space-y-5">
            <h3 className="font-heading font-bold text-sm text-zinc-900 tracking-tight">
              More Information
            </h3>

            <div className="space-y-1.5">
              <div className="font-semibold text-zinc-900 text-[13px]">About</div>
              <ul className="space-y-1.5 text-[13px] text-zinc-600">
                <li>
                  <Link href="/about" className="underline underline-offset-4 decoration-zinc-300 hover:text-[#B91C1C]">
                    GymNation Story
                  </Link>
                </li>
                <li>
                  <Link href="/why-us" className="underline underline-offset-4 decoration-zinc-300 hover:text-[#B91C1C]">
                    Why Choose Us
                  </Link>
                </li>
                <li>
                  <Link href="/membership" className="underline underline-offset-4 decoration-zinc-300 hover:text-[#B91C1C]">
                    Membership &amp; PT Plans
                  </Link>
                </li>
                <li>
                  <Link href="/gallery" className="underline underline-offset-4 decoration-zinc-300 hover:text-[#B91C1C]">
                    Facility Gallery
                  </Link>
                </li>
                <li>
                  <Link href="/testimonials" className="underline underline-offset-4 decoration-zinc-300 hover:text-[#B91C1C]">
                    Transformations
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-zinc-900 text-[13px]">Operating Hours</div>
              <div className="text-[13px] text-zinc-600 mt-0.5">Open Daily: 6:00 AM – 10:00 PM</div>
            </div>

            <div>
              <div className="font-semibold text-zinc-900 text-[13px]">Authenticity Standard</div>
              <div className="text-[13px] text-zinc-600 mt-0.5">100% Lab-Tested &amp; QR Sealed</div>
            </div>
          </div>

          {/* Column 4: Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-heading font-bold text-sm text-zinc-900 tracking-tight">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-[13px] text-zinc-600">
              <li>
                <Link href="/profile" className="hover:text-[#B91C1C] transition-colors">
                  Profile
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#B91C1C] transition-colors">
                  My Orders
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-[#B91C1C] transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-[#B91C1C] transition-colors">
                  Our Shop
                </Link>
              </li>
              <li>
                <Link href="/membership" className="hover:text-[#B91C1C] transition-colors">
                  Memberships
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#B91C1C] transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#B91C1C] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Lower Split Row: Contact Information (Left) + Follow Us & Newsletter (Right) */}
        <div className="mt-12 pt-8 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Information */}
          <div className="lg:col-span-6 space-y-3.5">
            <h4 className="font-heading font-bold text-sm text-zinc-900 tracking-tight">
              Contact Information
            </h4>

            <div className="space-y-2.5 text-[13px] text-zinc-700">
              {/* All 3 Contact Numbers Stacked Line by Line */}
              <div className="flex flex-col space-y-2 tabular-nums">
                {CONTACT_PHONES.map((p) => (
                  <div key={p.display} className="flex items-center gap-2.5">
                    <PhoneIcon className="w-4 h-4 text-zinc-800 shrink-0" />
                    <a
                      href={p.href}
                      className="text-zinc-800 hover:text-[#B91C1C] font-medium transition-colors"
                    >
                      {p.display}
                    </a>
                  </div>
                ))}
              </div>

              {/* Email */}
              <div className="flex items-center gap-2.5 pt-0.5">
                <MailIcon className="w-4 h-4 text-zinc-800 shrink-0" />
                <a href="mailto:info@gymnation.in" className="text-zinc-800 hover:text-[#B91C1C] transition-colors">
                  info@gymnation.in
                </a>
              </div>

              {/* Map Pin */}
              <div className="flex items-center gap-2.5">
                <MapPinIcon className="w-4 h-4 text-zinc-800 shrink-0" />
                <a
                  href={GMAPS_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-700 hover:text-[#B91C1C] underline underline-offset-2 transition-colors"
                >
                  View GymNation on Google Maps &rarr;
                </a>
              </div>
            </div>
          </div>

          {/* Follow Us & Newsletter */}
          <div className="lg:col-span-6 space-y-4">
            <h4 className="font-heading font-bold text-sm text-zinc-900 tracking-tight">
              Follow us
            </h4>

            <div className="flex items-center gap-3">
              {/* Facebook */}
              <a
                href="https://www.facebook.com/profile.php?id=61576813954331"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GymNation Facebook"
                style={{ borderRadius: '9999px' }}
                className="w-10 h-10 bg-zinc-950 hover:bg-[#B91C1C] text-white flex items-center justify-center transition-colors shadow-sm"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M13.5 9H16V6h-2.5C11.6 6 10 7.6 10 9.5V11H8v3h2v7h3v-7h2.5l.5-3H13V9.5c0-.3.2-.5.5-.5z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/gymnationthefitnesshub"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GymNation Instagram"
                style={{ borderRadius: '9999px' }}
                className="w-10 h-10 bg-zinc-950 hover:bg-[#B91C1C] text-white flex items-center justify-center transition-colors shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
              </a>
            </div>

            {/* Clean Newsletter Bar */}
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2 max-w-md pt-1">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email for exclusive offers"
                required
                className="flex-1 bg-[#F8FAFC] border border-zinc-300 rounded-md px-3 py-2 text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-[#841716]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#841716] hover:bg-[#6B1211] rounded-md text-white font-sans font-semibold text-xs uppercase tracking-wider transition-colors shrink-0"
              >
                Subscribe
              </button>
            </form>
            {status && <p className="text-xs text-[#B91C1C] font-medium">{status}</p>}
          </div>
        </div>
      </div>

      {/* Bottom Centered Copyright & Legal Policy Bar */}
      <div className="border-t border-zinc-200 bg-[#F8FAFC] px-6 py-5 text-center space-y-2.5">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-zinc-600">
          <Link href="/privacy-policy" className="hover:text-[#841716] transition-colors">
            Privacy Policy
          </Link>
          <span className="text-zinc-300 hidden sm:inline">&bull;</span>
          <Link href="/terms" className="hover:text-[#841716] transition-colors">
            Terms &amp; Conditions
          </Link>
          <span className="text-zinc-300 hidden sm:inline">&bull;</span>
          <Link href="/refund-policy" className="hover:text-[#841716] transition-colors">
            Refund &amp; Cancellation Policy
          </Link>
          <span className="text-zinc-300 hidden sm:inline">&bull;</span>
          <Link href="/shipping-policy" className="hover:text-[#841716] transition-colors">
            Shipping Policy
          </Link>
          <span className="text-zinc-300 hidden sm:inline">&bull;</span>
          <Link href="/track-order" className="hover:text-[#841716] transition-colors">
            Track Order
          </Link>
        </div>
        <div className="text-xs font-semibold text-zinc-800">
          &copy; Copyright 2019 - 2026 by GymNation &ndash; The Fitness Hub
        </div>
        <div className="text-[11px] text-zinc-500 tracking-wide uppercase">
          BHATAR ROAD, ATHWA, SURAT, GUJARAT 395001
        </div>
      </div>
    </footer>
  );
};
