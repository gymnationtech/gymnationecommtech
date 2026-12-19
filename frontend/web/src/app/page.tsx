import React from 'react';
import { HeroSlider } from '../components/home/HeroSlider';
import { TrustStrip } from '../components/home/TrustStrip';
import { ProductsSection } from '../components/home/ProductsSection';
import { ProductSpotlightSlider } from '../components/home/ProductSpotlightSlider';
import { AboutSection } from '../components/home/AboutSection';
import { MembershipSection } from '../components/home/MembershipSection';
import { TestimonialSection } from '../components/home/TestimonialSection';
import { FaqSection } from '../components/home/FaqSection';
import { ContactSection } from '../components/home/ContactSection';
import { fetchHomePayloadServer, fetchProductsServer } from '../lib/serverData';

// Vercel Edge ISR: Pre-render & cache dynamic Home content every 60 seconds
export const revalidate = 30;

export default async function HomePage() {
  const [homeData, productsData] = await Promise.all([
    fetchHomePayloadServer(),
    fetchProductsServer(),
  ]);

  return (
    <main className="min-h-screen bg-gn-black text-gn-ivory">
      {/* 1. Hero Slider Banner (Discipline Builds Freedom) */}
      <HeroSlider initialSlides={homeData?.heroSlides} />

      {/* Design #2: 4-Item Trust & Value Strip */}
      <TrustStrip />

      {/* 2. Fuel Your Performance - Curated Supplements Showcase */}
      <ProductsSection initialProducts={productsData ?? undefined} />

      {/* 3. Interactive Tabbed Product Spotlight Slider */}
      <ProductSpotlightSlider initialProducts={productsData ?? undefined} />

      {/* 4. About Us - Our Story, Vision & Journey */}
      <AboutSection showCoaches={false} />

      {/* 5. Membership Plans & Online Pass Activation */}
      <MembershipSection initialPlans={homeData?.plans} />

      {/* 6. Real People Real Results Testimonials */}
      <TestimonialSection initialTestimonials={homeData?.testimonials} />

      {/* 7. Frequently Asked Questions Accordion */}
      <FaqSection initialFaqs={homeData?.faqItems} />

      {/* 8. Contact Us, Free Pass Lead Capture & Map */}
      <ContactSection />
    </main>
  );
}
