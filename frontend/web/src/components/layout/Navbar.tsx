'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { apiClient } from '../../lib/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import {
  PhoneIcon,
  MailIcon,
  CartIcon,
  HeartIcon,
  UserIcon,
  MenuIcon,
  CloseIcon,
  WhatsAppIcon,
} from '../common/Icons';

interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  images?: any[];
}

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState<SearchProduct[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [shopHoverOpen, setShopHoverOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const { totalCount, setIsDrawerOpen } = useCart();
  const { totalWishlistCount, setIsWishlistOpen } = useWishlist();
  const { customer, isAuthenticated, openAuthModal, logout } = useCustomerAuth();
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Our Shop', href: '/products', hasMegaMenu: true },
    { label: 'Membership', href: '/membership' },
    { label: 'About Us', href: '/about' },
    { label: 'Why Us', href: '/why-us' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Testimonials', href: '/testimonials' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Track Order', href: '/track-order' },
    { label: 'Contact', href: '/contact' },
  ];

  useEffect(() => {
    apiClient
      .get('/products?limit=100')
      .then((res) => {
        if (Array.isArray(res.data?.data)) {
          setAllProducts(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? allProducts
        .filter((p) => p.name.toLowerCase().includes(trimmedQuery))
        .slice(0, 6)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    if (searchResults.length === 1) {
      router.push(`/products/${searchResults[0].slug}`);
    } else if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/products');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm">
      {/* Top Utility Bar */}
      <div className="hidden md:flex items-center justify-between px-4 xl:px-8 py-1 bg-[#F8FAFC] text-[11px] font-sans text-zinc-600 border-b border-zinc-200">
        <div className="flex items-center gap-5">
          <a href="tel:+918511031349" className="flex items-center gap-1.5 hover:text-[#B91C1C] transition-colors font-semibold">
            <PhoneIcon className="w-3 h-3 text-[#B91C1C]" />
            <span className="text-zinc-900">+91 85110 31349</span>
          </a>
          <a href="mailto:gymnationsurat09@gmail.com" className="flex items-center gap-1.5 hover:text-[#B91C1C] transition-colors">
            <MailIcon className="w-3 h-3 text-[#B91C1C]" />
            <span>gymnationsurat09@gmail.com</span>
          </a>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://wa.me/918511031349"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-semibold"
          >
            <WhatsAppIcon className="w-3 h-3 text-emerald-600" />
            <span>WhatsApp Support</span>
          </a>
          <span className="text-zinc-300">|</span>
          <span className="text-zinc-700 font-medium">Open Daily: 6:00 AM – 10:00 PM</span>
        </div>
      </div>

      {/* Single-Line Main Header: Left Logo + Centered Nav Links + Right Compact Search, Login, Wishlist, Cart */}
      <div
        className="relative bg-white border-b border-zinc-200"
        onMouseLeave={() => setShopHoverOpen(false)}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 xl:px-8 py-1.5 flex items-center justify-between gap-2 lg:gap-4">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 bg-[#F8FAFC] border border-zinc-200 rounded-md text-zinc-900"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>

            <Link href="/" className="flex items-center group select-none shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/gymnationlogo.png"
                alt="Gymnation"
                className="h-12 sm:h-14 md:h-[58px] w-auto object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
            </Link>
          </div>

          {/* Center: Single-Row Desktop Nav Links */}
          <nav className="hidden lg:flex items-center justify-center gap-3 xl:gap-5 min-w-0">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onMouseEnter={() => setShopHoverOpen(Boolean(link.hasMegaMenu))}
                  className={`text-[11px] xl:text-xs font-sans font-semibold tracking-wide transition-colors py-1 whitespace-nowrap ${
                    isActive || (link.hasMegaMenu && shopHoverOpen)
                      ? 'text-[#841716] border-b-2 border-[#841716]'
                      : 'text-zinc-700 hover:text-[#841716]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Compact Search Input + Login + Wishlist + Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div ref={searchBoxRef} className="hidden md:block w-32 lg:w-36 xl:w-44 relative">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search..."
                  className="w-full bg-[#F8FAFC] border border-zinc-300 focus:border-[#B91C1C] focus:bg-white rounded-md pl-2.5 pr-7 py-1.5 text-[11px] font-sans text-zinc-900 placeholder-zinc-400 focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  aria-label="Search Products"
                  className="absolute right-2 text-zinc-500 hover:text-[#B91C1C]"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </button>
              </form>

              {searchFocused && trimmedQuery && (
                <div className="absolute right-0 w-72 top-full mt-1.5 bg-white border border-zinc-200 rounded-lg shadow-xl z-50 divide-y divide-zinc-100 overflow-hidden">
                  {searchResults.length === 0 ? (
                    <div className="p-3 text-xs font-sans text-zinc-500 text-center">
                      No supplements matching &ldquo;{searchQuery}&rdquo;
                    </div>
                  ) : (
                    searchResults.map((p) => {
                      const img = Array.isArray(p.images) && p.images[0]?.url ? p.images[0].url : '';
                      return (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                          }}
                          className="flex items-center gap-3 p-2.5 hover:bg-[#F8FAFC] transition-colors"
                        >
                          {img && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={img} alt={p.name} className="w-10 h-10 object-contain border border-zinc-200 bg-white shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-zinc-900 truncate">{p.name}</div>
                            <div className="text-[11px] font-sans font-bold text-[#B91C1C] tabular-nums">
                              ₹{Math.round(p.price / 100).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {isAuthenticated && customer ? (
              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F8FAFC] border border-zinc-300 hover:border-[#B91C1C] rounded-md text-zinc-900 transition-colors shrink-0"
                title="My Account"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span className="text-[11px] font-semibold max-w-[88px] truncate">{customer.name}</span>
              </Link>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-zinc-300 hover:border-[#B91C1C] rounded-md text-zinc-900 font-sans font-semibold text-[11px] uppercase tracking-wider transition-colors shrink-0"
              >
                <UserIcon className="w-3.5 h-3.5 text-zinc-700" />
                <span>LOGIN</span>
              </button>
            )}

            <button
              onClick={() => setIsWishlistOpen(true)}
              className="relative p-1.5 bg-[#F8FAFC] border border-zinc-200 hover:border-[#B91C1C] rounded-md text-zinc-800 transition-colors shrink-0"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <HeartIcon className="w-4 h-4 text-[#B91C1C]" filled={totalWishlistCount > 0} />
              {totalWishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#B91C1C] text-white font-mono text-[9px] font-bold px-1.5 rounded-full">
                  {totalWishlistCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsDrawerOpen(true)}
              className="relative p-1.5 bg-[#F8FAFC] border border-zinc-200 hover:border-[#B91C1C] rounded-md text-zinc-800 transition-colors shrink-0"
              aria-label="Shopping Cart"
              title="Cart"
            >
              <CartIcon className="w-4 h-4 text-zinc-900" />
              {totalCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-zinc-900 text-white font-mono text-[9px] font-bold px-1.5 rounded-full">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Full-Width Product Showcase Mega-Menu on Hover */}
        {shopHoverOpen && allProducts.length > 0 && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-zinc-200 shadow-2xl z-50">
            <div className="max-w-7xl mx-auto px-6 py-7">
              <div className="grid grid-cols-6 gap-6">
                {allProducts.slice(0, 6).map((p) => {
                  const img = Array.isArray(p.images) && p.images[0]?.url ? p.images[0].url : '';
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={() => setShopHoverOpen(false)}
                      className="group flex flex-col items-center text-center space-y-2.5"
                    >
                      <div className="w-full aspect-square bg-white border border-zinc-100 group-hover:border-[#841716] p-3 flex items-center justify-center overflow-hidden transition-colors">
                        {img && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt={p.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                      </div>
                      <span className="text-xs font-sans font-medium text-zinc-700 group-hover:text-[#B91C1C] line-clamp-2 leading-snug">
                        {p.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-5 pt-4 border-t border-zinc-100 text-center">
                <Link
                  href="/products"
                  onClick={() => setShopHoverOpen(false)}
                  className="text-xs font-mono font-bold uppercase tracking-wider text-[#B91C1C] hover:underline"
                >
                  VIEW ALL SUPPLEMENTS ({allProducts.length}) &rarr;
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-zinc-200 px-6 py-5 space-y-4 shadow-lg">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchSubmit(e);
              setMobileMenuOpen(false);
            }}
            className="relative flex items-center"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search supplements..."
              className="w-full bg-[#F8FAFC] border border-zinc-300 focus:border-[#B91C1C] pl-3.5 pr-9 py-2 text-xs font-sans text-zinc-900 placeholder-zinc-400 focus:outline-none"
            />
            <button type="submit" aria-label="Search Products" className="absolute right-3 text-zinc-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </button>
          </form>

          <div className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-2 text-sm font-sans ${
                    isActive ? 'text-[#B91C1C] font-bold' : 'text-zinc-700 hover:text-[#B91C1C] font-medium'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-zinc-200 flex gap-2">
            {isAuthenticated && customer ? (
              <div className="w-full space-y-2">
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-between p-2.5 bg-[#F8FAFC] border border-zinc-200 text-zinc-900"
                >
                  <span className="font-sans font-semibold text-xs truncate">{customer.name}</span>
                  <span className="text-[10px] font-mono font-semibold text-white bg-[#B91C1C] px-2 py-0.5">
                    PASS / ORDERS →
                  </span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-1 text-center text-xs font-mono text-red-600"
                >
                  LOGOUT
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  className="flex-1 py-2.5 border border-zinc-300 text-zinc-900 font-sans font-semibold text-xs uppercase"
                >
                  LOGIN
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('register');
                  }}
                  className="flex-1 py-2.5 bg-[#B91C1C] text-white font-sans font-semibold text-xs uppercase"
                >
                  SIGN UP
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
