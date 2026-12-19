import React from 'react';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { MembershipSection } from '../../components/home/MembershipSection';
import { PersonalTrainingSection } from '../../components/membership/PersonalTrainingSection';

export const metadata = {
  title: 'Membership Plans & Passes | Gymnation Bhatar, Surat',
  description: 'Join Gymnation Surat. Choose from Monthly, Quarterly, Half-Yearly, and Annual membership plans with full floor access, trainer guidance, and complimentary body scans.',
};

export default function MembershipPage() {
  return (
    <div className="min-h-screen bg-gn-black text-gn-ivory">
      {/* Cinematic Page Header Banner with Low-Opacity Overlay */}
      <PageHeaderBanner
        title="MEMBERSHIP"
        accentWord="Plans"
        subtitle="Choose the plan that fits your personal ambition. Zero hidden fees, locker facility included — submit an inquiry and our desk team will assist you."
        bgImage="/membership_header.jpg"
        breadcrumbLabel="Membership Plans"
      />

      <div>
        <MembershipSection showHeader={false} />
        <PersonalTrainingSection />
      </div>
    </div>
  );
}
