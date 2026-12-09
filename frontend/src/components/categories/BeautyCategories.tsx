import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
  const [isPaused, setIsPaused] = useState(false);

  // Seamless duplicated track so marquee glides infinitely on both mobile and desktop
  const loopedCategories = [...CATEGORIES, ...CATEGORIES];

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
      {/* Header */}
      <div className="mb-4 sm:mb-5">
        <h2 className="text-lg sm:text-2xl font-bold text-[#111827] tracking-tight">
          Explore Beauty Categories
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
          Find everything you need, from everyday essentials to professional beauty favourites, all in one place.
        </p>
      </div>

      {/* Seamless Auto-Scrolling Blush Pink Studio Cards */}
      <div
        className="relative overflow-hidden py-1"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 sm:w-12 bg-gradient-to-r from-white to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-4 sm:w-12 bg-gradient-to-l from-white to-transparent z-10" />

        <div className={`animate-marquee-categories gap-3 sm:gap-4 ${isPaused ? 'is-paused' : ''}`}>
          {loopedCategories.map((cat, idx) => (
            <button
              key={`${cat.id}-${idx}`}
              type="button"
              onClick={() => handleCardClick(cat)}
              aria-label={cat.subtitle ? `${cat.title} - ${cat.subtitle}` : cat.title}
              className="group relative shrink-0 w-[148px] sm:w-[202px] lg:w-[228px] aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-b from-[#FFE6F0] via-[#FFF2F7] to-[#FAD4E4] border border-pink-100/80 shadow-xs hover:shadow-lg transition-shadow duration-300 cursor-pointer text-center"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="w-full h-full object-cover scale-[1.03] group-hover:scale-[1.07] transition-transform duration-500"
              />

              {!cat.hasBakedTitle && (
                <div className="pointer-events-none absolute inset-x-0 top-0 pt-4 sm:pt-6 px-3 flex flex-col items-center">
                  <span
                    className="font-serif text-base sm:text-[22px] font-bold tracking-tight text-[#5B1424] leading-tight"
                    style={{ textShadow: '0 1px 0 rgba(255,255,255,0.4)' }}
                  >
                    {cat.title}
                  </span>
                  <svg
                    viewBox="0 0 120 12"
                    className="w-20 sm:w-28 h-2.5 mt-1 text-[#E65C88]"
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
