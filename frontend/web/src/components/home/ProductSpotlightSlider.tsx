'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/api';

interface SpotlightVariant {
  id: string;
  flavour?: string | null;
  size?: string | null;
  label?: string;
  price: number;
  isActive?: boolean;
}

interface SpotlightProduct {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  shortDescription?: string;
  description?: string;
  descriptionSections?: Array<{ title?: string; body?: string; imageUrl?: string }> | null;
  images?: Array<{ url: string }>;
  price: number;
  category?: { name?: string };
  variants?: SpotlightVariant[];
}

interface ProductSpotlightSliderProps {
  initialProducts?: any[];
}

export const ProductSpotlightSlider: React.FC<ProductSpotlightSliderProps> = ({ initialProducts }) => {
  const [products, setProducts] = useState<SpotlightProduct[]>(() =>
    Array.isArray(initialProducts) ? initialProducts.slice(0, 6) : []
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    apiClient
      .get('/products?limit=100')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setProducts(res.data.data.slice(0, 6));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (products.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % products.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [products.length, paused, activeIndex]);

  if (products.length === 0) return null;

  const activeProduct = products[activeIndex] || products[0];
  const heroImage =
    activeProduct.images?.[0]?.url ||
    'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg';

  const strippedDescription = activeProduct.description
    ? activeProduct.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    : '';

  const leadText =
    activeProduct.shortDescription && activeProduct.shortDescription.trim().length > 0
      ? activeProduct.shortDescription.trim()
      : strippedDescription || `${activeProduct.name} — authentic performance nutrition.`;

  const extraCopy =
    strippedDescription && strippedDescription !== leadText ? strippedDescription : '';

  const activeVariants = (activeProduct.variants || []).filter((v) => v.isActive !== false);
  const flavours = Array.from(
    new Set(activeVariants.map((v) => v.flavour?.trim()).filter(Boolean))
  ) as string[];
  const sizes = Array.from(
    new Set(activeVariants.map((v) => (v.size || v.label || '').trim()).filter(Boolean))
  ) as string[];

  const sectionBullets = Array.isArray(activeProduct.descriptionSections)
    ? activeProduct.descriptionSections.map((s) => s.title?.trim()).filter(Boolean) as string[]
    : [];

  const minPricePaise =
    activeVariants.length > 0
      ? Math.min(...activeVariants.map((v) => v.price || activeProduct.price))
      : activeProduct.price;

  const highlights: string[] =
    sectionBullets.length > 0
      ? sectionBullets.slice(0, 5)
      : [
          activeProduct.brand ? `Brand: ${activeProduct.brand}` : 'GymNation Authorized Nutrition',
          flavours.length > 0 ? `Flavours: ${flavours.join(', ')}` : 'Lab-Tested Clean Formulation',
          sizes.length > 0 ? `Available Packs: ${sizes.join(', ')}` : 'Direct Store Dispatch',
          '100% Authentic & QR Sealed',
          `Starting at ₹${Math.round(minPricePaise / 100).toLocaleString('en-IN')}`,
        ];

  return (
    <section
      className="bg-white border-b border-zinc-200 py-12 sm:py-16 px-4 sm:px-6 lg:px-16 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-12">
        {/* Top Interactive Product Selector Strip (Clean centered pills, no horizontal scrollbar) */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pb-4 border-b border-zinc-200">
          {products.map((prod, idx) => {
            const isSelected = idx === activeIndex;
            const shortLabel = prod.name.split('|')[0].split('–')[0].trim();
            return (
              <button
                key={prod.id}
                type="button"
                title={prod.name}
                onClick={() => setActiveIndex(idx)}
                className={`font-heading text-[11px] sm:text-sm px-3 py-1.5 sm:px-4 sm:py-2 rounded-full whitespace-nowrap max-w-[190px] sm:max-w-[260px] truncate transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[#841716] text-white font-semibold border-[#841716] shadow-sm'
                    : 'bg-zinc-50 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 font-medium border-zinc-200'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        {/* Animated Active Slide: Left Content + Right Product Image */}
        <div
          key={activeProduct.id}
          className="animate-spotlightSlide grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        >
          {/* Left Side: Product Description, Highlights & Shop Now CTA */}
          <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
            <div className="space-y-2.5">
              {activeProduct.category?.name && (
                <div className="text-[11px] font-sans font-bold uppercase tracking-wider text-[#841716]">
                  {activeProduct.category.name}
                </div>
              )}

              <h3 className="font-heading text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight leading-snug">
                {activeProduct.name}
              </h3>

              <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed max-w-xl">
                {leadText}
              </p>

              {extraCopy && (
                <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed max-w-xl line-clamp-2">
                  {extraCopy}
                </p>
              )}
            </div>

            <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-600 font-sans">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 bg-[#841716] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href={`/products/${activeProduct.slug}`}
                style={{ borderRadius: '9999px' }}
                className="inline-flex items-center justify-center px-8 py-2.5 bg-zinc-800 hover:bg-[#841716] text-white font-sans font-semibold text-xs sm:text-sm transition-colors shadow-sm"
              >
                Shop Now
              </Link>
            </div>
          </div>

          {/* Right Side: Studio Product Visual (hovering image pauses slide) */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
            <Link
              href={`/products/${activeProduct.slug}`}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="relative w-full max-w-[400px] aspect-square flex items-center justify-center p-4 sm:p-6 group"
            >
              {/* Subtle Radial Spotlight Accent */}
              <div
                style={{ borderRadius: '9999px' }}
                className="absolute inset-6 bg-gradient-to-tr from-[#841716]/[0.06] via-[#F8FAFC] to-transparent pointer-events-none"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImage}
                alt={activeProduct.name}
                className="relative z-10 w-full h-full max-h-[340px] sm:max-h-[380px] object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
              />
            </Link>
          </div>
        </div>

        {/* Bottom Slider Controls: Prev / Dots / Next */}
        {products.length > 1 && (
          <div className="flex items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + products.length) % products.length)}
              aria-label="Previous product"
              style={{ borderRadius: '9999px' }}
              className="w-8 h-8 border border-zinc-200 hover:border-[#841716] text-zinc-600 hover:text-[#841716] flex items-center justify-center text-base font-bold transition-colors"
            >
              &lsaquo;
            </button>
            <div className="flex items-center gap-2">
              {products.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Slide ${idx + 1}: ${p.name}`}
                  style={{ borderRadius: '9999px' }}
                  className={`h-2 transition-all ${
                    idx === activeIndex ? 'w-6 bg-[#841716]' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % products.length)}
              aria-label="Next product"
              style={{ borderRadius: '9999px' }}
              className="w-8 h-8 border border-zinc-200 hover:border-[#841716] text-zinc-600 hover:text-[#841716] flex items-center justify-center text-base font-bold transition-colors"
            >
              &rsaquo;
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
