import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface BrandItem {
  name: string;
  subtitle: string;
  style: string;
}

const BRANDS: BrandItem[] = [
  { name: 'Abib', subtitle: 'SEOUL LABS', style: 'font-serif font-bold tracking-tight' },
  { name: 'ANUA', subtitle: 'HEARTLEAF CARE', style: 'font-sans font-extrabold tracking-widest uppercase' },
  { name: 'MEDICUBE', subtitle: 'DERMA & DEVICES', style: 'font-sans font-bold tracking-wider uppercase' },
  { name: 'Skala', subtitle: 'BRASIL HAIRCARE', style: 'font-serif italic font-bold text-[#9D174D]' },
  { name: 'COSRX', subtitle: 'CLINICAL SNAIL', style: 'font-sans font-black tracking-tight uppercase' },
  { name: 'Beauty of Joseon', subtitle: 'HANBANG', style: 'font-serif italic font-semibold' },
  { name: 'The Ordinary', subtitle: 'ACTIVE SCIENCE', style: 'font-sans font-semibold tracking-tight' },
  { name: 'Bioderma', subtitle: 'LABORATOIRE', style: 'font-sans font-extrabold tracking-tight text-[#0077B6]' },
  { name: 'LANEIGE', subtitle: 'WATER SCIENCE', style: 'font-sans font-light tracking-[0.2em] uppercase' },
  { name: 'CeraVe', subtitle: 'CERAMIDES', style: 'font-sans font-extrabold tracking-tight text-[#0284C7]' },
  { name: 'La Roche-Posay', subtitle: 'DERMATOLOGIE', style: 'font-sans font-bold tracking-tight' },
  { name: 'SKIN1004', subtitle: 'MADAGASCAR', style: 'font-sans font-black tracking-widest' },
  { name: 'Torriden', subtitle: 'DIVE-IN', style: 'font-serif font-bold tracking-wide text-[#2563EB]' },
];

export const TopBrands: React.FC = () => {
  const navigate = useNavigate();

  // Offset brand order across the 3 rows so all logos flow richly without repetition alignment
  const row1Brands = BRANDS;
  const row2Brands = [...BRANDS.slice(5), ...BRANDS.slice(0, 5)];
  const row3Brands = [...BRANDS.slice(9), ...BRANDS.slice(0, 9)];

  const renderBrandCard = (brand: BrandItem, keyPrefix: string, idx: number) => (
    <button
      key={`${keyPrefix}-${brand.name}-${idx}`}
      type="button"
      onClick={() => navigate(`/catalog?search=${encodeURIComponent(brand.name)}`)}
      className="group w-44 sm:w-52 shrink-0 bg-white border border-gray-100 hover:border-[#003835] rounded-xl h-20 px-4 flex flex-col items-center justify-center shadow-2xs hover:shadow-sm transition-all cursor-pointer"
    >
      <span
        className={`text-sm sm:text-base text-[#111827] group-hover:text-[#003835] transition-colors whitespace-nowrap ${brand.style}`}
      >
        {brand.name}
      </span>
      <span className="text-[9px] text-gray-400 font-semibold tracking-widest uppercase mt-0.5 whitespace-nowrap">
        {brand.subtitle}
      </span>
    </button>
  );

  const rows = [
    { id: 'row-1', items: row1Brands, animClass: 'animate-marquee-left' },
    { id: 'row-2', items: row2Brands, animClass: 'animate-marquee-right' },
    { id: 'row-3', items: row3Brands, animClass: 'animate-marquee-left' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Top Brands
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Discover authentic skincare & beauty houses loved globally.
          </p>
        </div>

        <Link
          to="/catalog"
          className="inline-flex items-center space-x-2 px-5 py-2 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[11px] font-bold uppercase tracking-wider transition-colors self-start sm:self-auto"
        >
          <span>ALL BRANDS</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3-Line Alternating Auto-Scrolling Brand Marquee */}
      <div className="relative overflow-hidden space-y-3.5 py-1">
        {/* Soft Side Edge Gradient Masks */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-white to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-white to-transparent z-10" />

        {rows.map((row) => (
          <div key={row.id} className="overflow-hidden">
            <div className={row.animClass}>
              {/* Track Half A */}
              <div className="flex shrink-0 items-center gap-3.5 pr-3.5">
                {row.items.map((brand, idx) => renderBrandCard(brand, `${row.id}-a`, idx))}
              </div>
              {/* Track Half B (Exact duplicate for seamless infinite loop) */}
              <div className="flex shrink-0 items-center gap-3.5 pr-3.5" aria-hidden="true">
                {row.items.map((brand, idx) => renderBrandCard(brand, `${row.id}-b`, idx))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
