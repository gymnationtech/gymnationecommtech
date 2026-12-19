'use client';

import React, { useState, useEffect } from 'react';
import { apiClient } from '../../lib/api';
import { useLiveSyncTick } from '../LiveSyncBridge';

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
  const syncTick = useLiveSyncTick();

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
  }, [syncTick]);

  if (offers.length === 0) return null;

  const repeatedOffers = Array.from(
    { length: Math.max(2, Math.ceil(10 / offers.length)) },
    () => offers
  ).flat();

  return (
    <div className="w-full bg-[#841716] overflow-hidden border-b border-[#6B1211] py-1 sm:py-1.5 text-white select-none">
      <div className="animate-marquee flex items-center gap-6 whitespace-nowrap">
        {repeatedOffers.map((offer, idx) => (
          <div key={idx} className="flex items-center gap-6">
            <span className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider flex items-center gap-2 text-white">
              <span className="w-1.5 h-1.5 bg-white inline-block" />
              <span>{offer}</span>
            </span>
            <span className="text-white/60 text-[10px]">&bull;</span>
          </div>
        ))}
      </div>
    </div>
  );
};
