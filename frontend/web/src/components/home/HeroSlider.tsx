'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/api';
import { useLiveSyncTick } from '../LiveSyncBridge';

interface HeroBannerSlide {
  id: string;
  title: string;
  href: string;
  imageUrl: string;
}

interface HeroSliderProps {
  initialSlides?: any[];
}

const mapHeroSlides = (raw?: any[]): HeroBannerSlide[] =>
  Array.isArray(raw)
    ? raw
      .map((s: any, idx: number) => ({
        id: s.id || `slide-${idx}`,
        title: s.heading || 'Gymnation Banner',
        href: s.ctaPrimaryHref || '/products',
        imageUrl: s.bgMedia?.url || '',
      }))
      .filter((s: HeroBannerSlide) => Boolean(s.imageUrl))
    : [];

export const HeroSlider: React.FC<HeroSliderProps> = ({ initialSlides }) => {
  const preloaded = mapHeroSlides(initialSlides);
  const [slides, setSlides] = useState<HeroBannerSlide[]>(preloaded);
  const [loadingSlides, setLoadingSlides] = useState<boolean>(preloaded.length === 0);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const syncTick = useLiveSyncTick();

  useEffect(() => {
    let cancelled = false;
    const fetchLiveSlides = async (attempt = 1) => {
      try {
        const res = await apiClient.get('/home');
        if (cancelled) return;
        const apiSlides = mapHeroSlides(res.data?.data?.heroSlides);
        if (apiSlides.length > 0) {
          setSlides(apiSlides);
        }
        setLoadingSlides(false);
      } catch {
        if (attempt < 2 && !cancelled) {
          setTimeout(() => fetchLiveSlides(attempt + 1), 2500);
          return;
        }
        if (!cancelled) {
          setLoadingSlides(false);
        }
      }
    };
    fetchLiveSlides();
    return () => {
      cancelled = true;
    };
  }, [syncTick]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, slides.length]);

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  if (loadingSlides) {
    return (
      <section className="w-full bg-[#F8FAFC] border-b border-zinc-200 aspect-[16/6] max-h-[415px] xl:max-h-[455px] flex items-center justify-center animate-pulse">
        <span className="text-xs font-sans text-zinc-400 tracking-wider uppercase">
          Loading Banners...
        </span>
      </section>
    );
  }

  if (slides.length === 0) {
    return (
      <section className="relative w-full bg-[#F8FAFC] border-b border-zinc-200 px-6 py-14 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#B91C1C] font-bold">
            GYMNATION • THE FITNESS HUB • SURAT
          </div>
          <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase tracking-wide text-zinc-900">
            DISCIPLINE BUILDS FREEDOM
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/products"
              className="px-6 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors"
            >
              SHOP SUPPLEMENTS &rarr;
            </Link>
            <Link
              href="/membership"
              className="px-6 py-2.5 bg-white border border-zinc-300 hover:border-[#B91C1C] text-zinc-900 font-sans font-bold text-xs uppercase tracking-wider transition-colors"
            >
              MEMBERSHIP PLANS
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full bg-white border-b border-zinc-200 overflow-hidden group"
    >
      {/* Smooth Horizontal Sliding Track (No Flicker or Height Jump) */}
      <div
        className="flex transition-transform duration-700 ease-in-out will-change-transform"
        style={{ transform: `translate3d(-${currentIndex * 100}%, 0, 0)` }}
      >
        {slides.map((slide) => (
          <Link
            key={slide.id}
            href={slide.href}
            className="block w-full shrink-0 relative overflow-hidden sm:aspect-[16/6] sm:max-h-[415px] xl:max-h-[455px] bg-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.imageUrl}
              alt={slide.title}
              className="w-full h-auto sm:h-full object-contain sm:object-cover object-center block"
            />
          </Link>
        ))}
      </div>

      {/* Previous / Next Carousel Arrows */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Banner"
            style={{ borderRadius: '9999px' }}
            className="hidden sm:flex absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 bg-white/85 hover:bg-white text-zinc-900 border border-zinc-200 shadow-md items-center justify-center transition-all opacity-0 group-hover:opacity-100 font-bold text-lg z-10"
          >
            &#x2039;
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Banner"
            style={{ borderRadius: '9999px' }}
            className="hidden sm:flex absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 bg-white/85 hover:bg-white text-zinc-900 border border-zinc-200 shadow-md items-center justify-center transition-all opacity-0 group-hover:opacity-100 font-bold text-lg z-10"
          >
            &#x203A;
          </button>
        </>
      )}

      {/* Minimal Bottom Pagination Dots */}
      {slides.length > 1 && (
        <div
          style={{ borderRadius: '9999px' }}
          className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 sm:gap-2 bg-black/50 backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 z-10"
        >
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              style={{ borderRadius: '9999px' }}
              className={`h-1.5 sm:h-2 transition-all ${currentIndex === idx ? 'w-4 sm:w-6 bg-white' : 'w-1.5 sm:w-2 bg-white/50 hover:bg-white/80'
                }`}
            />
          ))}
        </div>
      )}
    </section>
  );
};
