import React from 'react';
import { Droplets, Sun, Sparkles, Shield, Heart, Moon } from 'lucide-react';

interface SkincareRitualsProps {
  onSelectStep: (stepName: string) => void;
}

export const SkincareRituals: React.FC<SkincareRitualsProps> = ({
  onSelectStep,
}) => {
  const rituals = [
    {
      id: 'cleanser',
      title: 'CLEANSER',
      category: 'Cleansers',
      bgGradient: 'from-[#FFF1EA] to-[#FFE2D1]',
      textColor: 'text-[#9A3412]',
      image:
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=500&q=80',
      Icon: Droplets,
    },
    {
      id: 'sunscreen',
      title: 'SUN CARE',
      category: 'Sunscreen',
      bgGradient: 'from-[#FCE7F3] to-[#FBCFE8]',
      textColor: 'text-[#9D174D]',
      image:
        'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=500&q=80',
      Icon: Sun,
    },
    {
      id: 'serum',
      title: 'SERUM',
      category: 'Serums',
      bgGradient: 'from-[#F3EEFA] to-[#E2D4F6]',
      textColor: 'text-[#5B21B6]',
      image: '/products/abib-glutathiosome-dark-spot-serum.jpg',
      Icon: Sparkles,
    },
    {
      id: 'toner',
      title: 'TONER PAD',
      category: 'Skincare',
      bgGradient: 'from-[#FEF3C7] to-[#FDE68A]',
      textColor: 'text-[#92400E]',
      image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
      Icon: Shield,
    },
    {
      id: 'moisturizer',
      title: 'MOISTURIZER',
      category: 'Moisturizers',
      bgGradient: 'from-[#E0F2FE] to-[#BAE6FD]',
      textColor: 'text-[#075985]',
      image:
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=500&q=80',
      Icon: Heart,
    },
    {
      id: 'nightcare',
      title: 'NIGHT CARE',
      category: 'Beauty Essentials',
      bgGradient: 'from-[#DCFCE7] to-[#BBF7D0]',
      textColor: 'text-[#166534]',
      image:
        'https://images.unsplash.com/photo-1512290900672-1f4175655557?auto=format&fit=crop&w=500&q=80',
      Icon: Moon,
    },
  ];

  return (
    <section
      id="rituals"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
          Skincare Rituals
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
          A complete routine for every skin concern, formulated for visible results.
        </p>
      </div>

      {/* Mobile: 2 cols x 3 rows pastel horizontal tiles; Desktop: 6 columns */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {rituals.map((r) => {
          const Icon = r.Icon;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectStep(r.category)}
              className={`group rounded-2xl bg-gradient-to-br ${r.bgGradient} border border-black/5 p-2.5 sm:p-3 flex items-center justify-between gap-2 h-24 sm:h-28 hover:shadow-md transition-all duration-300 cursor-pointer text-left overflow-hidden`}
            >
              {/* Left Product Cutout / Thumb */}
              <div className="w-14 h-16 sm:w-16 sm:h-20 rounded-xl bg-white/85 p-1 shrink-0 shadow-2xs overflow-hidden flex items-center justify-center">
                <img
                  src={r.image}
                  alt={r.title}
                  loading="lazy"
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                />
              </div>

              {/* Right Label + Tiny Circle Icon */}
              <div className="flex-1 min-w-0 flex flex-col items-center text-center space-y-1.5">
                <span
                  className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider leading-tight ${r.textColor}`}
                >
                  {r.title}
                </span>
                <div
                  className={`w-6 h-6 rounded-full bg-white/80 flex items-center justify-center ${r.textColor} shadow-2xs`}
                >
                  <Icon className="w-3 h-3" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
