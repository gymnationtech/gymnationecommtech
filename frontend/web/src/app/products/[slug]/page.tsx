'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '../../../context/CartContext';
import { useWishlist } from '../../../context/WishlistContext';
import { useCustomerAuth } from '../../../context/CustomerAuthContext';
import { useLiveSyncTick } from '../../../components/LiveSyncBridge';
import {
  CartIcon,
  StarIcon,
  CheckIcon,
  MapPinIcon,
  PhoneIcon,
  HeartIcon,
} from '../../../components/common/Icons';
import { apiClient } from '../../../lib/api';

interface WeightOption {
  variantId?: string;
  sku?: string;
  weightGrams?: number;
  stock?: number;
  label: string;
  price: number;
  originalPrice: number;
  servings: string;
}

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  badge: string;
  category: string;
  description: string;
  descriptionImages?: string[];
  descriptionSections?: Array<{ title: string; body: string; imageUrl: string }>;
  images: string[];
  flavors: string[];
  weights: WeightOption[];
  servingSize: string;
  rating: number;
  reviewsCount: number;
  stock: number;
  nutritionFacts: { label: string; amount: string; dailyValue?: string }[];
  ingredients: string;
  ingredientsImage?: string | null;
  usageInstructions: string;
  brand?: string;
  hsnCode?: string;
  gstRate?: number;
}

const CATALOG_DATA: Record<string, ProductDetail> = {
  'gold-standard-100-whey-protein': {
    id: 'prod-whey-10lb',
    name: 'Gymnation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)',
    slug: 'gold-standard-100-whey-protein',
    subtitle: 'Cross-Flow Cold Micro-Filtered Whey Protein Isolate • 27g Protein • Ultra-Low Carb • Zero Added Sugar',
    badge: '10 LB MEGA TUB',
    category: 'WHEY PROTEIN',
    description: 'Engineered specifically for serious bodybuilders and athletes training in Surat. Gymnation Whey Isolate delivers 27 grams of purest ultra-filtered whey protein isolate per serving with 6.2g naturally occurring BCAAs. Sourced from grass-fed dairy, cold-processed to preserve fragile immunoglobulins, and infused with patented DigeZyme® multi-enzyme complex for 100% bloat-free rapid digestion.',
    images: ['/protein_tub.jpg'],
    flavors: ['Double Rich Chocolate', 'Belgian Cocoa', 'Vanilla Bean', 'Kesar Pista Badam', 'Mocha Cappuccino'],
    weights: [
      { label: '10 LB (4.5 KG) Mega Tub', price: 7499, originalPrice: 9999, servings: '140 Servings' },
      { label: '4 KG (8.8 LB) Tub', price: 6499, originalPrice: 8499, servings: '125 Servings' },
      { label: '2 KG (4.4 LB) Tub', price: 3499, originalPrice: 4999, servings: '62 Servings' },
      { label: '1 KG (2.2 LB) Tub', price: 1999, originalPrice: 2799, servings: '31 Servings' },
    ],
    servingSize: '1 Rounded Scoop (32g)',
    rating: 4.9,
    reviewsCount: 168,
    stock: 24,
    nutritionFacts: [
      { label: 'Energy / Calories', amount: '120 kcal', dailyValue: '6%' },
      { label: 'Protein (Pure Whey Isolate)', amount: '27.0 g', dailyValue: '54%' },
      { label: 'BCAAs (Naturally Occurring)', amount: '6.2 g', dailyValue: '-' },
      { label: 'Glutamine & Precursors', amount: '4.9 g', dailyValue: '-' },
      { label: 'Total Carbohydrates', amount: '1.0 g', dailyValue: '<1%' },
      { label: 'Added Sugars', amount: '0.0 g', dailyValue: '0%' },
      { label: 'Total Fat', amount: '0.5 g', dailyValue: '1%' },
      { label: 'DigeZyme® Multi-Enzyme', amount: '50 mg', dailyValue: '-' },
    ],
    ingredients: 'Cross-Flow Cold Micro-Filtered Whey Protein Isolate 90%, Alkalized Dutch Cocoa Powder, DigeZyme® Multi-Enzyme Blend (Amylase, Protease, Cellulase, Lactase, Lipase), Natural & Nature Identical Flavors, Sunflower Lecithin (for instant dispersion), Sucralose (INS 955).',
    usageInstructions: 'Mix 1 rounded scoop (32g) with 200–250 ml of chilled water or low-fat milk in your Gymnation shaker. Shake vigorously for 25–30 seconds. Best consumed within 30 minutes post-workout or first thing in the morning.',
  },
  'micronized-creatine-monohydrate': {
    id: 'prod-creatine-500g',
    name: 'Gymnation Micronized Creatine Monohydrate 500g (200 Mesh)',
    slug: 'micronized-creatine-monohydrate',
    subtitle: '100% Pure Creapure® Grade Micronized Creatine • Zero Sugar • Instant ATP Cellular Energy & Volumization',
    badge: '500G PRO TUB',
    category: 'CREATINE',
    description: 'Unlock maximum explosive strength, heavy bench press numbers, and high sprint power. Gymnation Micronized Creatine is ground to an ultra-fine 200 mesh pharmaceutical specification, ensuring zero grittiness, instant solubility in cold water, and rapid intramuscular absorption without stomach discomfort.',
    images: ['/creatine_tub.jpg'],
    flavors: ['Pure Unflavored', 'Tangy Orange Blast', 'Watermelon Rush', 'Blueberry Lemonade'],
    weights: [
      { label: '500g Pro Tub (166 Servings)', price: 1299, originalPrice: 1799, servings: '166 Servings' },
      { label: '250g Compact Tub (83 Servings)', price: 799, originalPrice: 1199, servings: '83 Servings' },
      { label: '100g Trial Pack (33 Servings)', price: 449, originalPrice: 649, servings: '33 Servings' },
    ],
    servingSize: '1 Level Scoop (3g)',
    rating: 4.9,
    reviewsCount: 112,
    stock: 48,
    nutritionFacts: [
      { label: 'Pure Micronized Creatine Monohydrate (200 Mesh)', amount: '3,000 mg', dailyValue: '-' },
      { label: 'Energy', amount: '0 kcal', dailyValue: '0%' },
      { label: 'Total Carbohydrates', amount: '0 g', dailyValue: '0%' },
      { label: 'Added Sugars', amount: '0 g', dailyValue: '0%' },
      { label: 'Total Fat', amount: '0 g', dailyValue: '0%' },
    ],
    ingredients: '100% Pure Pharmaceutical Grade Micronized Creatine Monohydrate (200 Mesh). Zero fillers, zero binders, zero artificial colors.',
    usageInstructions: 'Consume 1 scoop (3g) daily mixed with 250ml of water, fruit juice, or your post-workout protein shake. Drink at least 3 to 4 liters of water throughout the day for optimal cellular hydration.',
  },
};

interface SuggestedProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  badge?: string;
  image: string;
  rating: number;
  reviewsCount: number;
  defaultVariantId: string;
  defaultSku: string;
}

const ALL_SUGGESTED_PRODUCTS: SuggestedProduct[] = [
  {
    id: 'prod_1',
    name: 'Gymnation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)',
    slug: 'gold-standard-100-whey-protein',
    category: 'WHEY PROTEIN',
    pricePaise: 749900,
    mrpPaise: 999900,
    badge: '10 LB MEGA TUB',
    image: '/protein_tub.jpg',
    rating: 4.9,
    reviewsCount: 168,
    defaultVariantId: 'var_whey_10lb',
    defaultSku: 'GN-WHEY-ISO-10LB',
  },
  {
    id: 'prod_2',
    name: 'Gymnation 100% Pure Micronized Creatine 500g (200 Mesh)',
    slug: 'micronized-creatine-monohydrate',
    category: 'CREATINE',
    pricePaise: 129900,
    mrpPaise: 179900,
    badge: '500G PRO TUB',
    image: '/creatine_tub.jpg',
    rating: 4.9,
    reviewsCount: 112,
    defaultVariantId: 'var_creatine_500g',
    defaultSku: 'GN-CREATINE-500G',
  },
  {
    id: 'prod_3',
    name: 'Gymnation 100% Whey Isolate 1 KG (Double Rich Chocolate)',
    slug: 'gold-standard-100-whey-protein',
    category: 'WHEY PROTEIN',
    pricePaise: 349900,
    mrpPaise: 449900,
    badge: 'BESTSELLER',
    image: '/protein_tub.jpg',
    rating: 4.8,
    reviewsCount: 94,
    defaultVariantId: 'var_whey_1kg',
    defaultSku: 'GN-WHEY-ISO-1KG',
  },
  {
    id: 'prod_4',
    name: 'Gymnation Micronized Creatine 250g (Compact Tub)',
    slug: 'micronized-creatine-monohydrate',
    category: 'CREATINE',
    pricePaise: 79900,
    mrpPaise: 119900,
    badge: '200 MESH',
    image: '/creatine_tub.jpg',
    rating: 4.9,
    reviewsCount: 63,
    defaultVariantId: 'var_creatine_250g',
    defaultSku: 'GN-CREATINE-250G',
  },
  {
    id: 'prod_5',
    name: 'Pre-Workout Explosive Nitro 300g (Watermelon Blast)',
    slug: 'gold-standard-100-whey-protein',
    category: 'PRE-WORKOUT',
    pricePaise: 159900,
    mrpPaise: 219900,
    badge: 'NEW FORMULA',
    image: 'https://images.unsplash.com/photo-1546483875-ad9014c88eba?w=600&auto=format&fit=crop&q=80',
    rating: 4.8,
    reviewsCount: 79,
    defaultVariantId: 'var_pre_1',
    defaultSku: 'GN-PRE-NITRO-300G',
  },
  {
    id: 'prod_6',
    name: 'Anabolic Mass Gainer 5 KG (Chocolate Fudge)',
    slug: 'gold-standard-100-whey-protein',
    category: 'MASS GAINER',
    pricePaise: 389900,
    mrpPaise: 499900,
    badge: 'HEAVY BULK',
    image: '/protein_tub.jpg',
    rating: 4.7,
    reviewsCount: 52,
    defaultVariantId: 'var_mass_5kg',
    defaultSku: 'GN-MASS-5KG',
  },
  {
    id: 'prod_7',
    name: 'Gymnation Heavy-Duty Stainless Steel Shaker Bottle 750ml',
    slug: 'gold-standard-100-whey-protein',
    category: 'GEAR',
    pricePaise: 59900,
    mrpPaise: 89900,
    badge: 'ACCESSORY',
    image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    rating: 4.9,
    reviewsCount: 145,
    defaultVariantId: 'var_shaker_1',
    defaultSku: 'GN-SHAKER-STEEL',
  },
];

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) || 'gold-standard-100-whey-protein';
  const { addItem, setIsDrawerOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { customer, isAuthenticated, openAuthModal } = useCustomerAuth();

  // Fallback product by slug
  const fallbackProduct =
    CATALOG_DATA[slug] ||
    (slug.includes('creatine')
      ? CATALOG_DATA['micronized-creatine-monohydrate']
      : CATALOG_DATA['gold-standard-100-whey-protein']);

  const [product, setProduct] = useState<ProductDetail>(fallbackProduct);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);
  const [suggestedProducts, setSuggestedProducts] = useState<any[]>([]);
  const [selectedWeightIndex, setSelectedWeightIndex] = useState<number>(0);
  const [selectedFlavor, setSelectedFlavor] = useState<string>(fallbackProduct.flavors[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'ingredients' | 'use' | 'reviews' | 'additional'>('desc');
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const ctaRowRef = useRef<HTMLDivElement>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const el = ctaRowRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadingProduct, slug]);

  // Live DB Reviews state
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const syncTick = useLiveSyncTick();

  useEffect(() => {
    let active = true;
    setLoadingProduct(true);
    setNotFoundError(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const fetchLiveProduct = async () => {
      try {
        const [prodRes, listRes] = await Promise.all([
          apiClient.get(`/products/${slug}`),
          apiClient.get('/products?limit=100'),
        ]);
        const p = prodRes.data?.data?.product || prodRes.data?.data;
        if (active && p) {
          const activeVariants = Array.isArray(p.variants) && p.variants.length > 0
            ? p.variants.filter((v: any) => v.isActive !== false)
            : [];
          const flavorsList: string[] = Array.from(
            new Set(
              activeVariants
                .map((v: any) => v.flavour)
                .filter((f: any) => typeof f === 'string' && f.trim().length > 0)
            )
          );
          if (flavorsList.length === 0) flavorsList.push('Standard');

          const weightsList: WeightOption[] =
            activeVariants.length > 0
              ? activeVariants.map((v: any) => ({
                  variantId: v.id,
                  sku: v.sku,
                  weightGrams: v.weightGrams || p.weightGrams || 500,
                  stock: v.stock ?? 0,
                  label: v.size || v.label || 'Standard',
                  price: Math.round((v.price || p.price) / 100),
                  originalPrice: Math.round((v.mrp || p.mrp || v.price) / 100),
                  servings: `${v.weightGrams || p.weightGrams || 500}g Pack`,
                }))
              : [
                  {
                    variantId: `var_${p.id}`,
                    sku: p.sku,
                    weightGrams: p.weightGrams || 500,
                    stock: 25,
                    label: `${p.weightGrams || 500}g`,
                    price: Math.round(p.price / 100),
                    originalPrice: Math.round((p.mrp || p.price) / 100),
                    servings: `${p.weightGrams || 500}g Pack`,
                  },
                ];

          const imgs = Array.isArray(p.images) && p.images.length > 0
            ? p.images.map((im: any) => im.url).filter(Boolean)
            : ['https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg'];

          const totalStock = activeVariants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0);

          const descImgs = Array.isArray(p.descriptionImages)
            ? p.descriptionImages.map((im: any) => im?.url).filter(Boolean)
            : [];
          const descSections = Array.isArray(p.descriptionSections)
            ? p.descriptionSections.filter((s: any) => s && (s.title || s.body || s.imageUrl))
            : [];

          const mapped: ProductDetail = {
            id: p.id,
            name: p.name,
            slug: p.slug,
            subtitle: p.shortDescription || p.brand || 'Gymnation Authentic Nutrition',
            badge: p.badge || 'AUTHENTIC',
            category: p.category?.name || 'Supplements',
            description: p.description?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || p.shortDescription || '',
            descriptionImages: descImgs,
            descriptionSections: descSections,
            images: imgs,
            flavors: flavorsList,
            weights: weightsList,
            servingSize: `${p.weightGrams || 500}g`,
            rating: Number(p.rating ?? 0),
            reviewsCount: Number(p.reviewsCount ?? 0),
            stock: totalStock || 25,
            nutritionFacts: [
              { label: 'Net / Pack Weight', amount: weightsList[0]?.label || `${p.weightGrams || 500}g` },
              { label: 'HSN Code', amount: p.hsnCode || '21069099' },
              { label: 'GST Included', amount: `${p.gstRate ?? 18}%` },
            ],
            ingredients: p.ingredients || p.shortDescription || 'Lab-tested Gymnation formulation.',
            ingredientsImage: p.ingredientsImage?.url || null,
            usageInstructions: p.recommendedUse || 'Use as directed on the pack or consult your certified fitness coach.',
            brand: p.brand || 'Gymnation Nutrition',
            hsnCode: p.hsnCode || '21069099',
            gstRate: Number(p.gstRate ?? 18),
          };
          setProduct(mapped);
          setActiveImageIndex(0);
          if (Array.isArray(p.reviews)) {
            setReviewsList(p.reviews);
          }
          setSelectedWeightIndex(0);
          setSelectedFlavor(mapped.flavors[0]);
          setQuantity(1);
        }

        const listData = listRes.data?.data;
        if (active && Array.isArray(listData) && listData.length > 0) {
          const others = listData
            .filter((item: any) => item.slug !== slug)
            .slice(0, 5)
            .map((item: any) => ({
              id: item.id,
              name: item.name,
              slug: item.slug,
              pricePaise: item.variants?.[0]?.price ?? item.price,
              mrpPaise: item.variants?.[0]?.mrp ?? item.mrp ?? item.price,
              badge: item.badge || 'AUTHENTIC',
              category: item.category?.name || 'Supplements',
              image:
                item.images?.[0]?.url ||
                'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg',
              defaultVariantId: item.variants?.[0]?.id || `var_${item.id}`,
              defaultSku: item.variants?.[0]?.sku || item.sku,
              rating: Number(item.rating ?? 0),
              reviewsCount: Number(item.reviewsCount ?? 0),
            }));
          if (others.length > 0) setSuggestedProducts(others);
        } else if (active) {
          setSuggestedProducts([]);
        }
      } catch {
        if (active) setNotFoundError(true);
      } finally {
        if (active) setLoadingProduct(false);
      }
    };
    fetchLiveProduct();
    return () => {
      active = false;
    };
  }, [slug, syncTick]);

  if (loadingProduct) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 flex items-center justify-center p-12 font-mono text-xs uppercase tracking-widest text-zinc-500">
        LOADING PRODUCT DETAILS...
      </div>
    );
  }

  if (notFoundError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 flex flex-col items-center justify-center p-12 space-y-4 text-center">
        <h1 className="font-heading text-3xl font-bold uppercase text-zinc-900">PRODUCT NOT FOUND</h1>
        <p className="text-xs font-mono text-zinc-500">This product does not exist or is currently unavailable.</p>
        <Link href="/products" className="px-6 py-3 bg-[#F2B91D] text-black font-heading font-bold text-xs uppercase tracking-wider">
          BROWSE ALL PRODUCTS &rarr;
        </Link>
      </div>
    );
  }

  const currentWeight = product.weights[selectedWeightIndex] || product.weights[0];
  const discountPercent = Math.round(
    ((currentWeight.originalPrice - currentWeight.price) / currentWeight.originalPrice) * 100
  );

  const handleAddToCart = () => {
    addItem({
      id: currentWeight.variantId || `${product.id}-${selectedFlavor}-${currentWeight.label}`,
      productId: product.id,
      name: `${product.name} - ${currentWeight.label}`,
      variantLabel: `${selectedFlavor} • ${currentWeight.label}`,
      pricePaise: currentWeight.price * 100,
      image: product.images[0],
      qty: quantity,
      sku: currentWeight.sku || `${product.slug.toUpperCase()}-${selectedFlavor.slice(0, 3).toUpperCase()}`,
      weightGrams: currentWeight.weightGrams || (currentWeight.label.includes('10 LB') ? 4500 : 1000),
    });
    setIsDrawerOpen(true);
  };

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: product.id,
      productId: product.id,
      name: `${product.name} (${currentWeight.label})`,
      slug: product.slug,
      pricePaise: currentWeight.price * 100,
      mrpPaise: currentWeight.originalPrice * 100,
      image: product.images[0],
      category: product.category,
      badge: product.badge,
      defaultVariantId: currentWeight.variantId || `${product.id}-${selectedFlavor}-${currentWeight.label}`,
      defaultSku: currentWeight.sku || `${product.slug.toUpperCase()}-${selectedFlavor.slice(0, 3).toUpperCase()}`,
    });
  };

  return (
    <div className="bg-[#F8FAFC] text-zinc-900 min-h-screen pt-3 pb-24 md:pb-14">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Compact Breadcrumb Navigation */}
        <nav className="flex items-center space-x-2 text-xs font-sans text-zinc-500">
          <Link href="/" className="hover:text-[#B91C1C] transition-colors">Home</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-[#B91C1C] transition-colors">Products</Link>
          <span>/</span>
          <span className="text-[#B91C1C] truncate font-semibold">{product.name}</span>
        </nav>

        {/* 2-Column Product Configurator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Vertical Thumbnail Strip + Main Square Packshot */}
          <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3 items-start">
            {product.images.length > 1 && (
              <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[540px] w-full sm:w-20 shrink-0 pb-1 sm:pb-0">
                {product.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-white p-1 border-2 rounded-md flex items-center justify-center transition-all ${
                      activeImageIndex === idx
                        ? 'border-[#841716] shadow-md'
                        : 'border-zinc-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative aspect-square w-full max-h-[540px] bg-white border border-zinc-200 rounded-lg p-2 sm:p-4 shadow-sm flex items-center justify-center overflow-hidden group flex-1">
              {/* Packshot Image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.images[activeImageIndex] || product.images[0]}
                alt={`${product.name} - View ${activeImageIndex + 1}`}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 select-none"
              />

              {/* Prev / Next Arrows */}
              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-900 border border-zinc-200 shadow flex items-center justify-center font-bold text-lg transition-colors"
                    aria-label="Previous image"
                  >
                    &lsaquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImageIndex((prev) => (prev + 1) % product.images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-900 border border-zinc-200 shadow flex items-center justify-center font-bold text-lg transition-colors"
                    aria-label="Next image"
                  >
                    &rsaquo;
                  </button>
                </>
              )}

              {/* Consistent Font Badges */}
              {product.badge && (
                <div className="absolute top-3 left-3 bg-[#841716] text-white text-[11px] font-sans font-bold tracking-wide px-2.5 py-1 rounded uppercase shadow-sm">
                  {product.badge}
                </div>
              )}
              {discountPercent > 0 && (
                <div className="absolute top-3 right-3 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-sans font-bold px-2.5 py-1 rounded uppercase shadow-sm">
                  SAVE {discountPercent}%
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Title, Pricing, Flavor & Weight Selectors, CTAs */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-[34px] tracking-tight text-zinc-900 font-bold leading-snug">
                {product.name}
              </h1>
              <p className="text-zinc-600 text-sm font-sans mt-2 leading-relaxed">
                {product.subtitle}
              </p>

              {/* Rating & Clean Short Stock Pill */}
              {(() => {
                const activeStock = currentWeight?.stock ?? product.stock;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pb-4 border-b border-zinc-200 text-xs font-sans">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center text-amber-500 space-x-0.5">
                        {[...Array(5)].map((_, i) => (
                          <StarIcon key={i} className="w-4 h-4 fill-current" />
                        ))}
                        <span className="text-zinc-900 font-semibold ml-1.5">{product.rating}</span>
                      </div>
                      <span className="text-zinc-300">|</span>
                      <span className="text-zinc-600 font-medium">
                        {product.reviewsCount} Reviews
                      </span>
                    </div>

                    {activeStock > 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        {activeStock <= 10 ? `Only ${activeStock} left` : 'In Stock'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-red-50 border border-red-200 text-red-700 text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        Out of Stock
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Clean Naturaltein-Style Price Display */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3 flex-wrap">
                {currentWeight.originalPrice > currentWeight.price && (
                  <span className="text-lg font-sans text-zinc-400 line-through">
                    ₹{currentWeight.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                <span className="font-heading text-3xl sm:text-4xl font-bold text-[#841716] tracking-normal">
                  ₹{currentWeight.price.toLocaleString('en-IN')}
                </span>
                {discountPercent > 0 && (
                  <span className="text-sm font-sans font-semibold text-emerald-600">
                    You Save {discountPercent}%
                  </span>
                )}
              </div>
              <p className="text-xs font-sans text-zinc-500">
                Inclusive of all taxes
              </p>
            </div>

            {/* Naturaltein-Style Visual Quantity / Pack Cards */}
            <div className="space-y-2.5">
              <div className="text-xs sm:text-sm font-sans text-zinc-800 font-medium">
                Quantity: <strong className="text-zinc-900">1 Box ({currentWeight.label})</strong>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {product.weights.map((w, idx) => {
                  const saveAmt = Math.max(0, w.originalPrice - w.price);
                  const isSelected = selectedWeightIndex === idx;
                  return (
                    <button
                      key={w.label}
                      type="button"
                      onClick={() => setSelectedWeightIndex(idx)}
                      className={`p-3 bg-white rounded-lg text-center transition-all flex flex-col items-center justify-between space-y-1.5 border ${
                        isSelected
                          ? 'border-2 border-[#841716] shadow-md'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {/* Variant Product Thumbnail */}
                      <div className="w-14 h-14 flex items-center justify-center overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.images[0]}
                          alt={w.label}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="font-sans text-xs font-bold text-zinc-900 leading-tight">
                        {w.label}
                      </span>
                      <div className="text-[11px] font-sans text-zinc-700">
                        {w.originalPrice > w.price && (
                          <>
                            <span className="font-semibold">MRP : </span>
                            <span className="line-through text-zinc-400 mr-1">
                              ₹{w.originalPrice.toLocaleString('en-IN')}
                            </span>
                          </>
                        )}
                        <strong className="text-zinc-900">₹{w.price.toLocaleString('en-IN')}</strong>
                      </div>
                      {saveAmt > 0 && (
                        <div className="text-[11px] font-sans font-semibold text-[#B91C1C]">
                          You Save : ₹{saveAmt.toLocaleString('en-IN')}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flavor Selector */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-heading uppercase tracking-widest text-zinc-900/80">
                <span>Select Flavor:</span>
                <span className="text-[#B91C1C] font-bold">{selectedFlavor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.flavors.map((flavor) => (
                  <button
                    key={flavor}
                    onClick={() => setSelectedFlavor(flavor)}
                    className={`px-3.5 py-2 rounded-md text-xs font-heading tracking-wider uppercase border transition-all ${
                      selectedFlavor === flavor
                        ? 'border-[#841716] bg-[#F2B91D] text-zinc-950 font-bold shadow-xs'
                        : 'border-zinc-200 bg-white text-zinc-900/70 hover:border-zinc-400 hover:text-zinc-900 font-medium'
                    }`}
                  >
                    {flavor}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Stepper & Main CTAs */}
            <div ref={ctaRowRef} className="space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:gap-3 pt-2">
              {/* Row 1 on Mobile: Stepper + Wishlist */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                {/* Stepper */}
                <div className="flex-1 sm:w-36 flex items-center border border-zinc-200 bg-white rounded-md h-12 justify-between px-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="text-zinc-900/60 hover:text-zinc-900 text-lg font-mono font-medium w-8 text-center transition-colors"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="font-sans text-sm font-bold text-zinc-900 tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, currentWeight?.stock ?? product.stock), q + 1))}
                    className="text-zinc-900/60 hover:text-zinc-900 text-lg font-sans font-medium w-8 text-center transition-colors"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                {/* Wishlist Button on Mobile (paired next to Stepper) */}
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`sm:hidden h-12 w-12 shrink-0 rounded-md border flex items-center justify-center transition-all ${
                    isInWishlist(product.id)
                      ? 'bg-[#841716] border-[#841716] text-white shadow-md'
                      : 'bg-white border-zinc-200 text-zinc-900 hover:border-[#841716] hover:text-[#841716]'
                  }`}
                  title={isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                  aria-label="Wishlist"
                >
                  <HeartIcon className="w-5 h-5" filled={isInWishlist(product.id)} />
                </button>
              </div>

              {/* Add to Cart & Buy Now Buttons (Naturaltein Style) */}
              <div className="flex flex-1 gap-2.5 w-full">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 h-12 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans text-xs sm:text-sm uppercase tracking-wider font-bold flex items-center justify-center gap-2 transition-colors shadow-sm px-4"
                >
                  <CartIcon className="w-4 h-4 shrink-0" />
                  <span>ADD TO CART</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleAddToCart();
                    setIsDrawerOpen(false);
                    if (isAuthenticated) {
                      router.push('/checkout');
                    } else {
                      openAuthModal('login', () => router.push('/checkout'));
                    }
                  }}
                  className="flex-1 h-12 rounded-md bg-[#F2B91D] hover:bg-yellow-400 text-zinc-950 font-sans text-xs sm:text-sm uppercase tracking-wider font-bold flex items-center justify-center gap-2 transition-colors shadow-sm px-4"
                >
                  <span>BUY NOW &rarr;</span>
                </button>
              </div>

              {/* Wishlist Button on Desktop (inline at end of row) */}
              <button
                type="button"
                onClick={handleToggleWishlist}
                className={`hidden sm:flex h-12 w-12 shrink-0 rounded-md border items-center justify-center transition-all ${
                  isInWishlist(product.id)
                    ? 'bg-[#841716] border-[#841716] text-white shadow-md'
                    : 'bg-white border-zinc-200 text-zinc-900 hover:border-[#841716] hover:text-[#841716]'
                }`}
                title={isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                aria-label="Wishlist"
              >
                <HeartIcon className="w-5 h-5" filled={isInWishlist(product.id)} />
              </button>
            </div>

            {/* Authentic Trust Badges */}
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-zinc-200 text-center">
              <div className="p-2.5 bg-white border border-zinc-200 rounded-lg">
                <span className="block text-[#841716] font-heading text-xs font-bold uppercase">100% Genuine</span>
                <span className="text-[11px] text-zinc-500 font-sans">Authenticity QR Sealed</span>
              </div>
              <div className="p-2.5 bg-white border border-zinc-200 rounded-lg">
                <span className="block text-[#841716] font-heading text-xs font-bold uppercase">Lab Tested</span>
                <span className="text-[11px] text-zinc-500 font-sans">Certified Purity</span>
              </div>
              <div className="p-2.5 bg-white border border-zinc-200 rounded-lg">
                <span className="block text-[#841716] font-heading text-xs font-bold uppercase">Free Delivery</span>
                <span className="text-[11px] text-zinc-500 font-sans">Pan-India</span>
              </div>
            </div>
          </div>
        </div>

        {/* Naturaltein-Style Tabbed Section: Description (with A+ Images), Ingredients, Recommended Use, Reviews, Additional Info */}
        <div className="border border-zinc-200 bg-white rounded-lg overflow-hidden mt-6 shadow-sm">
          {/* Clean Horizontal Tab Bar */}
          <div className="flex border-b border-zinc-200 overflow-x-auto scrollbar-none bg-white px-2 sm:px-6">
            <button
              onClick={() => setActiveTab('desc')}
              className={`px-4 sm:px-6 py-4 font-sans text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                activeTab === 'desc'
                  ? 'border-b-2 border-[#B91C1C] text-zinc-900 font-bold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Description
            </button>
            <button
              onClick={() => setActiveTab('ingredients')}
              className={`px-4 sm:px-6 py-4 font-sans text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                activeTab === 'ingredients'
                  ? 'border-b-2 border-[#B91C1C] text-zinc-900 font-bold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Ingredients
            </button>
            <button
              onClick={() => setActiveTab('use')}
              className={`px-4 sm:px-6 py-4 font-sans text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                activeTab === 'use'
                  ? 'border-b-2 border-[#B91C1C] text-zinc-900 font-bold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Recommended Use
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 sm:px-6 py-4 font-sans text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                activeTab === 'reviews'
                  ? 'border-b-2 border-[#B91C1C] text-zinc-900 font-bold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Reviews ({product.reviewsCount})
            </button>
            <button
              onClick={() => setActiveTab('additional')}
              className={`px-4 sm:px-6 py-4 font-sans text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                activeTab === 'additional'
                  ? 'border-b-2 border-[#B91C1C] text-zinc-900 font-bold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Additional Information
            </button>
          </div>

          {/* Tab Body */}
          <div className="p-6 md:p-10 font-sans">
            {activeTab === 'desc' && (
              <div className="space-y-8">
                {/* 1920x700 Panoramic Description Header Banner(s) */}
                {product.descriptionImages && product.descriptionImages.length > 0 && (
                  <div className="space-y-4 w-full">
                    {product.descriptionImages.map((imgUrl, idx) => (
                      <div key={idx} className="w-full aspect-[1920/700] overflow-hidden border border-zinc-200 bg-white shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={`${product.name} Header Banner ${idx + 1}`}
                          className="w-full h-full object-cover block"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Alternating Naturaltein-Style Side Image + Text Sections */}
                {product.descriptionSections && product.descriptionSections.length > 0 && (
                  <div className="space-y-10 w-full">
                    {product.descriptionSections.map((sec, idx) => {
                      const imageFirst = idx % 2 === 0;
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center"
                        >
                          {sec.imageUrl && (
                            <div
                              className={`md:col-span-5 ${
                                imageFirst ? 'md:order-1' : 'md:order-2'
                              }`}
                            >
                              <div className="aspect-square w-full max-w-[380px] mx-auto overflow-hidden bg-white border border-zinc-100 flex items-center justify-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={sec.imageUrl}
                                  alt={sec.title || `${product.name} feature ${idx + 1}`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            </div>
                          )}

                          <div
                            className={`${sec.imageUrl ? 'md:col-span-7' : 'md:col-span-12'} space-y-3 ${
                              imageFirst ? 'md:order-2' : 'md:order-1'
                            }`}
                          >
                            {sec.title && (
                              <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
                                {sec.title}
                              </h3>
                            )}
                            {sec.body && (
                              <div className="text-zinc-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                                {sec.body}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {product.description && (
                  <div className="w-full space-y-2.5 pt-6 border-t border-zinc-200">
                    <h3 className="font-heading text-lg sm:text-xl uppercase tracking-tight text-[#841716] font-bold">
                      Product Overview &amp; Benefits
                    </h3>
                    <p className="text-zinc-700 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                      {product.description}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'ingredients' && (
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                  <h3 className="font-heading text-2xl font-bold text-[#B91C1C] uppercase tracking-wider">
                    Ingredients
                  </h3>
                  <p className="text-zinc-700 leading-relaxed text-sm sm:text-base max-w-2xl mx-auto">
                    {product.ingredients}
                  </p>
                </div>

                {product.ingredientsImage ? (
                  <div className="max-w-2xl mx-auto border border-zinc-200 bg-white p-2 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.ingredientsImage}
                      alt={`${product.name} Nutrition Information`}
                      className="w-full h-auto object-contain mx-auto"
                    />
                  </div>
                ) : (
                  <div className="max-w-2xl mx-auto bg-white border border-zinc-200 overflow-hidden shadow-sm">
                    <div className="bg-[#F2B91D] text-zinc-950 px-5 py-3">
                      <div className="font-heading text-xl font-extrabold uppercase tracking-wider">
                        NUTRITION INFORMATION
                      </div>
                      <div className="text-xs font-mono font-semibold">
                        Serving Size: {product.servingSize} &bull; Pack: {currentWeight.label}
                      </div>
                    </div>
                    <table className="w-full text-xs sm:text-sm font-sans">
                      <tbody>
                        {product.nutritionFacts.map((item, idx) => (
                          <tr key={idx} className="border-b border-zinc-200 hover:bg-[#F8FAFC]">
                            <td className="px-5 py-3 font-medium text-zinc-900">{item.label}</td>
                            <td className="px-5 py-3 text-right font-mono text-[#B91C1C] font-bold">{item.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'use' && (
              <div className="max-w-3xl space-y-4">
                <h3 className="font-heading text-2xl uppercase tracking-wider text-zinc-900 font-bold">
                  Recommended Use &amp; Dosage
                </h3>
                <div className="p-6 bg-[#F8FAFC] border border-zinc-200 text-zinc-700 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {product.usageInstructions}
                </div>
              </div>
            )}

            {activeTab === 'additional' && (
              <div className="max-w-2xl">
                <h3 className="font-heading text-xl uppercase tracking-wider text-zinc-900 font-bold mb-4">
                  Additional Information
                </h3>
                <table className="w-full text-xs sm:text-sm border border-zinc-200">
                  <tbody className="divide-y divide-zinc-200">
                    <tr className="bg-[#F8FAFC]">
                      <td className="p-3 font-semibold text-zinc-700 w-48">Brand</td>
                      <td className="p-3 text-zinc-900">{product.brand || 'Gymnation Nutrition'}</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-zinc-700">Category</td>
                      <td className="p-3 text-zinc-900">{product.category}</td>
                    </tr>
                    <tr className="bg-[#F8FAFC]">
                      <td className="p-3 font-semibold text-zinc-700">Selected Pack</td>
                      <td className="p-3 text-zinc-900">{currentWeight.label}</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-zinc-700">HSN Code</td>
                      <td className="p-3 font-mono text-zinc-900">{product.hsnCode || '21069099'}</td>
                    </tr>
                    <tr className="bg-[#F8FAFC]">
                      <td className="p-3 font-semibold text-zinc-700">GST Included</td>
                      <td className="p-3 text-zinc-900">{product.gstRate ?? 18}% (CGST/SGST Included)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="max-w-4xl space-y-6">
                <div className="flex items-center justify-between pb-6 border-b border-zinc-200">
                  <div>
                    <h3 className="font-heading text-2xl uppercase text-zinc-900 tracking-wide font-bold">
                      Member Verified Reviews
                    </h3>
                    <p className="text-xs text-zinc-900/50 font-mono">
                      {product.reviewsCount > 0
                        ? `Based on ${product.reviewsCount} customer review${product.reviewsCount > 1 ? 's' : ''}`
                        : 'Be the first member to review this product'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-heading text-3xl font-bold text-zinc-900">
                        {product.reviewsCount > 0 ? product.rating.toFixed(1) : '0.0'}
                      </span>
                      <StarIcon className="w-6 h-6 text-emerald-500 fill-emerald-500" />
                    </div>
                    <div className="flex text-emerald-500 justify-end mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= Math.round(product.rating) ? 'fill-emerald-500 text-emerald-500' : 'text-zinc-900/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Write a Review Form (Single comment box using logged-in customer DB name) */}
                {customer ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setReviewFeedback(null);
                      try {
                        setSubmittingReview(true);
                        const res = await apiClient.post(`/products/${slug}/reviews`, {
                          rating: reviewRating,
                          comment: reviewComment.trim(),
                        });
                        if (res.data?.success && res.data.data) {
                          const { review, avgRating, reviewsCount } = res.data.data;
                          setReviewsList((prev) => [review, ...prev]);
                          setProduct((prev) => ({
                            ...prev,
                            rating: avgRating,
                            reviewsCount,
                          }));
                          setReviewComment('');
                          setReviewRating(5);
                          setReviewFeedback({ type: 'success', message: 'Thank you! Your review has been published.' });
                        }
                      } catch (err: any) {
                        setReviewFeedback({
                          type: 'error',
                          message: err.response?.data?.message || 'Failed to submit review.',
                        });
                      } finally {
                        setSubmittingReview(false);
                      }
                    }}
                    className="p-5 bg-[#F8FAFC] border border-zinc-200 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="font-heading text-lg uppercase text-[#B91C1C] font-bold tracking-wider">
                          Write a Review
                        </h4>
                        <p className="text-[11px] font-mono text-zinc-900/50">
                          Posting as <strong className="text-zinc-900">{customer.name}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-zinc-900/50 uppercase mr-1">Your Rating:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="p-0.5 hover:scale-110 transition-transform"
                            aria-label={`Rate ${star} stars`}
                          >
                            <StarIcon
                              className={`w-5 h-5 ${
                                star <= reviewRating ? 'text-emerald-500 fill-emerald-500' : 'text-zinc-900/25'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-mono font-bold text-emerald-400 ml-1">{reviewRating}/5</span>
                      </div>
                    </div>

                    <textarea
                      required
                      minLength={3}
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="WRITE YOUR REVIEW..."
                      className="w-full bg-[#141212] border border-zinc-200 px-3 py-2.5 text-xs font-mono text-zinc-900 focus:outline-none focus:border-[#B91C1C]"
                    />

                    {reviewFeedback && (
                      <div
                        className={`p-2.5 text-xs font-mono border ${
                          reviewFeedback.type === 'success'
                            ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300'
                            : 'bg-red-950/50 border-red-700 text-red-300'
                        }`}
                      >
                        {reviewFeedback.message}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-heading font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
                    >
                      {submittingReview ? 'SUBMITTING...' : 'SUBMIT REVIEW →'}
                    </button>
                  </form>
                ) : (
                  <div className="p-5 bg-[#F8FAFC] border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs font-mono text-zinc-900/70">
                      LOGIN WITH YOUR ACCOUNT TO POST A REVIEW ON THIS PRODUCT.
                    </div>
                    <Link
                      href="/login"
                      className="px-5 py-2.5 bg-[#F2B91D] text-black font-heading font-bold text-xs uppercase tracking-wider hover:bg-yellow-400 transition-colors shrink-0 text-center"
                    >
                      LOGIN TO REVIEW →
                    </Link>
                  </div>
                )}

                {/* Live Reviews List */}
                <div className="space-y-4">
                  {reviewsList.length === 0 ? (
                    <div className="p-6 bg-[#F8FAFC] border border-zinc-200 text-center text-xs font-mono text-zinc-900/50">
                      NO REVIEWS YET FOR THIS PRODUCT. SUBMIT YOUR REVIEW ABOVE!
                    </div>
                  ) : (
                    reviewsList.map((rev: any) => (
                      <div key={rev.id} className="p-4 bg-[#F8FAFC] border border-zinc-200">
                        <div className="flex justify-between items-center mb-1 gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-heading uppercase tracking-wider text-sm font-bold text-zinc-900">
                              {rev.customer?.name || 'Customer'}
                            </span>
                            {rev.isVerified && (
                              <span className="text-[10px] font-mono uppercase bg-emerald-950/60 border border-emerald-700 text-emerald-400 px-1.5 py-0.5">
                                ✓ Verified Buyer
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-zinc-900/40 shrink-0">
                            {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mb-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <StarIcon
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'text-emerald-500 fill-emerald-500' : 'text-zinc-900/20'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-zinc-900/70 font-sans leading-relaxed">{rev.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Suggested Performance Stacks (5 Products in 1 row on Desktop) */}
        <section className="space-y-5 pt-6 border-t border-zinc-200">
          <div>
            <span className="text-xs font-sans font-bold uppercase text-[#841716] tracking-wider block">
              COMPATIBLE PERFORMANCE STACKS
            </span>
            <h3 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 mt-1">
              Suggested Products
            </h3>
          </div>

          {/* 5 in 1 row on desktop (lg:grid-cols-5) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {suggestedProducts.map((prod) => {
              const discount = Math.round(
                ((prod.mrpPaise - prod.pricePaise) / prod.mrpPaise) * 100
              );
              const inWishlist = isInWishlist(prod.id);

              return (
                <div
                  key={prod.id}
                  className="bg-white border border-zinc-200 hover:border-[#841716] rounded-lg transition-all flex flex-col justify-between group shadow-sm hover:shadow-md overflow-hidden"
                >
                  {/* Clean Studio White Packshot with Badges & Wishlist Button */}
                  <div className="relative aspect-square bg-white p-3.5 flex items-center justify-center overflow-hidden">
                    <Link
                      href={`/products/${prod.slug}`}
                      className="w-full h-full flex items-center justify-center"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    {/* Left Category / Status Badge */}
                    {prod.badge && (
                      <div className="absolute top-2 left-2 bg-[#841716] text-white font-sans text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide shadow-sm z-10 pointer-events-none">
                        {prod.badge}
                      </div>
                    )}

                    {/* Right Discount Badge & Add To Wishlist Icon */}
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                      {discount > 0 && (
                        <span className="bg-white border border-zinc-200 text-zinc-900 font-sans text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                          -{discount}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleWishlist({
                            id: prod.id,
                            productId: prod.id,
                            name: prod.name,
                            slug: prod.slug,
                            pricePaise: prod.pricePaise,
                            mrpPaise: prod.mrpPaise,
                            image: prod.image,
                            category: prod.category,
                            badge: prod.badge,
                            defaultVariantId: prod.defaultVariantId,
                            defaultSku: prod.defaultSku,
                          });
                        }}
                        className={`p-1.5 rounded-full border transition-all cursor-pointer ${
                          inWishlist
                            ? 'bg-[#841716] border-[#841716] text-white shadow-md'
                            : 'bg-white/95 border-zinc-200 text-zinc-600 hover:border-[#841716] hover:text-[#841716]'
                        }`}
                        title={inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                        aria-label="Add to Wishlist"
                      >
                        <HeartIcon className="w-3.5 h-3.5" filled={inWishlist} />
                      </button>
                    </div>
                  </div>

                  {/* Card Info & Quick Actions */}
                  <div className="p-3.5 flex flex-col flex-1 justify-between space-y-2.5">
                    <div>
                      <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block mb-1 font-semibold">
                        {prod.category}
                      </span>
                      <Link
                        href={`/products/${prod.slug}`}
                        className="font-sans font-semibold text-xs text-zinc-900 hover:text-[#841716] transition-colors line-clamp-2 leading-snug block"
                      >
                        {prod.name}
                      </Link>

                      {/* Stars */}
                      <div className="flex items-center gap-1 pt-1.5">
                        <div className="flex text-[#B91C1C]">
                          {[...Array(5)].map((_, s) => (
                            <StarIcon key={s} className="w-2.5 h-2.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">({prod.rating})</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-zinc-200 space-y-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-heading text-base sm:text-lg font-bold text-[#841716]">
                          ₹{(prod.pricePaise / 100).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] text-zinc-500 line-through font-mono">
                          ₹{(prod.mrpPaise / 100).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          addItem({
                            id: prod.defaultVariantId,
                            productId: prod.id,
                            name: prod.name,
                            variantLabel: prod.category,
                            pricePaise: prod.pricePaise,
                            image: prod.image,
                            qty: 1,
                            sku: prod.defaultSku,
                            weightGrams: 1000,
                          });
                          setIsDrawerOpen(true);
                        }}
                        className="w-full py-2 rounded-md bg-transparent border border-[#841716] text-[#841716] hover:bg-[#841716] hover:text-white font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-[0.98]"
                      >
                        <CartIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>ADD TO CART</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Explore More Supplements Banner */}
        <div className="border border-zinc-200 rounded-lg bg-gradient-to-r from-white via-[#841716]/[0.04] to-white p-8 sm:p-10 text-center space-y-3 shadow-sm">
          <div className="text-xs font-sans uppercase tracking-wider text-[#841716] font-bold">
            LOOKING FOR OTHER STACKS?
          </div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            Explore Full Gymnation Performance Line
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 max-w-xl mx-auto">
            Browse our full catalog of Protein Isolate, Micronized Creatine, Herbal Blends, and performance essentials.
          </p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block px-8 py-3 rounded-md bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
            >
              VIEW ALL SUPPLEMENTS &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Design #4: Sticky Mobile Bottom ADD TO CART Bar */}
      <div
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 shadow-[0_-6px_24px_rgba(15,23,42,0.1)] px-3 py-2.5 transition-all duration-300 ${
          showStickyBar ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5 max-w-lg mx-auto">
          {/* Left: Product Thumbnail, Price & Variant */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-md border border-zinc-200 bg-white p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="font-heading text-base font-bold text-[#841716] leading-none">
                  ₹{currentWeight.price.toLocaleString('en-IN')}
                </span>
                {currentWeight.originalPrice > currentWeight.price && (
                  <span className="text-[11px] text-zinc-400 line-through font-mono">
                    ₹{currentWeight.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-600 font-medium truncate mt-0.5">
                {selectedFlavor} • {currentWeight.label}
              </p>
            </div>
          </div>

          {/* Right: Compact Qty Stepper & ADD TO CART CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center border border-zinc-200 bg-zinc-50 rounded-md h-10 px-1.5 gap-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-6 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 font-bold text-sm"
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="font-sans text-xs font-bold text-zinc-900 w-4 text-center tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentWeight?.stock ?? product.stock), q + 1))}
                className="w-6 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 font-bold text-sm"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="h-10 px-3.5 rounded-md bg-[#841716] hover:bg-[#6B1211] active:scale-[0.98] text-white font-sans text-xs uppercase tracking-wider font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <CartIcon className="w-3.5 h-3.5 shrink-0" />
              <span>ADD TO CART</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
