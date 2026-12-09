import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SkinConcernsProps {
  selectedConcern: string | null;
  onSelectConcern: (concernName: string) => void;
}

export const SkinConcerns: React.FC<SkinConcernsProps> = ({
  selectedConcern,
  onSelectConcern,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const concerns = [
    {
      id: 'acne',
      label: 'ACNE',
      filterKey: 'Acne',
      image: '/products/excel-anua-heartleaf-quercetinol-pore-deep-937249.jpeg',
    },
    {
      id: 'pigmentation',
      label: 'PIGMENTATION & DARK SPOTS',
      filterKey: 'Pigmentation',
      image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
    },
    {
      id: 'dullness',
      label: 'DULL SKIN',
      filterKey: 'Dull skin',
      image: '/products/abib-glutathiosome-dark-spot-serum.jpg',
    },
    {
      id: 'tan',
      label: 'SUN & TAN CARE',
      filterKey: 'Tan',
      image: '/products/excel-anua-heartleaf-silky-moisture-sunscr-4809e2.jpeg',
    },
    {
      id: 'dryness',
      label: 'DRYNESS & BARRIER',
      filterKey: 'Dryness',
      image: '/products/excel-anua-pdrn-hyaluronic-acid-100-moistu-b76e9c.jpeg',
    },
    {
      id: 'wrinkles',
      label: 'FINE LINES',
      filterKey: 'Wrinkles',
      image: '/products/excel-anua-retinol-0-1-caffeine-revitalizi-ea17b3.jpeg',
    },
  ];

  const scrollBy = (dir: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="concerns"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header Row with Subtle Carousel Controls */}
      <div className="flex items-end justify-between mb-5 gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Find the Right Care for Your Skin
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            From acne and dark spots to dullness, tan and dryness, explore skincare solutions designed for your skin&apos;s needs.
          </p>
        </div>

        <div className="hidden md:flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="w-8 h-8 rounded-full border border-gray-200 hover:border-[#003835] flex items-center justify-center text-gray-600 hover:text-[#003835] transition-colors cursor-pointer"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-8 h-8 rounded-full border border-gray-200 hover:border-[#003835] flex items-center justify-center text-gray-600 hover:text-[#003835] transition-colors cursor-pointer"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Square-Tile Circular Concern Strip */}
      <div
        ref={scrollRef}
        className="flex overflow-x-auto gap-4 pb-2 snap-x scrollbar-none"
      >
        {concerns.map((c) => {
          const isSelected = selectedConcern === c.filterKey;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectConcern(c.filterKey)}
              className={`group shrink-0 w-[152px] sm:w-56 md:w-64 lg:w-72 rounded-2xl bg-[#FAFAFA] hover:bg-[#F3F4F6] border p-3 sm:p-5 flex flex-col items-center justify-center snap-start transition-all cursor-pointer ${
                isSelected ? 'border-[#003835] shadow-md' : 'border-gray-100'
              }`}
            >
              {/* Circular Photo with Overlay Label */}
              <div className="relative w-32 h-32 sm:w-44 sm:h-44 rounded-full overflow-hidden shadow-sm border-2 border-white bg-white">
                <img
                  src={c.image}
                  alt={c.label}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Bottom Gradient + Crisp Uppercase Label inside Circle */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                {/* Decorative dashed inner guide arc */}
                <div className="absolute inset-3 rounded-full border border-dashed border-white/50 pointer-events-none" />
                <span className="absolute bottom-3.5 left-3 right-3 text-center text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-white drop-shadow-sm leading-tight">
                  {c.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
