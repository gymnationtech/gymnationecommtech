import React from 'react';

const TRUST_ITEMS = [
  {
    title: '100% Genuine & Sealed',
    subtitle: 'Authorized Importer QR Verified',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    title: 'Lab-Tested Purity',
    subtitle: 'Zero Banned Fillers & Additives',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3h6" />
        <path d="M10 3v6l-5 8.5A2 2 0 0 0 6.7 20h10.6a2 2 0 0 0 1.7-2.5L14 9V3" />
        <path d="M8.5 14h7" />
      </svg>
    ),
  },
  {
    title: 'Free Pan-India Delivery',
    subtitle: '₹0 Shipping on Every Order',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="3" width="15" height="13" rx="2" />
        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
  },
  {
    title: 'Direct Store Pickup',
    subtitle: 'Express Counter at Bhatar, Surat',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l2-5h14l2 5" />
        <path d="M3 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0" />
        <path d="M5 11v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9" />
        <path d="M10 21v-5a2 2 0 0 1 4 0v5" />
      </svg>
    ),
  },
];

export const TrustStrip: React.FC = () => {
  return (
    <section
      aria-label="GymNation Trust Guarantees"
      className="bg-white border-y border-zinc-200 shadow-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-2.5 sm:py-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-0 lg:divide-x lg:divide-zinc-200">
          {TRUST_ITEMS.map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-center gap-3 p-2.5 sm:p-3 lg:py-1 rounded-lg lg:rounded-none border border-zinc-200/80 lg:border-0 bg-[#F8FAFC] lg:bg-transparent ${
                idx === 0 ? 'lg:pr-6 lg:pl-0' : idx === TRUST_ITEMS.length - 1 ? 'lg:pl-6 lg:pr-0' : 'lg:px-6'
              }`}
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#841716]/10 text-[#841716] flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div className="min-w-0">
                <div className="font-heading text-xs sm:text-[13px] font-bold uppercase tracking-wide text-zinc-900 leading-tight">
                  {item.title}
                </div>
                <p className="text-[11px] text-zinc-500 font-sans leading-snug mt-0.5 line-clamp-1">
                  {item.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
