'use client';

import React, { useEffect, useState } from 'react';
import { ScrollReveal } from '../common/ScrollReveal';

interface Trainer {
  id: string;
  name: string;
  role: string;
  experience?: string;
  specialization?: string;
  certifications?: string | null;
  photoUrl?: string;
  bio?: string | null;
  instagram?: string | null;
}

interface AboutSectionProps {
  showMilestones?: boolean;
  showCoaches?: boolean;
  compactTop?: boolean;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  showMilestones = false,
  showCoaches = true,
  compactTop = false,
}) => {
  const milestones = [
    { year: '2016', title: 'FOUNDATION', desc: 'First training floor launched in Adajan, Surat.' },
    { year: '2019', title: 'EQUIPMENT UPGRADE', desc: 'Imported biomechanics strength lines from USA & Italy.' },
    { year: '2022', title: 'SUPPLEMENT STORE', desc: 'Authorized direct importer supplement hub opened.' },
    { year: '2026', title: 'DIGITAL HUB', desc: 'Integrated e-commerce & high performance athlete suite.' },
  ];

  const [trainers, setTrainers] = useState<Trainer[]>([]);

  useEffect(() => {
    if (!showCoaches) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    fetch(`${apiBase}/trainers`)
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setTrainers(json.data);
        }
      })
      .catch(() => { });
  }, [showCoaches]);

  return (
    <section
      id="about"
      className={`px-4 sm:px-6 lg:px-16 bg-gn-surface border-b border-gn-border overflow-hidden ${
        compactTop ? 'pt-5 pb-12 sm:pb-16' : 'py-16 sm:py-20'
      }`}
    >
      <div className={`max-w-7xl mx-auto ${compactTop ? 'space-y-10 sm:space-y-14' : 'space-y-16'}`}>
        {/* Header */}
        <ScrollReveal effect="fade-up">
          <div className="max-w-3xl space-y-3">
            <div className="text-xs font-mono uppercase tracking-widest text-gn-gold">
              ABOUT GYMNATION &bull; SURAT
            </div>
            <h2 className="font-heading text-4xl sm:text-6xl font-bold uppercase tracking-wide text-gn-ivory leading-none">
              OUR STORY <span className="font-accent text-5xl sm:text-7xl text-gn-gold lowercase select-none">more than a gym</span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 font-normal leading-relaxed pt-2">
              A training ground for people who choose discipline, consistency, and a healthier lifestyle.
              We built a community that keeps showing up every day at 5:30 AM to build stronger bodies and resilient minds.
            </p>
          </div>
        </ScrollReveal>

        {/* Vision & Mission Cards with Lateral Scroll Entry */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ScrollReveal effect="fade-left" delay={100}>
            <div className="p-8 bg-gn-black border-l-4 border-gn-maroon border border-gn-border space-y-3 h-full shadow-sm">
              <div className="text-xs font-mono uppercase tracking-widest text-gn-maroon font-semibold">
                OUR VISION
              </div>
              <div className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide text-zinc-900">
                BUILDS STRONGER, HEALTHIER & MORE CONFIDENT COMMUNITIES
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 font-normal leading-relaxed">
                To inspire thousands of fitness enthusiasts in Gujarat by providing clean, professional,
                and scientifically backed training and nutrition facilities without corporate fluff.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal effect="fade-right" delay={200}>
            <div className="p-8 bg-gn-black border-l-4 border-gn-gold border border-gn-border space-y-3 h-full shadow-sm">
              <div className="text-xs font-mono uppercase tracking-widest text-gn-gold font-semibold">
                OUR MISSION
              </div>
              <div className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide text-zinc-900">
                MAKE HIGH-PERFORMANCE TRAINING ACCESSIBLE & AUTHENTIC
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 font-normal leading-relaxed">
                Equip athletes with world-class resistance machines, genuine nutritional advice,
                and certified coaches who genuinely care about proper form and injury-free progress.
              </p>
            </div>
          </ScrollReveal>
        </div>

        {/* Milestone Timeline (Only shown on dedicated /about page, hidden on home page) */}
        {showMilestones && (
          <div className="space-y-6">
            <ScrollReveal effect="fade-up">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-gn-maroon border-b border-gn-border pb-3">
                OUR JOURNEY & MILESTONES
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {milestones.map((m, idx) => (
                <ScrollReveal effect="fade-up" delay={idx * 120} key={m.year}>
                  <div className="space-y-2 p-5 bg-gn-black border border-gn-border h-full shadow-sm">
                    <div className="font-heading text-4xl sm:text-5xl font-bold text-gn-maroon">
                      {m.year}
                    </div>
                    <div className="font-heading text-sm font-bold text-zinc-900 uppercase tracking-wider">
                      {m.title}
                    </div>
                    <div className="text-xs text-zinc-600 font-normal leading-normal">
                      {m.desc}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}

        {/* Team Coaches */}
        {showCoaches && (
          <div className="space-y-6">
            <ScrollReveal effect="fade-up">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-gn-maroon border-b border-gn-border pb-3">
                CERTIFIED COACHING TEAM
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {trainers.map((t, idx) => (
                <ScrollReveal effect="zoom-in" delay={idx * 150} key={t.id}>
                  <div className="bg-gn-black border border-gn-border hover:border-gn-maroon transition-colors h-full flex flex-col overflow-hidden shadow-sm">
                    {t.photoUrl && (
                      <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-gn-border">
                        <img
                          src={t.photoUrl}
                          alt={t.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div className="p-6 space-y-2 flex-1">
                      <div className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide text-zinc-900">{t.name}</div>
                      <div className="text-xs font-mono font-semibold text-gn-maroon uppercase">{t.role}</div>
                      {t.experience && (
                        <div className="text-xs font-mono text-zinc-500 uppercase">EXP: {t.experience}</div>
                      )}
                      {(t.certifications || t.specialization) && (
                        <div className="text-xs font-mono font-medium text-zinc-700 uppercase pt-1">
                          {t.certifications ? `CREDENTIALS: ${t.certifications}` : t.specialization}
                        </div>
                      )}
                      {t.bio && (
                        <p className="text-xs text-zinc-600 leading-relaxed pt-1 line-clamp-3">{t.bio}</p>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
