import React from 'react';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { ContactSection } from '../../components/home/ContactSection';

export const metadata = {
  title: 'Contact Us & Free Trial Pass | GymNation Bhatar, Surat',
  description:
    'Visit GymNation at 2nd floor, Sheetal Shopping Centre, Shop No. 1 to 7, Bhatar Rd, Athwa, Surat 395001. Call +91 85110 31349, +91 99049 99037, or +91 99049 99091.',
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gn-black text-gn-ivory">
      {/* Cinematic Page Header Banner with Low-Opacity Overlay */}
      <PageHeaderBanner
        title="GET IN"
        accentWord="Touch"
        subtitle="Connect with our reception desk, schedule your free 1-day pass, or visit our facility located at Bhatar, Surat."
        bgImage="/contact_header.jpg"
        breadcrumbLabel="Contact Desk"
      />

      <div className="pb-8 pt-2">
        <ContactSection showHeader={false} />
      </div>
    </div>
  );
}
