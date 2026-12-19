'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/api';
import { useLiveSyncTick } from '../LiveSyncBridge';
import { ScrollReveal } from '../common/ScrollReveal';
import { ProductCard, ProductCardData } from '../products/ProductCard';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  pricePaise: number;
  mrpPaise: number;
  badge?: string;
  category: string;
  image: string;
  defaultVariantId: string;
  defaultSku: string;
  rating?: number;
  reviewsCount?: number;
}

const FEATURED_PRODUCTS: ProductItem[] = [
  {
    id: 'prod_1',
    name: 'GymNation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)',
    slug: 'gold-standard-100-whey-protein',
    pricePaise: 749900,
    mrpPaise: 999900,
    badge: '10 LB MEGA TUB',
    category: 'WHEY PROTEIN',
    image: '/protein_tub.jpg',
    defaultVariantId: 'var_whey_10lb',
    defaultSku: 'GN-WHEY-10LB',
  },
  {
    id: 'prod_2',
    name: 'GymNation Micronized Creatine Monohydrate 500g',
    slug: 'micronized-creatine-monohydrate',
    pricePaise: 129900,
    mrpPaise: 179900,
    badge: '500G PRO TUB',
    category: 'CREATINE',
    image: '/creatine_tub.jpg',
    defaultVariantId: 'var_creatine_500g',
    defaultSku: 'GN-CREATINE-500G',
  },
  {
    id: 'prod_3',
    name: 'GymNation 100% Whey Isolate 1 KG (Double Rich Chocolate)',
    slug: 'gold-standard-100-whey-protein',
    pricePaise: 349900,
    mrpPaise: 449900,
    badge: 'BESTSELLER',
    category: 'WHEY PROTEIN',
    image: '/protein_tub.jpg',
    defaultVariantId: 'var_whey_1kg',
    defaultSku: 'GN-WHEY-1KG',
  },
  {
    id: 'prod_4',
    name: 'GymNation 200 Mesh Micronized Creatine 250g',
    slug: 'micronized-creatine-monohydrate',
    pricePaise: 79900,
    mrpPaise: 119900,
    badge: '200 MESH PURE',
    category: 'CREATINE',
    image: '/creatine_tub.jpg',
    defaultVariantId: 'var_creatine_250g',
    defaultSku: 'GN-CREATINE-250G',
  },
];

const mapApiProducts = (raw?: any[]): ProductCardData[] =>
  Array.isArray(raw)
    ? raw.slice(0, 8).map((p: any) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription || '',
        pricePaise: p.variants?.[0]?.price ?? p.price,
        mrpPaise: p.variants?.[0]?.mrp ?? p.mrp ?? Math.round(p.price * 1.3),
        badge: p.badge || 'AUTHENTIC',
        category: p.category?.name?.toUpperCase() || 'SUPPLEMENT',
        image:
          p.images?.[0]?.url ||
          'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg',
        defaultVariantId: p.variants?.[0]?.id || `var_${p.id}`,
        defaultSku: p.variants?.[0]?.sku || p.sku || 'GN-SKU',
        rating: Number(p.rating ?? 0),
        reviewsCount: Number(p.reviewsCount ?? 0),
        inStock:
          Array.isArray(p.variants) && p.variants.length > 0
            ? p.variants.some((v: any) => v.isActive !== false && v.stock > 0)
            : true,
        variants: Array.isArray(p.variants) ? p.variants : [],
      }))
    : [];

interface ProductsSectionProps {
  initialProducts?: any[];
}

export const ProductsSection: React.FC<ProductsSectionProps> = ({ initialProducts }) => {
  const [products, setProducts] = useState<ProductCardData[]>(() => mapApiProducts(initialProducts));
  const syncTick = useLiveSyncTick();

  useEffect(() => {
    const fetchLiveProducts = async () => {
      try {
        const res = await apiClient.get('/products?limit=100');
        if (res.data?.data && res.data.data.length > 0) {
          setProducts(mapApiProducts(res.data.data));
        }
      } catch {
        // retain initial ISR data on temporary error
      }
    };
    fetchLiveProducts();
  }, [syncTick]);

  return (
    <section className="py-8 sm:py-16 px-4 sm:px-6 lg:px-16 bg-gn-black border-b border-gn-border">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-10">
        {/* Header Title */}
        <ScrollReveal effect="fade-up">
          <div className="border-b border-gn-border pb-5">
            <div className="text-xs font-sans uppercase tracking-widest text-gn-gold font-bold">
              AUTHORIZED LAB-TESTED PERFORMANCE NUTRITION
            </div>
            <h2 className="font-heading text-4xl sm:text-6xl font-bold uppercase tracking-wide text-gn-ivory mt-1">
              FUEL YOUR <span className="font-accent text-5xl sm:text-7xl text-gn-gold lowercase select-none">Performance</span>
            </h2>
          </div>
        </ScrollReveal>

        {/* Product Cards Grid with Staggered Scroll Reveal */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {products.map((prod, idx) => (
            <ScrollReveal effect="fade-up" delay={idx * 100} key={prod.id}>
              <ProductCard product={prod} />
            </ScrollReveal>
          ))}
        </div>

        {/* Centered CTA Button Below Product Cards */}
        <div className="pt-2 text-center">
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            <span>VIEW ALL SUPPLEMENTS</span>
            <span>&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
