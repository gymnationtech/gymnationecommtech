'use client';

import React, { useState, useEffect } from 'react';
import { StarIcon } from '../common/Icons';
import { ScrollReveal } from '../common/ScrollReveal';
import { apiClient } from '../../lib/api';
import { useLiveSyncTick } from '../LiveSyncBridge';

const TESTIMONIALS = [
  {
    name: 'Jaydeep Parmar',
    role: 'Fat Loss: 18kg in 6 Months',
    quote: 'The coaches at Gymnation changed my entire approach to nutrition and heavy compound lifting. Equipment quality in Surat is unmatched.',
    rating: 5,
  },
  {
    name: 'Pooja Vaghela',
    role: 'Strength Athlete & Marathoner',
    quote: 'Cleanest gym floor I have ever trained on. The community atmosphere and genuine supplements at the front counter gave me complete peace of mind.',
    rating: 5,
  },
  {
    name: 'Ronak Shah',
    role: 'Muscle Hypertrophy: +8kg Lean Mass',
    quote: 'From InBody scans to authentic isolate protein, everything under one roof. Consistent discipline here made all the difference.',
    rating: 5,
  },
];

interface TestimonialSectionProps {
  showHeader?: boolean;
  initialTestimonials?: any[];
}

export const TestimonialSection: React.FC<TestimonialSectionProps> = ({
  showHeader = true,
  initialTestimonials,
}) => {
  const [testimonials, setTestimonials] = useState<any[]>(() =>
    Array.isArray(initialTestimonials) ? initialTestimonials : []
  );
  const syncTick = useLiveSyncTick();

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        const res = await apiClient.get('/home');
        const list = res.data?.data?.testimonials;
        if (Array.isArray(list)) {
          setTestimonials(list);
        }
      } catch {
        // retain initial data on error
      }
    };
    fetchTestimonials();
  }, [syncTick]);

  if (testimonials.length === 0) return null;

  return (
    <section id="testimonials" className={`px-4 sm:px-6 lg:px-16 bg-gn-surface border-b border-gn-border overflow-hidden ${showHeader ? 'py-16 sm:py-20' : 'pt-4 pb-12 sm:pb-16'}`}>
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header - Hidden when showHeader is false to avoid duplicate heading below overlay banner */}
        {showHeader && (
          <ScrollReveal effect="fade-up">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-gn-gold">
                PROOF OF TRANSFORMATION &bull; SURAT ATHLETES
              </div>
              <h2 className="font-heading text-4xl sm:text-6xl font-bold uppercase tracking-wide text-gn-ivory mt-1">
                REAL PEOPLE <span className="font-accent text-5xl sm:text-7xl text-gn-gold lowercase select-none">Real Results</span>
              </h2>
            </div>
          </ScrollReveal>
        )}

        {/* Testimonials Grid with Staggered Scroll Reveal */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, idx) => (
            <ScrollReveal effect="fade-up" delay={idx * 150} key={idx}>
              <div
                className="p-8 bg-gn-black border border-gn-border rounded-lg flex flex-col justify-between space-y-6 group hover:border-gn-maroon transition-colors h-full shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-gn-gold">
                    {[...Array(t.rating)].map((_, i) => (
                      <StarIcon key={i} className="w-4 h-4 fill-gn-gold" />
                    ))}
                  </div>

                  <p className="text-sm sm:text-base text-zinc-600 font-normal leading-relaxed italic">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-gn-border">
                  <div className="font-heading font-bold text-xl text-zinc-900 uppercase tracking-wider">
                    {t.name}
                  </div>
                  <div className="text-xs font-mono font-medium text-gn-maroon uppercase mt-0.5">
                    {t.role}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};
