import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const TopBrands: React.FC = () => {
  const navigate = useNavigate();

  const brands = [
    { name: 'Abib', subtitle: 'SEOUL LABS', style: 'font-serif font-bold tracking-tight' },
    { name: 'Anua', subtitle: 'HEARTLEAF CARE', style: 'font-sans font-extrabold tracking-widest uppercase' },
    { name: 'Medicube', subtitle: 'DERMA & DEVICES', style: 'font-sans font-bold tracking-wider uppercase' },
    { name: 'Skala', subtitle: 'BRASIL HAIRCARE', style: 'font-serif italic font-bold text-[#9D174D]' },
    { name: 'COSRX', subtitle: 'CLINICAL SNAIL', style: 'font-sans font-black tracking-tight uppercase' },
    { name: 'Beauty of Joseon', subtitle: 'HANBANG', style: 'font-serif italic font-semibold' },
    { name: 'The Ordinary', subtitle: 'ACTIVE SCIENCE', style: 'font-sans font-semibold tracking-tight' },
    { name: 'Medicube', subtitle: 'DERMA CARE', style: 'font-sans font-bold tracking-wider uppercase' },
    { name: 'Bioderma', subtitle: 'LABORATOIRE', style: 'font-sans font-extrabold tracking-tight text-[#0077B6]' },
    { name: 'Laneige', subtitle: 'WATER SCIENCE', style: 'font-sans font-light tracking-[0.2em] uppercase' },
    { name: 'CeraVe', subtitle: 'CERAMIDES', style: 'font-sans font-extrabold tracking-tight text-[#0284C7]' },
    { name: 'La Roche-Posay', subtitle: 'DERMATOLOGIE', style: 'font-sans font-bold tracking-tight' },
    { name: 'SKIN1004', subtitle: 'MADAGASCAR', style: 'font-sans font-black tracking-widest' },
    { name: 'Torriden', subtitle: 'DIVE-IN', style: 'font-serif font-bold tracking-wide text-[#2563EB]' },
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

      {/* 6 x 2 Clean Brand Logo Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        {brands.map((brand) => (
          <button
            key={brand.name}
            type="button"
            onClick={() => navigate(`/catalog?search=${encodeURIComponent(brand.name)}`)}
            className="group bg-white border border-gray-100 hover:border-[#003835] rounded-xl h-20 px-4 flex flex-col items-center justify-center shadow-2xs hover:shadow-sm transition-all cursor-pointer"
          >
            <span
              className={`text-sm sm:text-base text-[#111827] group-hover:text-[#003835] transition-colors ${brand.style}`}
            >
              {brand.name}
            </span>
            <span className="text-[9px] text-gray-400 font-semibold tracking-widest uppercase mt-0.5">
              {brand.subtitle}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
