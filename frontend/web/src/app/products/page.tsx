'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { CartIcon, FilterIcon, SearchIcon, HeartIcon, CloseIcon, CheckIcon, StarIcon } from '../../components/common/Icons';
import { PageHeaderBanner } from '../../components/common/PageHeaderBanner';
import { apiClient } from '../../lib/api';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  pricePaise: number;
  mrpPaise: number;
  badge?: string;
  category: string;
  form: 'POWDER' | 'GEAR' | 'LIQUID';
  inStock: boolean;
  image: string;
  defaultVariantId: string;
  defaultSku: string;
  rating?: number;
  reviewsCount?: number;
}

const FALLBACK_PRODUCTS: ProductItem[] = [
  {
    id: 'prod_mens_health',
    name: "Men's Health Product",
    slug: 'mens-health-product',
    pricePaise: 149900,
    mrpPaise: 179900,
    badge: 'NEW',
    category: "MEN'S HEALTH",
    form: 'POWDER',
    inStock: true,
    image: 'https://res.cloudinary.com/m33yhv80/image/upload/v1796280171/gymnation/products/mens_health_product.jpg',
    defaultVariantId: 'var_mh_200',
    defaultSku: 'GN-MH-200G-NW125',
  },
  {
    id: 'prod_protein_2350',
    name: 'Protein (2.350 kg)',
    slug: 'protein-2350gm',
    pricePaise: 499900,
    mrpPaise: 599900,
    badge: 'BESTSELLER',
    category: 'SUPPLEMENTS',
    form: 'POWDER',
    inStock: true,
    image: 'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg',
    defaultVariantId: 'var_prot_2350',
    defaultSku: 'GN-SUP-PROT-2350G-STD',
  },
  {
    id: 'prod_ewa_600',
    name: 'EWA (600gm)',
    slug: 'ewa-600gm',
    pricePaise: 199900,
    mrpPaise: 249900,
    badge: 'NEW',
    category: 'SUPPLEMENTS',
    form: 'POWDER',
    inStock: true,
    image: 'https://res.cloudinary.com/m33yhv80/image/upload/v1796280178/gymnation/products/ewa_600gm.jpg',
    defaultVariantId: 'var_ewa_600',
    defaultSku: 'GN-SUP-EWA-600G-STD',
  },
];

const DEFAULT_CATEGORIES = ['ALL', "MEN'S HEALTH", 'SUPPLEMENTS'];

const PRICE_RANGES = [
  { id: 'ALL', label: 'All Prices' },
  { id: 'UNDER_1000', label: 'Under ₹1,000' },
  { id: '1000_2500', label: '₹1,000 – ₹2,500' },
  { id: '2500_5000', label: '₹2,500 – ₹5,000' },
  { id: 'ABOVE_5000', label: 'Above ₹5,000' },
] as const;

const SUPPLEMENT_FORMS = [
  { id: 'ALL', label: 'All Forms' },
  { id: 'POWDER', label: 'Nutrition Powders' },
  { id: 'GEAR', label: 'Gym Gear & Shakers' },
] as const;

export default function ProductsPage() {
  const { addItem } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [categoriesList, setCategoriesList] = useState<string[]>(['ALL']);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          apiClient.get('/products?limit=100'),
          apiClient.get('/categories'),
        ]);
        const apiProducts = prodRes.data?.data;
        if (Array.isArray(apiProducts)) {
          const mapped: ProductItem[] = apiProducts.map((p: any) => {
            const catName = (p.category?.name || 'SUPPLEMENTS').toUpperCase();
            const hasStock = Array.isArray(p.variants) && p.variants.length > 0
              ? p.variants.some((v: any) => v.isActive && v.stock > 0)
              : true;
            const firstVariant = p.variants?.[0];
            return {
              id: p.id,
              name: p.name,
              slug: p.slug,
              pricePaise: firstVariant?.price ?? p.price,
              mrpPaise: firstVariant?.mrp ?? p.mrp ?? Math.round(p.price * 1.2),
              badge: p.badge || 'AUTHENTIC',
              category: catName,
              form: catName.includes('APPAREL') || catName.includes('ACCESSOR') ? 'GEAR' : 'POWDER',
              inStock: hasStock,
              image: p.images?.[0]?.url || 'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg',
              defaultVariantId: firstVariant?.id || `var_${p.id}`,
              defaultSku: firstVariant?.sku || p.sku || 'GN-SKU',
              rating: Number(p.rating ?? 0),
              reviewsCount: Number(p.reviewsCount ?? 0),
            };
          });
          setProducts(mapped);
        } else {
          setProducts([]);
        }
        const apiCats = catRes.data?.data;
        if (Array.isArray(apiCats) && apiCats.length > 0) {
          const names = ['ALL', ...apiCats.map((c: any) => String(c.name).toUpperCase())];
          setCategoriesList(Array.from(new Set(names)));
        }
      } catch {
        setProducts([]);
      } finally {
        setCatalogLoaded(true);
      }
    };
    fetchCatalog();
  }, []);

  // Filter state
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [selectedPriceRange, setSelectedPriceRange] = useState<string>('ALL');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [selectedForm, setSelectedForm] = useState<string>('ALL');
  const [minRating, setMinRating] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('FEATURED');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCat !== 'ALL') count++;
    if (selectedPriceRange !== 'ALL') count++;
    if (inStockOnly) count++;
    if (selectedForm !== 'ALL') count++;
    if (minRating > 0) count++;
    if (search.trim() !== '') count++;
    return count;
  }, [selectedCat, selectedPriceRange, inStockOnly, selectedForm, minRating, search]);

  const resetAllFilters = () => {
    setSelectedCat('ALL');
    setSelectedPriceRange('ALL');
    setInStockOnly(false);
    setSelectedForm('ALL');
    setMinRating(0);
    setSearch('');
  };

  // Category counts based on overall products
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: products.length };
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Filtered & sorted products
  const filtered = useMemo(() => {
    return products.filter((p) => {
      // Category filter
      if (selectedCat !== 'ALL' && p.category !== selectedCat) return false;

      // Price filter
      const priceRupees = p.pricePaise / 100;
      if (selectedPriceRange === 'UNDER_1000' && priceRupees >= 1000) return false;
      if (selectedPriceRange === '1000_2500' && (priceRupees < 1000 || priceRupees > 2500)) return false;
      if (selectedPriceRange === '2500_5000' && (priceRupees < 2500 || priceRupees > 5000)) return false;
      if (selectedPriceRange === 'ABOVE_5000' && priceRupees <= 5000) return false;

      // In stock filter
      if (inStockOnly && !p.inStock) return false;

      // Form filter
      if (selectedForm !== 'ALL' && p.form !== selectedForm) return false;

      // Customer rating filter
      if (minRating > 0 && (p.rating ?? 0) < minRating) return false;

      // Search keyword filter
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(query);
        const matchesCat = p.category.toLowerCase().includes(query);
        const matchesBadge = p.badge?.toLowerCase().includes(query);
        if (!matchesName && !matchesCat && !matchesBadge) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'PRICE_LOW') return a.pricePaise - b.pricePaise;
      if (sortBy === 'PRICE_HIGH') return b.pricePaise - a.pricePaise;
      if (sortBy === 'DISCOUNT') {
        const discA = (a.mrpPaise - a.pricePaise) / a.mrpPaise;
        const discB = (b.mrpPaise - b.pricePaise) / b.mrpPaise;
        return discB - discA;
      }
      return 0;
    });
  }, [products, selectedCat, selectedPriceRange, inStockOnly, selectedForm, minRating, search, sortBy]);

  // Filter sidebar contents (reusable for both desktop sidebar and mobile offcanvas drawer)
  const FilterControls = () => (
    <div className="space-y-6 text-xs font-mono">
      {/* Category Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between pb-1 border-b border-gn-border/70">
          <span className="font-heading font-bold text-sm uppercase tracking-wider text-gn-ivory">
            CATEGORY
          </span>
          {selectedCat !== 'ALL' && (
            <button
              onClick={() => setSelectedCat('ALL')}
              className="text-[10px] text-gn-gold hover:underline uppercase"
            >
              Reset
            </button>
          )}
        </div>
        <div className="space-y-1">
          {categoriesList.map((cat) => {
            const isSelected = selectedCat === cat;
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`w-full flex items-center justify-between py-1.5 px-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-gn-maroon text-white font-bold'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-3 h-3 border flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-white bg-white text-gn-maroon' : 'border-zinc-600 bg-gn-black'
                    }`}
                  >
                    {isSelected && <CheckIcon className="w-2.5 h-2.5 text-gn-maroon" />}
                  </div>
                  <span className="uppercase tracking-wide">{cat}</span>
                </div>
                <span className={`text-[10px] ${isSelected ? 'text-zinc-900/80' : 'text-zinc-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range Section */}
      <div className="space-y-2.5 pt-4 border-t border-gn-border/70">
        <div className="flex items-center justify-between pb-1 border-b border-gn-border/70">
          <span className="font-heading font-bold text-sm uppercase tracking-wider text-gn-ivory">
            PRICE RANGE
          </span>
          {selectedPriceRange !== 'ALL' && (
            <button
              onClick={() => setSelectedPriceRange('ALL')}
              className="text-[10px] text-gn-gold hover:underline uppercase"
            >
              Reset
            </button>
          )}
        </div>
        <div className="space-y-1">
          {PRICE_RANGES.map((pr) => {
            const isSelected = selectedPriceRange === pr.id;
            return (
              <button
                key={pr.id}
                onClick={() => setSelectedPriceRange(pr.id)}
                className={`w-full flex items-center justify-between py-1.5 px-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-gn-gold/15 text-gn-gold font-bold border-l-2 border-gn-gold'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-3 h-3 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-gn-gold bg-gn-gold' : 'border-zinc-600 bg-gn-black'
                    }`}
                  >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-gn-black" />}
                  </div>
                  <span className="tracking-wide">{pr.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Rating Filter */}
      <div className="space-y-2.5 pt-4 border-t border-gn-border/70">
        <div className="flex items-center justify-between pb-1 border-b border-gn-border/70">
          <span className="font-heading font-bold text-sm uppercase tracking-wider text-gn-ivory">
            CUSTOMER RATING
          </span>
          {minRating > 0 && (
            <button
              onClick={() => setMinRating(0)}
              className="text-[10px] text-gn-gold hover:underline uppercase"
            >
              Reset
            </button>
          )}
        </div>
        <div className="space-y-1">
          {[
            { value: 4, label: '4 & Above' },
            { value: 3, label: '3 & Above' },
            { value: 2, label: '2 & Above' },
          ].map((opt) => {
            const isSelected = minRating === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setMinRating(isSelected ? 0 : opt.value)}
                className={`w-full flex items-center justify-between py-1.5 px-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-gn-gold/15 text-gn-gold font-bold border-l-2 border-gn-gold'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <StarIcon className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500 shrink-0" />
                  <span className="tracking-wide">{opt.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability / In Stock Section */}
      <div className="space-y-2.5 pt-4 border-t border-gn-border/70">
        <div className="pb-1 border-b border-gn-border/70">
          <span className="font-heading font-bold text-sm uppercase tracking-wider text-gn-ivory">
            AVAILABILITY
          </span>
        </div>
        <label className="flex items-center gap-2.5 py-2 px-2.5 bg-gn-black border border-gn-border cursor-pointer hover:border-gn-gold/50 transition-colors">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[#F2B91D] w-4 h-4 cursor-pointer"
          />
          <span className="uppercase text-zinc-700 font-medium">In Stock Only</span>
        </label>
      </div>

      {/* Supplement Form Section */}
      <div className="space-y-2.5 pt-4 border-t border-gn-border/70">
        <div className="flex items-center justify-between pb-1 border-b border-gn-border/70">
          <span className="font-heading font-bold text-sm uppercase tracking-wider text-gn-ivory">
            SUPPLEMENT FORM
          </span>
          {selectedForm !== 'ALL' && (
            <button
              onClick={() => setSelectedForm('ALL')}
              className="text-[10px] text-gn-gold hover:underline uppercase"
            >
              Reset
            </button>
          )}
        </div>
        <div className="space-y-1">
          {SUPPLEMENT_FORMS.map((form) => {
            const isSelected = selectedForm === form.id;
            return (
              <button
                key={form.id}
                onClick={() => setSelectedForm(form.id)}
                className={`w-full flex items-center justify-between py-1.5 px-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-gn-surface text-zinc-900 font-bold border border-gn-gold'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 border border-transparent'
                }`}
              >
                <span className="tracking-wide uppercase">{form.label}</span>
                {isSelected && <CheckIcon className="w-3.5 h-3.5 text-gn-gold" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gn-black text-gn-ivory">
      {/* Cinematic Subpage Header Banner */}
      <PageHeaderBanner
        title="OUR PERFORMANCE"
        accentWord="Supplements"
        eyebrow="AUTHORIZED LAB-TESTED NUTRITION • BHATAR, SURAT"
        subtitle="100% Genuine 10 LB Whey Isolate Mega Tubs, 200 Mesh Micronized Creatine, and high-potency sports nutrition with direct Surat store pickup and same-day delivery."
        bgImage="/why_us_header.jpg"
        breadcrumbLabel="Products"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">

        {/* Top Filter Bar (Search, Mobile Drawer Trigger, Sort & Active Chips) */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gn-surface border border-gn-border p-3 sm:p-4">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="SEARCH SUPPLEMENTS, CREATINE, PROTEIN..."
                className="w-full bg-gn-black border border-gn-border pl-9 pr-8 py-2.5 text-xs text-gn-ivory placeholder-zinc-400 focus:outline-none focus:border-gn-gold uppercase font-mono tracking-wide"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900"
                  aria-label="Clear search"
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Filter Trigger Button (< lg) */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-gn-black hover:bg-gn-surface border border-gn-border hover:border-gn-gold text-gn-ivory text-xs font-mono uppercase tracking-wider transition-colors"
                aria-label="Open filter menu"
              >
                <FilterIcon className="w-4 h-4 text-gn-gold" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-gn-gold text-gn-black font-bold text-[10px] flex items-center justify-center ml-0.5">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              {/* Sort Selector */}
              <div className="flex-1 sm:flex-none">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2.5 text-xs text-gn-ivory font-mono uppercase focus:outline-none focus:border-gn-gold cursor-pointer"
                >
                  <option value="FEATURED">SORT: FEATURED</option>
                  <option value="PRICE_LOW">PRICE: LOW TO HIGH</option>
                  <option value="PRICE_HIGH">PRICE: HIGH TO LOW</option>
                  <option value="DISCOUNT">BIGGEST DISCOUNT</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filter Pills Bar */}
          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
              <span className="text-zinc-500 uppercase tracking-wider text-[10px]">Active Filters:</span>

              {selectedCat !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Category: <strong className="text-gn-gold">{selectedCat}</strong>
                  <button onClick={() => setSelectedCat('ALL')} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedPriceRange !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Price: <strong className="text-gn-gold">{PRICE_RANGES.find((p) => p.id === selectedPriceRange)?.label}</strong>
                  <button onClick={() => setSelectedPriceRange('ALL')} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              {inStockOnly && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Status: <strong className="text-emerald-400">In Stock Only</strong>
                  <button onClick={() => setInStockOnly(false)} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedForm !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Form: <strong className="text-gn-gold">{selectedForm}</strong>
                  <button onClick={() => setSelectedForm('ALL')} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              {minRating > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Rating: <strong className="text-emerald-400">{minRating}★ &amp; Above</strong>
                  <button onClick={() => setMinRating(0)} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              {search.trim() && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gn-surface border border-gn-border text-zinc-900 uppercase">
                  Search: <strong className="text-gn-gold">&quot;{search}&quot;</strong>
                  <button onClick={() => setSearch('')} className="hover:text-red-400">
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              )}

              <button
                onClick={resetAllFilters}
                className="text-gn-gold hover:underline uppercase text-[10px] ml-1"
              >
                Reset All ({activeFiltersCount})
              </button>
            </div>
          )}
        </div>

        {/* Main Content Layout: Left Sidebar + Right Products Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Desktop Left Filtering Pane (Visible only on lg+) */}
          <aside className="hidden lg:block w-72 shrink-0 sticky top-24 bg-gn-surface border border-gn-border p-5 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-gn-border">
              <div className="flex items-center gap-2">
                <FilterIcon className="w-4 h-4 text-gn-gold" />
                <h3 className="font-heading font-bold text-base uppercase tracking-wider text-gn-ivory">
                  FILTER CATALOG
                </h3>
              </div>
              {activeFiltersCount > 0 && (
                <button
                  onClick={resetAllFilters}
                  className="text-[10px] font-mono text-zinc-500 hover:text-gn-gold uppercase underline"
                >
                  Clear All
                </button>
              )}
            </div>

            <FilterControls />
          </aside>

          {/* Right Column: Products Catalog */}
          <main className="flex-1 w-full space-y-6">
            {/* Header info bar */}
            <div className="flex items-center justify-between text-xs font-mono text-zinc-500 pb-2 border-b border-gn-border/50">
              <div>
                SHOWING <strong className="text-zinc-900">{filtered.length}</strong> OF{' '}
                <strong className="text-zinc-900">{products.length}</strong> SUPPLEMENTS
              </div>
              <div className="hidden sm:block text-[11px] text-zinc-500 uppercase">
                100% Genuine Importer Hologram Guaranteed
              </div>
            </div>

            {/* Empty State */}
            {!catalogLoaded ? (
              <div className="p-16 text-center bg-gn-surface border border-gn-border font-mono text-xs text-zinc-500 uppercase">
                LOADING LIVE PRODUCTS...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center bg-gn-surface border border-gn-border space-y-4">
                <FilterIcon className="w-10 h-10 text-zinc-600 mx-auto" />
                <h4 className="font-heading text-xl font-bold uppercase text-zinc-900">
                  No Supplements Found
                </h4>
                <p className="text-xs font-mono text-zinc-500 max-w-md mx-auto">
                  We couldn&apos;t find any supplements matching your selected category, price, or stock filters.
                </p>
                <button
                  onClick={resetAllFilters}
                  className="px-6 py-2.5 bg-gn-gold hover:bg-yellow-400 text-gn-black font-mono font-bold text-xs uppercase tracking-wider transition-colors shadow-lg"
                >
                  RESET ALL FILTERS
                </button>
              </div>
            ) : (
              /* Products Grid (1 col on mobile, 2 on tablet, 3 on desktop with sidebar) */
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-6">
                {filtered.map((prod) => {
                  const discountPercent = Math.round(
                    ((prod.mrpPaise - prod.pricePaise) / prod.mrpPaise) * 100
                  );

                  return (
                    <div
                      key={prod.id}
                      className="bg-gn-surface border border-gn-border group hover:border-gn-gold transition-colors flex flex-col justify-between"
                    >
                      {/* Packshot Image with White Studio Backdrop */}
                      <div className="relative aspect-square overflow-hidden bg-white p-2 sm:p-4 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Top Badges */}
                        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1 items-start">
                          {prod.badge && (
                            <div className="bg-gn-maroon text-white font-mono text-[8px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 uppercase tracking-wider">
                              {prod.badge}
                            </div>
                          )}
                          {!prod.inStock && (
                            <div className="bg-zinc-800 text-zinc-700 font-mono text-[8px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 uppercase tracking-wider">
                              OUT OF STOCK
                            </div>
                          )}
                        </div>

                        {/* Discount & Wishlist Buttons */}
                        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex items-center gap-1 sm:gap-1.5">
                          <div className="bg-gn-black border border-gn-border text-gn-gold font-mono text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5">
                            -{discountPercent}%
                          </div>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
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
                            className={`p-1 sm:p-1.5 border transition-all ${
                              isInWishlist(prod.id)
                                ? 'bg-red-600 border-red-500 text-white shadow-md'
                                : 'bg-black/75 hover:bg-black border-zinc-200 text-white hover:text-red-400'
                            }`}
                            title={isInWishlist(prod.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                            aria-label="Wishlist"
                          >
                            <HeartIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" filled={isInWishlist(prod.id)} />
                          </button>
                        </div>
                        {(prod.reviewsCount ?? 0) > 0 && (
                          <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 bg-white/95 backdrop-blur-sm border border-zinc-200 px-1.5 sm:px-2 py-0.5 flex items-center gap-1 shadow-sm">
                            <span className="font-mono font-bold text-[10px] sm:text-xs text-zinc-900">
                              {(prod.rating ?? 0).toFixed(1)}
                            </span>
                            <StarIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 fill-emerald-600" />
                            <span className="text-[9px] sm:text-[10px] font-mono text-zinc-500 border-l border-zinc-300 pl-1">
                              {prod.reviewsCount}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="p-2.5 sm:p-5 space-y-2 sm:space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono uppercase text-zinc-500 font-medium tracking-wider">
                            <span className="truncate">{prod.category}</span>
                            <span className="hidden sm:inline">{prod.form}</span>
                          </div>
                          <Link
                            href={`/products/${prod.slug}`}
                            className="font-heading font-bold text-sm sm:text-lg text-gn-ivory hover:text-gn-gold transition-colors uppercase tracking-wide line-clamp-2 block mt-0.5 sm:mt-1"
                          >
                            {prod.name}
                          </Link>
                        </div>

                        <div className="space-y-2 sm:space-y-3 pt-2 border-t border-gn-border/50">
                          <div className="flex items-baseline gap-1.5 sm:gap-2">
                            <span className="font-heading font-bold text-lg sm:text-2xl text-gn-gold">
                              ₹{(prod.pricePaise / 100).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] sm:text-xs font-mono font-medium text-zinc-500 line-through">
                              ₹{(prod.mrpPaise / 100).toLocaleString('en-IN')}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                            <Link
                              href={`/products/${prod.slug}`}
                              className="py-2 sm:py-2.5 bg-gn-black hover:bg-gn-surface border border-gn-border hover:border-gn-gold text-gn-ivory font-sans font-semibold text-[10px] sm:text-xs uppercase tracking-wider text-center transition-colors"
                            >
                              DETAILS
                            </Link>
                            <button
                              disabled={!prod.inStock}
                              onClick={() =>
                                addItem({
                                  id: prod.defaultVariantId,
                                  productId: prod.id,
                                  name: prod.name,
                                  variantLabel: 'Standard Tub',
                                  pricePaise: prod.pricePaise,
                                  image: prod.image,
                                  qty: 1,
                                  sku: prod.defaultSku,
                                })
                              }
                              className={`py-2 sm:py-2.5 font-sans font-semibold text-[10px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1 sm:gap-1.5 transition-colors shadow-md ${
                                prod.inStock
                                  ? 'bg-gn-maroon hover:bg-gn-maroon/80 text-white'
                                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
                              }`}
                            >
                              <CartIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                              <span>{prod.inStock ? '+ ADD' : 'SOLDOUT'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Off-Canvas Filter Drawer (< lg) */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            aria-hidden="true"
          />

          {/* Slide-out Drawer Panel */}
          <div className="relative w-full max-w-xs sm:max-w-sm h-full bg-gn-surface border-r border-gn-border shadow-2xl flex flex-col z-10 animate-slideRight">
            
            {/* Drawer Header */}
            <div className="p-4 bg-gn-black border-b border-gn-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FilterIcon className="w-4 h-4 text-gn-gold" />
                <h3 className="font-heading font-bold text-base uppercase tracking-wider text-gn-ivory">
                  FILTER SUPPLEMENTS
                </h3>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
                aria-label="Close filters"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Filter Options */}
            <div className="p-5 overflow-y-auto flex-1 space-y-6">
              <FilterControls />
            </div>

            {/* Fixed Drawer Footer */}
            <div className="p-4 bg-gn-black border-t border-gn-border space-y-2">
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full py-3 bg-gn-gold hover:bg-yellow-400 text-gn-black font-mono font-bold text-xs uppercase tracking-wider transition-colors shadow-lg"
              >
                SHOW {filtered.length} RESULTS
              </button>
              {activeFiltersCount > 0 && (
                <button
                  onClick={resetAllFilters}
                  className="w-full py-2 text-center text-xs font-mono text-zinc-500 hover:text-zinc-900 uppercase"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
