'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import {
  PhoneIcon,
  MailIcon,
  MapPinIcon,
  CartIcon,
  HeartIcon,
  UserIcon,
  MenuIcon,
  CloseIcon,
  WhatsAppIcon,
} from '../common/Icons';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalCount, setIsDrawerOpen } = useCart();
  const { totalWishlistCount, setIsWishlistOpen } = useWishlist();
  const { customer, isAuthenticated, openAuthModal, logout } = useCustomerAuth();
  const pathname = usePathname();

  const navLinks = [
    { label: 'HOME', href: '/' },
    { label: 'ABOUT US', href: '/about' },
    { label: 'WHY US', href: '/why-us' },
    { label: 'GALLERY', href: '/gallery' },
    { label: 'MEMBERSHIP', href: '/membership' },
    { label: 'PRODUCTS', href: '/products' },
    { label: 'TESTIMONIALS', href: '/testimonials' },
    { label: 'FAQ', href: '/faq' },
    { label: 'CONTACT', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-zinc-200 shadow-sm">
      {/* Top Utility Contact Bar */}
      <div className="hidden md:flex items-center justify-between px-3 sm:px-4 xl:px-6 2xl:px-8 py-1.5 bg-[#F8FAFC] text-[11px] font-mono uppercase tracking-widest text-zinc-600 border-b border-zinc-200">
        <div className="flex items-center gap-6">
          <a
            href="tel:+918511031349"
            className="flex items-center gap-2 hover:text-gn-maroon transition-colors font-bold"
          >
            <PhoneIcon className="w-3.5 h-3.5 text-gn-maroon" />
            <span className="font-extrabold text-zinc-900">+91 85110 31349</span>
          </a>
          <a
            href="mailto:info@gymnation.in"
            className="flex items-center gap-2 hover:text-gn-maroon transition-colors font-bold"
          >
            <MailIcon className="w-3.5 h-3.5 text-gn-maroon" />
            <span className="text-zinc-700">INFO@GYMNATION.IN</span>
          </a>
          <span className="flex items-center gap-2 text-zinc-700 font-bold">
            <MapPinIcon className="w-3.5 h-3.5 text-gn-maroon" />
            <span>BHATAR, SURAT, GUJARAT 395017</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <a
            href="https://wa.me/918511031349"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-semibold transition-all"
          >
            <WhatsAppIcon className="w-4 h-4 text-emerald-600" />
            <span>+91 85110 31349</span>
          </a>
          <span className="text-zinc-300">|</span>
          <span className="text-gn-maroon font-semibold">OPEN DAILY: 6:00 AM – 10:00 PM</span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav className="flex items-center justify-between gap-2 xl:gap-3 px-3 sm:px-4 xl:px-6 2xl:px-8 py-2.5 sm:py-3 w-full">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 group select-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/gymnationlogo.png"
            alt="GymNation Logo"
            className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          <div className="shrink-0 flex flex-col justify-center">
            <div className="font-heading text-xl sm:text-2xl xl:text-[26px] font-bold tracking-wider text-zinc-900 uppercase group-hover:text-gn-maroon transition-colors leading-none whitespace-nowrap">
              GYMNATION
            </div>
            <div className="text-[9px] sm:text-[10px] font-mono font-semibold tracking-widest text-gn-maroon uppercase mt-1 leading-none whitespace-nowrap">
              THE FITNESS HUB
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden lg:flex items-center gap-1 xl:gap-2 2xl:gap-3.5 shrink-0">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`text-[10px] xl:text-[11px] 2xl:text-xs font-sans font-semibold uppercase tracking-wider transition-colors relative py-1 px-1 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-gn-maroon border-b-2 border-gn-maroon font-bold'
                    : 'text-zinc-700 hover:text-gn-maroon'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Cart Drawer Trigger */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="relative p-1.5 sm:p-2 bg-zinc-50 border border-zinc-200 hover:border-gn-maroon text-zinc-800 transition-colors shrink-0"
            aria-label="View Shopping Cart"
            title="Cart"
          >
            <CartIcon className="w-4 h-4 text-zinc-800" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-gn-maroon text-white font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                {totalCount}
              </span>
            )}
          </button>

          {/* Wishlist Drawer Trigger */}
          <button
            onClick={() => setIsWishlistOpen(true)}
            className="relative p-1.5 sm:p-2 bg-zinc-50 border border-zinc-200 hover:border-red-500 text-zinc-800 transition-colors shrink-0"
            aria-label="View Saved Wishlist"
            title="Wishlist"
          >
            <HeartIcon className="w-4 h-4 text-red-600" filled={totalWishlistCount > 0} />
            {totalWishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                {totalWishlistCount}
              </span>
            )}
          </button>

          {/* Customer Authentication Status / Button */}
          {isAuthenticated && customer ? (
            <div className="hidden sm:flex items-center shrink-0">
              <Link
                href="/profile"
                className="px-2.5 py-1.5 bg-zinc-100 border border-zinc-300 hover:border-gn-maroon flex items-center gap-1.5 transition-colors group shrink-0"
                title="View Digital Pass & Profile"
              >
                <UserIcon className="w-3.5 h-3.5 text-gn-maroon shrink-0" />
                <span className="font-sans font-semibold text-xs text-zinc-900 max-w-[90px] xl:max-w-[120px] truncate group-hover:text-gn-maroon">
                  {customer.name}
                </span>
                <span className="text-[8.5px] font-mono font-bold text-white bg-gn-maroon px-1.5 py-0.5 shrink-0">
                  PASS
                </span>
              </Link>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1 xl:gap-1.5 shrink-0">
              <button
                onClick={() => openAuthModal('login')}
                className="px-2.5 py-1.5 bg-white border border-zinc-300 hover:border-gn-maroon text-zinc-900 font-sans font-semibold text-[11px] uppercase tracking-wider transition-colors shrink-0 whitespace-nowrap"
              >
                LOGIN
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="px-2.5 py-1.5 bg-gn-maroon hover:bg-gn-maroon-dark text-white font-sans font-semibold text-[11px] uppercase tracking-wider transition-colors shrink-0 whitespace-nowrap"
              >
                SIGN UP
              </button>
            </div>
          )}

          {/* Join Membership Primary CTA */}
          <Link
            href="/membership"
            className="hidden sm:inline-flex items-center justify-center px-3 xl:px-3.5 py-2 bg-zinc-900 hover:bg-gn-maroon text-white font-sans font-bold text-[11px] xl:text-xs uppercase tracking-wider transition-colors shadow-sm shrink-0 whitespace-nowrap"
          >
            JOIN NOW
          </Link>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 sm:p-2 bg-zinc-50 border border-zinc-200 text-zinc-900 hover:text-gn-maroon shrink-0"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-zinc-200 px-6 py-6 space-y-4 shadow-lg">
          {/* Mobile Contact Quick Bar */}
          <div className="pb-4 border-b border-zinc-200 space-y-2 text-xs font-mono">
            <div className="flex items-center gap-2 text-gn-maroon font-bold">
              <PhoneIcon className="w-3.5 h-3.5" />
              <a href="tel:+918511031349">+91 85110 31349</a>
            </div>
            <div className="flex items-center gap-2 text-zinc-600">
              <MapPinIcon className="w-3.5 h-3.5" />
              <span>Bhatar, Surat, Gujarat</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-600">
              <span className="text-gn-maroon font-bold">TIMINGS:</span>
              <span>6:00 AM – 10:00 PM</span>
            </div>
            <a
              href="https://wa.me/918511031349"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-emerald-700 font-bold pt-1"
            >
              <WhatsAppIcon className="w-4 h-4 text-emerald-600" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <div className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-2.5 text-sm font-sans uppercase tracking-wider ${
                    isActive ? 'text-gn-maroon font-bold' : 'text-zinc-700 hover:text-gn-maroon font-medium'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Mobile Auth Actions */}
          <div className="pt-2 pb-2 border-t border-zinc-200 flex gap-2">
            {isAuthenticated && customer ? (
              <div className="w-full space-y-2">
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-between p-2.5 bg-zinc-50 border border-zinc-200 text-zinc-900 hover:bg-zinc-100 transition-colors"
                >
                  <span className="font-sans font-semibold text-xs truncate text-zinc-900">
                    {customer.name}
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-white bg-gn-maroon px-2 py-0.5">
                    VIEW DIGITAL PASS →
                  </span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-1 text-center text-xs font-mono font-medium text-red-600 hover:text-red-800"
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
                  className="flex-1 py-2.5 border border-zinc-300 text-zinc-900 font-sans font-semibold text-xs uppercase tracking-wider text-center"
                >
                  LOGIN
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('register');
                  }}
                  className="flex-1 py-2.5 bg-gn-maroon text-white font-sans font-semibold text-xs uppercase tracking-wider text-center"
                >
                  SIGN UP
                </button>
              </>
            )}
          </div>

          <Link
            href="/membership"
            onClick={() => setMobileMenuOpen(false)}
            className="block w-full py-3 bg-zinc-900 text-white text-center font-sans font-bold text-sm uppercase tracking-wider"
          >
            JOIN MEMBERSHIP NOW
          </Link>
        </div>
      )}
    </header>
  );
};
