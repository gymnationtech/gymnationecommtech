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
}

export const PageHeaderBanner: React.FC<PageHeaderBannerProps> = ({
  title,
  accentWord,
  eyebrow = "SURAT'S PREMIER FITNESS HUB",
  subtitle,
  bgImage,
  breadcrumbLabel,
}) => {
  return (
    <div className="relative w-full overflow-hidden border-b border-zinc-200 bg-gradient-to-b from-[#F8FAFC] via-white to-[#F8FAFC]">
      {/* Subtle architectural watermark texture */}
      {bgImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bgImage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.045] grayscale pointer-events-none select-none"
        />
      )}

      {/* Subtle soft crimson ambient radial accent */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(132,23,22,0.06),transparent_65%)] pointer-events-none"
      />

      {/* Sleek Centered Editorial Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-11 text-center space-y-2.5">
        {/* Clean Light Breadcrumb */}
        <nav className="inline-flex items-center space-x-2 text-xs font-sans font-medium text-zinc-500">
          <Link href="/" className="hover:text-[#841716] transition-colors">
            Home
          </Link>
          <span className="text-zinc-300">/</span>
          <span className="text-[#841716] font-semibold">{breadcrumbLabel}</span>
        </nav>

        {/* Eyebrow */}
        {eyebrow && (
          <div className="text-[11px] font-sans uppercase tracking-widest text-[#841716] font-bold">
            {eyebrow}
          </div>
        )}

        {/* Main Heading with Accent Word */}
        <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight text-zinc-900 leading-tight">
          {title}{' '}
          {accentWord && (
            <span className="font-accent text-[#841716] select-none">
              {accentWord}
            </span>
          )}
        </h1>

        {/* Subtitle */}
        <p className="text-xs sm:text-sm text-zinc-600 max-w-2xl mx-auto font-normal leading-relaxed">
          {subtitle}
        </p>
      </div>
    </div>
  );
};
