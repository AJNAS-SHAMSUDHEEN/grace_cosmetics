import React, { useState } from 'react';
import { ArrowRight, Sparkles, ShieldCheck, Sun, Droplets } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TargetedSolutionsProps {
  onShopCollection: (categoryOrFilter: string) => void;
}

export const TargetedSolutions: React.FC<TargetedSolutionsProps> = ({
  onShopCollection,
}) => {
  const navigate = useNavigate();
  const [activeMobileFilter, setActiveMobileFilter] = useState('all');

  const cards = [
    {
      id: 'influencers',
      badge: 'VIRAL FAVORITES',
      title: "INFLUENCERS'\nFAVOURITES",
      subtitle: 'Trending viral K-Beauty picks & creator must-haves.',
      bgClass: 'bg-gradient-to-br from-[#FBCFE8] via-[#FCE7F3] to-[#F9A8D4]',
      titleColor: 'text-[#831843]',
      subtitleColor: 'text-[#6D2849]',
      image:
        'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=600&q=80',
      action: () => navigate('/catalog?category=Serums'),
    },
    {
      id: 'trusted',
      badge: 'CLINICAL DERM',
      title: 'TRUSTED CARE,\nHEALTHY SKIN.',
      subtitle: 'Clinically tested essentials for sensitive & damaged barriers.',
      bgClass: 'bg-gradient-to-br from-[#E6F4F1] via-[#F0FDF9] to-[#CCFBF1]',
      titleColor: 'text-[#003835]',
      subtitleColor: 'text-[#1E524D]',
      image:
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      action: () => navigate('/catalog?category=Moisturizers'),
    },
    {
      id: 'korean-glow',
      badge: 'SEOUL RITUALS',
      title: 'KOREAN GLOW\nCOLLECTION',
      subtitle: 'Glass-skin essences, snail mucin & brightening pads.',
      bgClass: 'bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-[#DDD6FE]',
      titleColor: 'text-[#3B0764]',
      subtitleColor: 'text-[#5B21B6]',
      image: '/products/abib-flawless-glow-routine.jpg',
      action: () => navigate('/catalog?category=Skincare'),
    },
  ];

  return (
    <section
      id="solutions"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Targeted Solutions
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Discover expert formulas, engineered to address your unique skin concerns.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onShopCollection('All')}
          className="inline-flex items-center space-x-2 px-5 py-2 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[11px] font-bold uppercase tracking-wider transition-colors self-start sm:self-auto cursor-pointer"
        >
          <span>VIEW ALL SOLUTIONS</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* DESKTOP 3-COLUMN HORIZONTAL BANNERS */}
      <div className="hidden md:grid md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.id}
            onClick={card.action}
            className={`group relative rounded-2xl overflow-hidden ${card.bgClass} border border-gray-100 p-5 flex items-center justify-between gap-3 h-44 hover:shadow-md transition-all cursor-pointer`}
          >
            <div className="flex-1 min-w-0 space-y-1.5 z-10">
              <span className="inline-block px-2 py-0.5 rounded-full bg-white/80 text-[9px] font-bold uppercase tracking-wider text-gray-800">
                {card.badge}
              </span>
              <h3
                className={`text-lg font-extrabold tracking-tight leading-tight whitespace-pre-line ${card.titleColor}`}
              >
                {card.title}
              </h3>
              <p className={`text-[11px] line-clamp-2 ${card.subtitleColor}`}>
                {card.subtitle}
              </p>
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white text-[10px] font-bold text-[#111827] shadow-2xs group-hover:bg-[#0B1324] group-hover:text-white transition-colors">
                <span>Shop Now</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>

            <div className="w-28 h-32 rounded-xl overflow-hidden bg-white/75 p-1.5 shrink-0 shadow-xs">
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        ))}
      </div>

      {/* MOBILE STACK + QUICK CONCERN PILL STRIP (Matches Mobile Screenshot) */}
      <div className="md:hidden space-y-3">
        {/* Card 1 */}
        <div
          onClick={cards[0].action}
          className={`relative rounded-2xl overflow-hidden ${cards[0].bgClass} border border-pink-100 p-4 flex items-center justify-between gap-3`}
        >
          <div className="space-y-1.5 flex-1">
            <span className="inline-block px-2 py-0.5 rounded-full bg-white/85 text-[9px] font-bold uppercase text-rose-800">
              {cards[0].badge}
            </span>
            <h3 className={`text-base font-extrabold leading-tight whitespace-pre-line ${cards[0].titleColor}`}>
              {cards[0].title}
            </h3>
            <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white text-[10px] font-bold text-[#111827] shadow-2xs">
              <span>Shop Now</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
          <img
            src={cards[0].image}
            alt={cards[0].title}
            className="w-24 h-24 rounded-xl object-cover bg-white p-1 shrink-0"
          />
        </div>

        {/* Mobile Quick Filter Row (matching reference mobile bar below Influencer banner) */}
        <div className="flex items-center gap-2 py-1 overflow-x-auto scrollbar-none">
          {[
            { id: 'all', label: 'All', icon: Sparkles },
            { id: 'derm', label: 'Clinical', icon: ShieldCheck },
            { id: 'spf', label: 'Sun Care', icon: Sun },
            { id: 'hydrate', label: 'Hydration', icon: Droplets },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeMobileFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveMobileFilter(tab.id);
                  if (tab.id === 'spf') navigate('/catalog?category=Sunscreen');
                  if (tab.id === 'hydrate') navigate('/catalog?category=Moisturizers');
                  if (tab.id === 'derm') navigate('/catalog?category=Serums');
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold flex items-center space-x-1.5 shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0B1324] text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Cards 2 & 3 */}
        {cards.slice(1).map((card) => (
          <div
            key={card.id}
            onClick={card.action}
            className={`relative rounded-2xl overflow-hidden ${card.bgClass} border border-gray-100 p-4 flex items-center justify-between gap-3`}
          >
            <div className="space-y-1.5 flex-1">
              <span className="inline-block px-2 py-0.5 rounded-full bg-white/85 text-[9px] font-bold uppercase text-gray-800">
                {card.badge}
              </span>
              <h3 className={`text-base font-extrabold leading-tight whitespace-pre-line ${card.titleColor}`}>
                {card.title}
              </h3>
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white text-[10px] font-bold text-[#111827] shadow-2xs">
                <span>Shop Now</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
            <img
              src={card.image}
              alt={card.title}
              className="w-24 h-24 rounded-xl object-cover bg-white p-1 shrink-0"
            />
          </div>
        ))}
      </div>
    </section>
  );
};
