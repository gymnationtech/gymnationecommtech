'use client';

import React from 'react';
import Link from 'next/link';

interface PageHeaderBannerProps {
  title: string;
  accentWord?: string;
  eyebrow?: string;
  subtitle: string;
  bgImage: string;
  breadcrumbLabel: string;
  imageFit?: 'cover' | 'contain';
}

export const PageHeaderBanner: React.FC<PageHeaderBannerProps> = ({
  title,
  accentWord,
  eyebrow = "SURAT'S PREMIER FITNESS HUB",
  subtitle,
  bgImage,
  breadcrumbLabel,
  imageFit,
}) => {
  const shouldContain =
    imageFit === 'contain' ||
    bgImage.includes('protein_tub') ||
    bgImage.includes('creatine_tub');

  return (
    <div className="relative w-full overflow-hidden border-b border-zinc-200 bg-gradient-to-br from-[#F8FAFC] via-white to-[#841716]/[0.04]">
      {/* Soft radial crimson accent */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(132,23,22,0.06),transparent_60%)] pointer-events-none"
      />

      {/* Design #5: Sleek Split Subpage Collection Header Banner */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-7 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Side: Breadcrumb, Eyebrow, Editorial Title & Subtitle */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-2.5">
            <nav className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white border border-zinc-200/90 text-[11px] font-sans font-medium text-zinc-500 shadow-sm">
              <Link href="/" className="hover:text-[#841716] transition-colors">
                Home
              </Link>
              <span className="text-zinc-300">/</span>
              <span className="text-[#841716] font-semibold">{breadcrumbLabel}</span>
            </nav>

            {eyebrow && (
              <div className="text-[11px] font-sans uppercase tracking-widest text-[#841716] font-bold pt-0.5">
                {eyebrow}
              </div>
            )}

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold uppercase tracking-tight text-zinc-900 leading-[1.12]">
              {title}{' '}
              {accentWord && (
                <span className="font-accent text-[#841716] select-none">
                  {accentWord}
                </span>
              )}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-600 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Right Side: Studio Visual Card */}
          {bgImage && (
            <div className="lg:col-span-5 hidden sm:flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[380px] aspect-[16/9] rounded-xl overflow-hidden border border-zinc-200 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bgImage}
                  alt={breadcrumbLabel}
                  className={`w-full h-full ${
                    shouldContain
                      ? 'object-contain p-3 bg-white'
                      : 'object-cover object-center'
                  }`}
                />
                {!shouldContain && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none"
                  />
                )}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm border border-zinc-200 text-[10px] font-sans font-bold uppercase tracking-wider text-[#841716] shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    GymNation Surat
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
