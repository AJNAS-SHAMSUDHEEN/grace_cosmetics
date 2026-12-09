import React, { useEffect, useRef, useState } from 'react';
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
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const cards = [
    {
      id: 'influencers',
      badge: 'VIRAL FAVORITES',
      title: "INFLUENCERS'\nFAVOURITES",
      subtitle: 'Trending viral K-Beauty picks & creator must-haves.',
      bgClass: 'bg-gradient-to-br from-[#FBCFE8] via-[#FCE7F3] to-[#F9A8D4]',
      titleColor: 'text-[#831843]',
      subtitleColor: 'text-[#6D2849]',
      image: '/products/excel-anua-peach-70-niacin-serum-338d50.jpeg',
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
      image: '/products/excel-anua-barrier-reboot-daily-moisturize-3b1d81.jpeg',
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

  // Auto-advance one card at a time smoothly in Mobile Horizontal Carousel
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % cards.length;
        const track = mobileTrackRef.current;
        if (track && track.children[next]) {
          const targetEl = track.children[next] as HTMLElement;
          track.scrollTo({ left: targetEl.offsetLeft, behavior: 'smooth' });
        }
        return next;
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isPaused, cards.length]);

  const handleDotClick = (idx: number) => {
    setActiveSlide(idx);
    const track = mobileTrackRef.current;
    if (track && track.children[idx]) {
      const targetEl = track.children[idx] as HTMLElement;
      track.scrollTo({ left: targetEl.offsetLeft, behavior: 'smooth' });
    }
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || track.children.length === 0) return;
    const firstCard = track.children[0] as HTMLElement;
    const step = firstCard.offsetWidth + 12;
    const idx = Math.min(cards.length - 1, Math.max(0, Math.round(track.scrollLeft / step)));
    setActiveSlide(idx);
  };

  return (
    <section
      id="solutions"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-5 gap-2.5 sm:gap-3">
        <div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#111827] tracking-tight">
            Targeted Solutions
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Discover expert formulas, engineered to address your unique skin concerns.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onShopCollection('All')}
          className="inline-flex items-center space-x-2 px-4 sm:px-5 py-2 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors self-start sm:self-auto cursor-pointer"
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

            <div className="w-28 h-32 rounded-xl overflow-hidden bg-white/85 p-1.5 shrink-0 shadow-xs">
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                className="w-full h-full object-contain rounded-lg group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        ))}
      </div>

      {/* MOBILE HORIZONTAL AUTO-SCROLLING SLIDER (One Card After Another) */}
      <div className="md:hidden space-y-3">
        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="flex gap-3 overflow-x-auto scrollbar-none pb-1"
        >
          {cards.map((card) => (
            <div
              key={card.id}
              onClick={card.action}
              className={`relative shrink-0 w-[86%] sm:w-[70%] rounded-2xl overflow-hidden ${card.bgClass} border border-gray-100 p-4 flex items-center justify-between gap-3 h-36 cursor-pointer`}
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-full bg-white/85 text-[9px] font-bold uppercase text-gray-800">
                  {card.badge}
                </span>
                <h3 className={`text-sm font-extrabold leading-tight whitespace-pre-line ${card.titleColor}`}>
                  {card.title}
                </h3>
                <p className={`text-[10px] line-clamp-2 ${card.subtitleColor}`}>
                  {card.subtitle}
                </p>
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white text-[10px] font-bold text-[#111827] shadow-2xs">
                  <span>Shop Now</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <div className="w-24 h-24 rounded-xl overflow-hidden bg-white/90 p-1.5 shrink-0 shadow-2xs">
                <img
                  src={card.image}
                  alt={card.title}
                  loading="lazy"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Slide Progress Dots */}
        <div className="flex items-center justify-center space-x-1.5">
          {cards.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              onClick={() => handleDotClick(idx)}
              aria-label={`View slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                activeSlide === idx ? 'w-5 bg-[#003835]' : 'w-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>

        {/* Compact Mobile Quick Filter Row */}
        <div className="flex items-center gap-2 pt-0.5 overflow-x-auto scrollbar-none">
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
                  if (tab.id === 'all') navigate('/catalog');
                  if (tab.id === 'spf') navigate('/catalog?category=Sunscreen');
                  if (tab.id === 'hydrate') navigate('/catalog?category=Moisturizers');
                  if (tab.id === 'derm') navigate('/catalog?category=Serums');
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold flex items-center space-x-1.5 shrink-0 transition-colors cursor-pointer ${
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
      </div>
    </section>
  );
};
