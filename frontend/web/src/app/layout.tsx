import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Playfair_Display, Inter } from 'next/font/google';
import './globals.css';
import { CartProvider } from '../context/CartContext';
import { WishlistProvider } from '../context/WishlistContext';
import { CustomerAuthProvider } from '../context/CustomerAuthContext';
import { CartDrawer } from '../components/cart/CartDrawer';
import { WishlistDrawer } from '../components/wishlist/WishlistDrawer';
import { CustomerAuthModal } from '../components/auth/CustomerAuthModal';
import { CheckoutModal } from '../components/checkout/CheckoutModal';
import { LiveSyncBridge } from '../components/LiveSyncBridge';
import { Navbar } from '../components/layout/Navbar';
import { OfferMarquee } from '../components/layout/OfferMarquee';
import { Footer } from '../components/layout/Footer';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gymnationsurat.com';
const allowSearchIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Gymnation – The Fitness Hub | Best Gym & Supplements in Bhatar, Surat',
    template: '%s | Gymnation Surat',
  },
  description:
    "Surat's premier fitness hub located at Bhatar. High performance training floor, international strength equipment, certified trainers, and 100% authentic nutritional supplements.",
  keywords: [
    'Gymnation Surat',
    'Gym in Surat',
    'Best Gym in Bhatar Surat',
    'Supplements Surat',
    'Buy Whey Protein Surat',
    'Creatine Monohydrate Surat',
    'Personal Training Surat',
    'Gymnation The Fitness Hub',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
  robots: allowSearchIndexing
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      }
    : { index: false, follow: false, nocache: true },
  openGraph: {
    title: 'Gymnation – The Fitness Hub | Bhatar, Surat, Gujarat',
    description: 'High performance training floor and 100% authentic nutrition store in Surat.',
    url: SITE_URL,
    siteName: 'Gymnation – The Fitness Hub',
    images: [{ url: '/gymnationlogo.png', width: 800, height: 800, alt: 'Gymnation Surat' }],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gymnation – The Fitness Hub | Surat',
    description: 'Premium gym memberships, personal training, and 100% authentic supplements in Bhatar, Surat.',
    images: ['/gymnationlogo.png'],
  },
};

const LOCAL_BUSINESS_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': ['HealthClub', 'LocalBusiness'],
  name: 'Gymnation – The Fitness Hub',
  url: SITE_URL,
  logo: `${SITE_URL}/gymnationlogo.png`,
  image: `${SITE_URL}/gymnationlogo.png`,
  telephone: '+918511031349',
  email: 'gymnationsurat09@gmail.com',
  priceRange: '₹₹',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '2nd Floor, Sheetal Shopping Centre, Shop No 1 to 7, Bhatar Rd, beside Turning Point Complex',
    addressLocality: 'Surat',
    addressRegion: 'Gujarat',
    postalCode: '395001',
    addressCountry: 'IN',
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '06:00',
      closes: '22:00',
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${playfairDisplay.variable} ${inter.variable}`}
    >
      <head>
        <script src="https://checkout.razorpay.com/v1/checkout.js" async />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(LOCAL_BUSINESS_JSON_LD) }}
        />
      </head>
      <body className="bg-gn-black text-gn-ivory font-sans antialiased selection:bg-gn-maroon selection:text-white min-h-screen flex flex-col justify-between overflow-x-clip max-w-full">
        <CustomerAuthProvider>
          <CartProvider>
            <WishlistProvider>
              {/* Global Header Navigation */}
              <LiveSyncBridge />
              <Navbar />
              {/* Running Promo Marquee */}
              <OfferMarquee />

              {/* Main Page Content */}
              <div className="flex-1 w-full overflow-x-clip">
                {children}
              </div>

              {/* Global Footer */}
              <Footer />

              {/* E-Commerce & Customer Modals / Drawers */}
              <CartDrawer />
              <WishlistDrawer />
              <CustomerAuthModal />
              <CheckoutModal />
            </WishlistProvider>
          </CartProvider>
        </CustomerAuthProvider>
      </body>
    </html>
  );
}
