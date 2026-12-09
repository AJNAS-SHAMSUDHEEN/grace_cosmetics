import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BeautyCategoriesProps {
  onSelectCategory: (categoryKey: string) => void;
}

interface CategoryCardItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  image: string;
  hasBakedTitle: boolean;
}

const CATEGORIES: CategoryCardItem[] = [
  {
    id: 'skin-care',
    title: 'Skin Care',
    href: '/catalog?category=Skincare',
    image: '/categories/skin-care.png',
    hasBakedTitle: true,
  },
  {
    id: 'eye-makeup',
    title: 'Eye Makeup',
    href: '/catalog?search=Eye',
    image: '/categories/eye-makeup.png',
    hasBakedTitle: true,
  },
  {
    id: 'hair-care',
    title: 'Hair Care',
    href: '/catalog?search=Skala',
    image: '/categories/hair-care.png',
    hasBakedTitle: true,
  },
  {
    id: 'beauty-accessories',
    title: 'Beauty Accessories',
    subtitle: 'Tools',
    href: '/catalog?category=Beauty%20Essentials',
    image: '/categories/beauty-accessories.png',
    hasBakedTitle: true,
  },
  {
    id: 'machines',
    title: 'Machines',
    href: '/catalog?search=Booster%20Pro',
    image: '/categories/machines.png',
    hasBakedTitle: true,
  },
  {
    id: 'face-care',
    title: 'Face Care',
    href: '/catalog?category=Cleansers',
    image: '/categories/face-care.jpg',
    hasBakedTitle: false,
  },
  {
    id: 'bath-body',
    title: 'Bath & Body',
    href: '/catalog?search=Body',
    image: '/categories/fragrance-body.jpg',
    hasBakedTitle: false,
  },
];

export const BeautyCategories: React.FC<BeautyCategoriesProps> = ({
  onSelectCategory,
}) => {
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Duplicate list so interval auto-scroll loops forward seamlessly without snapping back
  const loopedCategories = [...CATEGORIES, ...CATEGORIES];

  const getStepWidth = () => {
    const track = trackRef.current;
    if (!track || !track.firstElementChild) return 240;
    const firstCard = track.firstElementChild as HTMLElement;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap || '16') || 16;
    return firstCard.offsetWidth + gap;
  };

  const scrollStep = (direction: 'left' | 'right') => {
    const track = trackRef.current;
    if (!track) return;
    const step = getStepWidth();
    const halfWidth = track.scrollWidth / 2;

    if (direction === 'right') {
      if (track.scrollLeft >= halfWidth - 4) {
        track.scrollTo({ left: track.scrollLeft - halfWidth, behavior: 'auto' });
      }
      track.scrollBy({ left: step, behavior: 'smooth' });
    } else {
      if (track.scrollLeft <= 4) {
        track.scrollTo({ left: halfWidth, behavior: 'auto' });
      }
      track.scrollBy({ left: -step, behavior: 'smooth' });
    }
  };

  // Interval auto-scroll every 2.8 seconds when not hovered or touched
  useEffect(() => {
    if (isPaused) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      scrollStep('right');
    }, 2800);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handleCardClick = (cat: CategoryCardItem) => {
    if (cat.href.includes('search=')) {
      navigate(cat.href);
    } else {
      const catName = new URLSearchParams(cat.href.split('?')[1]).get('category') || 'All';
      onSelectCategory(catName);
    }
  };

  return (
    <section
      id="categories"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9"
    >
      {/* Header + Subtle Scroll Controls */}
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Explore Beauty Categories
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Find everything you need, from everyday essentials to professional beauty favourites, all in one place.
          </p>
        </div>

        <div className="hidden sm:flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollStep('left')}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            aria-label="Scroll categories left"
            className="w-8 h-8 rounded-full border border-pink-200 bg-white hover:bg-[#FFF0F6] text-[#5B1424] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollStep('right')}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            aria-label="Scroll categories right"
            className="w-8 h-8 rounded-full border border-pink-200 bg-white hover:bg-[#FFF0F6] text-[#5B1424] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Auto-Scrolling Blush Pink Studio Cards */}
      <div
        className="relative"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div
          ref={trackRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto scrollbar-none snap-x snap-mandatory py-1"
        >
          {loopedCategories.map((cat, idx) => (
            <button
              key={`${cat.id}-${idx}`}
              type="button"
              onClick={() => handleCardClick(cat)}
              aria-label={cat.subtitle ? `${cat.title} - ${cat.subtitle}` : cat.title}
              className="group relative shrink-0 w-[166px] sm:w-[208px] lg:w-[232px] aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-b from-[#FFE6F0] via-[#FFF2F7] to-[#FAD4E4] border border-pink-100/80 shadow-xs hover:shadow-lg transition-all duration-300 snap-start cursor-pointer text-center"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="w-full h-full object-cover scale-[1.03] group-hover:scale-[1.07] transition-transform duration-500"
              />

              {/* Crisp Serif Title Overlay for studio cards without baked typography */}
              {!cat.hasBakedTitle && (
                <div className="pointer-events-none absolute inset-x-0 top-0 pt-5 sm:pt-6 px-3 flex flex-col items-center">
                  <span
                    className="font-serif text-lg sm:text-[22px] font-bold tracking-tight text-[#5B1424] leading-tight"
                    style={{ textShadow: '0 1px 0 rgba(255,255,255,0.4)' }}
                  >
                    {cat.title}
                  </span>
                  <svg
                    viewBox="0 0 120 12"
                    className="w-24 sm:w-28 h-2.5 mt-1 text-[#E65C88]"
                    fill="none"
                  >
                    <path
                      d="M8 10C38 2 82 2 112 10"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
