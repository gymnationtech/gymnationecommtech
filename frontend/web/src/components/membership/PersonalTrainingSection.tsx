'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '../common/ScrollReveal';

interface PTPackage {
  id: string;
  tier: string;
  trainerName: string;
  price1m: number;
  price3m: number;
  price6m: number;
  price12m: number;
  isPopular: boolean;
}

interface TrainerInfo {
  id: string;
  name: string;
  photoUrl?: string;
}

type DurationKey = '1m' | '3m' | '6m' | '12m';

const DURATIONS: { key: DurationKey; label: string }[] = [
  { key: '1m', label: '1 Month' },
  { key: '3m', label: '3 Months' },
  { key: '6m', label: '6 Months' },
  { key: '12m', label: '12 Months' },
];

const TIER_ORDER = ['Diamond', 'Platinum', 'Gold', 'Silver', 'Basic'];

export const PersonalTrainingSection: React.FC = () => {
  const [packages, setPackages] = useState<PTPackage[]>([]);
  const [trainerPhotos, setTrainerPhotos] = useState<Record<string, string>>({});
  const [duration, setDuration] = useState<DurationKey>('3m');

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    Promise.all([
      fetch(`${apiBase}/personal-training`).then((r) => r.json()).catch(() => null),
      fetch(`${apiBase}/trainers`).then((r) => r.json()).catch(() => null),
    ]).then(([ptJson, trJson]) => {
      if (ptJson?.success && Array.isArray(ptJson.data)) {
        setPackages(ptJson.data);
      }
      if (trJson?.success && Array.isArray(trJson.data)) {
        const map: Record<string, string> = {};
        trJson.data.forEach((t: TrainerInfo) => {
          if (t.name && t.photoUrl) {
            map[t.name.trim().toLowerCase()] = t.photoUrl;
          }
        });
        setTrainerPhotos(map);
      }
    });
  }, []);

  if (packages.length === 0) return null;

  const getPrice = (pkg: PTPackage) => {
    if (duration === '1m') return pkg.price1m;
    if (duration === '3m') return pkg.price3m;
    if (duration === '6m') return pkg.price6m;
    return pkg.price12m;
  };

  // Group packages by tier in canonical order
  const grouped = TIER_ORDER.map((tier) => ({
    tier,
    items: packages.filter((p) => p.tier.toLowerCase() === tier.toLowerCase()),
  })).filter((g) => g.items.length > 0);

  return (
    <section className="py-10 px-6 lg:px-16 bg-gn-surface border-t border-gn-border">
      <div className="max-w-7xl mx-auto space-y-6">
        <ScrollReveal effect="fade-up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-mono uppercase tracking-widest text-gn-gold">
                1-ON-1 DEDICATED COACHING
              </div>
              <h2 className="font-heading text-4xl sm:text-5xl font-bold uppercase tracking-wide text-gn-ivory leading-none">
                PERSONAL TRAINING <span className="font-accent text-5xl sm:text-6xl text-gn-gold lowercase">packages</span>
              </h2>
              <p className="text-sm text-zinc-600">
                Choose your coaching tier and duration. Each tier pairs you with a dedicated certified coach.
              </p>
            </div>

            <div className="inline-flex bg-white border border-gn-border p-1 shadow-sm">
              {DURATIONS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDuration(d.key)}
                  className={`px-3 sm:px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors ${
                    duration === d.key
                      ? 'bg-gn-maroon text-white font-bold'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <div className="space-y-5">
          {grouped.map((group, gIdx) => (
            <ScrollReveal effect="fade-up" delay={gIdx * 60} key={group.tier}>
              <div className="bg-white border border-gn-border p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-gn-border pb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wider text-gn-maroon">
                      {group.tier} TIER
                    </span>
                    {group.items.some((i) => i.isPopular) && (
                      <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 bg-[#F2B91D] text-black font-bold">
                        MOST POPULAR
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-zinc-500 uppercase">
                    {group.items.length} {group.items.length === 1 ? 'Coach' : 'Coaches'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {group.items.map((pkg) => {
                    const photo = trainerPhotos[pkg.trainerName.trim().toLowerCase()];
                    const durationLabel = DURATIONS.find((d) => d.key === duration)?.label;
                    return (
                      <div
                        key={pkg.id}
                        className={`p-5 bg-gn-surface border flex flex-col justify-between gap-5 ${
                          pkg.isPopular ? 'border-gn-maroon' : 'border-gn-border'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 aspect-square flex-shrink-0 overflow-hidden border-2 border-gn-maroon/40 bg-zinc-100">
                            {photo ? (
                              <img
                                src={photo}
                                alt={pkg.trainerName}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-mono text-zinc-500">
                                COACH
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono uppercase text-zinc-500">COACH</div>
                            <div className="font-heading text-xl font-bold uppercase text-zinc-900 truncate">
                              {pkg.trainerName}
                            </div>
                            <div className="font-heading text-2xl font-bold text-gn-maroon mt-0.5">
                              ₹{getPrice(pkg).toLocaleString('en-IN')}
                              <span className="text-[11px] font-mono text-zinc-500 font-normal ml-1.5">
                                / {durationLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <Link
                          href={`/contact?plan=${encodeURIComponent(`${pkg.tier} PT (${pkg.trainerName} - ${durationLabel})`)}`}
                          className="block w-full text-center py-2.5 bg-gn-maroon hover:bg-gn-maroon-dark text-white text-xs font-mono uppercase tracking-widest font-bold transition-colors"
                        >
                          ENQUIRE / BOOK PT
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};
