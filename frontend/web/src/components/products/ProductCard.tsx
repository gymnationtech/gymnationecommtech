'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { HeartIcon, StarIcon } from '../common/Icons';

export interface CardVariantItem {
  id: string;
  label: string;
  flavour?: string | null;
  size?: string | null;
  sku: string;
  price: number;
  mrp: number;
  stock: number;
  weightGrams?: number;
  isActive?: boolean;
}

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  pricePaise: number;
  mrpPaise: number;
  badge?: string;
  category: string;
  image: string;
  defaultVariantId: string;
  defaultSku: string;
  rating?: number;
  reviewsCount?: number;
  inStock?: boolean;
  variants?: CardVariantItem[];
}

export const ProductCard: React.FC<{ product: ProductCardData }> = ({ product }) => {
  const { addItem, setIsDrawerOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const activeVariants = useMemo(() => {
    const list = (product.variants || []).filter((v) => v.isActive !== false);
    if (list.length > 0) return list;
    return [
      {
        id: product.defaultVariantId,
        label: 'Standard Pack',
        flavour: 'Standard',
        size: 'Standard',
        sku: product.defaultSku,
        price: product.pricePaise,
        mrp: product.mrpPaise,
        stock: product.inStock === false ? 0 : 25,
        weightGrams: 1000,
        isActive: true,
      },
    ];
  }, [product]);

  const flavours = useMemo(() => {
    const set = Array.from(
      new Set(activeVariants.map((v) => (v.flavour && v.flavour.trim()) || 'Standard'))
    );
    return set.length > 0 ? set : ['Standard'];
  }, [activeVariants]);

  const [selectedFlavour, setSelectedFlavour] = useState<string>(flavours[0]);

  const sizesForFlavour = useMemo(() => {
    const matching = activeVariants.filter(
      (v) => ((v.flavour && v.flavour.trim()) || 'Standard') === selectedFlavour
    );
    const source = matching.length > 0 ? matching : activeVariants;
    return Array.from(
      new Set(source.map((v) => (v.size && v.size.trim()) || v.label || 'Standard'))
    );
  }, [activeVariants, selectedFlavour]);

  const [selectedSize, setSelectedSize] = useState<string>(sizesForFlavour[0]);

  const activeVariant = useMemo(() => {
    return (
      activeVariants.find(
        (v) =>
          ((v.flavour && v.flavour.trim()) || 'Standard') === selectedFlavour &&
          ((v.size && v.size.trim()) || v.label || 'Standard') === selectedSize
      ) ||
      activeVariants.find(
        (v) => ((v.flavour && v.flavour.trim()) || 'Standard') === selectedFlavour
      ) ||
      activeVariants[0]
    );
  }, [activeVariants, selectedFlavour, selectedSize]);

  const handleFlavourChange = (newFlavour: string) => {
    setSelectedFlavour(newFlavour);
    const matching = activeVariants.filter(
      (v) => ((v.flavour && v.flavour.trim()) || 'Standard') === newFlavour
    );
    const nextSizes = Array.from(
      new Set((matching.length > 0 ? matching : activeVariants).map((v) => (v.size && v.size.trim()) || v.label || 'Standard'))
    );
    if (!nextSizes.includes(selectedSize) && nextSizes[0]) {
      setSelectedSize(nextSizes[0]);
    }
  };

  const pricePaise = activeVariant?.price ?? product.pricePaise;
  const mrpPaise = activeVariant?.mrp ?? product.mrpPaise;
  const discountPercent =
    mrpPaise > pricePaise ? Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100) : 0;
  const inStock = (activeVariant?.stock ?? 1) > 0 && product.inStock !== false;

  const handleAddToCart = () => {
    if (!inStock) return;
    addItem({
      id: activeVariant?.id || product.defaultVariantId,
      productId: product.id,
      name: product.name,
      variantLabel: `${selectedFlavour} • ${selectedSize}`,
      pricePaise,
      image: product.image,
      qty: 1,
      sku: activeVariant?.sku || product.defaultSku,
      weightGrams: activeVariant?.weightGrams || 1000,
    });
    setIsDrawerOpen(true);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleWishlist({
      id: product.id,
      productId: product.id,
      name: product.name,
      slug: product.slug,
      pricePaise,
      mrpPaise,
      image: product.image,
      category: product.category,
      badge: product.badge,
      defaultVariantId: activeVariant?.id || product.defaultVariantId,
      defaultSku: activeVariant?.sku || product.defaultSku,
    });
  };

  return (
    <div className="bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg overflow-hidden transition-all flex flex-col justify-between h-full shadow-sm hover:shadow-md">
      {/* Studio Image Box */}
      <div className="relative aspect-square bg-[#F4F4F5] overflow-hidden p-2.5 sm:p-4 flex items-center justify-center group">
        <Link href={`/products/${product.slug}`} className="w-full h-full flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {/* Top-Left Discount Tag */}
        {discountPercent > 0 && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-white border border-zinc-200 text-zinc-900 font-sans text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded shadow-sm tabular-nums">
            -{discountPercent}%
          </div>
        )}

        {/* Top-Right Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlist}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 p-1 sm:p-1.5 border rounded-md transition-colors ${
            isInWishlist(product.id)
              ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
              : 'bg-white/95 hover:bg-white border-zinc-200 text-zinc-600 hover:text-[#B91C1C]'
          }`}
          title={isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label="Wishlist"
        >
          <HeartIcon className="w-3.5 h-3.5" filled={isInWishlist(product.id)} />
        </button>

        {/* Bottom-Left Rating */}
        {(product.reviewsCount ?? 0) > 0 && (
          <div className="absolute bottom-2.5 left-2.5 bg-white/95 border border-zinc-200 px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm">
            <span className="font-mono font-bold text-[10px] text-zinc-900">
              {(product.rating ?? 0).toFixed(1)}
            </span>
            <StarIcon className="w-2.5 h-2.5 text-emerald-600 fill-emerald-600" />
            <span className="text-[9px] font-mono text-zinc-500 border-l border-zinc-300 pl-1">
              {product.reviewsCount}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-2.5 sm:p-4 flex flex-col justify-between flex-1 space-y-2 sm:space-y-3">
        <div className="space-y-1 sm:space-y-1.5">
          <Link
            href={`/products/${product.slug}`}
            className="font-sans font-bold text-xs sm:text-[15px] text-zinc-900 hover:text-[#841716] transition-colors line-clamp-2 leading-snug block"
          >
            {product.name}
          </Link>

          {product.shortDescription && (
            <p className="text-[11px] sm:text-xs text-zinc-600 line-clamp-2 sm:line-clamp-3 leading-snug sm:leading-relaxed">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* Rectangular Variant Dropdowns + Price + Rectangular Add to Cart */}
        <div className="space-y-1.5 sm:space-y-2.5 pt-1">
          {/* Flavour Dropdown */}
          <select
            aria-label="Select Flavour"
            value={selectedFlavour}
            onChange={(e) => handleFlavourChange(e.target.value)}
            className="w-full bg-white border border-zinc-300 hover:border-zinc-500 focus:border-[#841716] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-sans text-zinc-800 rounded-md focus:outline-none cursor-pointer"
          >
            {flavours.map((flav) => (
              <option key={flav} value={flav}>
                {flav}
              </option>
            ))}
          </select>

          {/* Size / Weight Dropdown */}
          <select
            aria-label="Select Size"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full bg-white border border-zinc-300 hover:border-zinc-500 focus:border-[#841716] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-sans text-zinc-800 rounded-md focus:outline-none cursor-pointer"
          >
            {sizesForFlavour.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>

          {/* Dynamic Price + Strikethrough MRP */}
          <div className="flex items-baseline gap-1.5 sm:gap-2 pt-0.5 tabular-nums">
            <span className="font-heading font-extrabold text-base sm:text-2xl text-[#841716]">
              ₹{Math.round(pricePaise / 100).toLocaleString('en-IN')}
            </span>
            {mrpPaise > pricePaise && (
              <span className="text-[11px] sm:text-xs font-sans text-zinc-400 line-through">
                ₹{Math.round(mrpPaise / 100).toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className={`w-full py-2 sm:py-2.5 text-[10px] sm:text-xs font-sans font-bold uppercase tracking-wider rounded-md transition-colors ${
              inStock
                ? 'bg-zinc-800 hover:bg-[#841716] text-white'
                : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
            }`}
          >
            {inStock ? 'ADD TO CART' : 'OUT OF STOCK'}
          </button>
        </div>
      </div>
    </div>
  );
};
