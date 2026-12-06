'use client';

import React, { useState, useEffect } from 'react';
import { apiClient } from '../../lib/api';

const DEFAULT_OFFERS = [
  'FLAT 25% OFF ON WHEY PROTEIN & ISOLATES',
  'USE PROMO CODE: GYMNATION25',
  'FREE EXPRESS HOME DELIVERY IN SURAT ABOVE ₹999',
  'BHATAR STORE PICKUP AVAILABLE (ZERO WAITING & FREE SHAKER)',
  '100% AUTHENTIC LAB-TESTED IMPORTER CERTIFIED SUPPLEMENTS',
  'GET FREE INBODY SCAN WITH QUARTERLY & ANNUAL MEMBERSHIPS',
];

export const OfferMarquee: React.FC = () => {
  const [offers, setOffers] = useState<string[]>([]);

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const res = await apiClient.get('/home');
        if (res.data?.data?.marqueeOffers && res.data.data.marqueeOffers.length > 0) {
          const apiOffers = res.data.data.marqueeOffers
            .filter((o: any) => o.isActive !== false)
            .map((o: any) => o.text);
          if (apiOffers.length > 0) {
            setOffers(apiOffers);
          }
        }
      } catch {
        setOffers([]);
      }
    };

    fetchOffers();
  }, []);

  if (offers.length === 0) return null;

  const repeatedOffers = Array.from(
    { length: Math.max(2, Math.ceil(10 / offers.length)) },
    () => offers
  ).flat();

  return (
    <div className="w-full bg-[#F2B91D] overflow-hidden border-b border-black/20 py-2.5 sm:py-3 text-black select-none shadow-inner">
      <div className="animate-marquee flex items-center gap-10 whitespace-nowrap">
        {repeatedOffers.map((offer, idx) => (
          <div key={idx} className="flex items-center gap-10">
            <span className="font-heading text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2.5 text-black">
              <span className="w-2 h-2 bg-black rounded-none inline-block shadow-sm" />
              <span>{offer}</span>
            </span>
            <span className="text-black font-bold text-sm">&bull;</span>
          </div>
        ))}
      </div>
    </div>
  );
};
