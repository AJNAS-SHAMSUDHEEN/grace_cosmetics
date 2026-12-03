import React from 'react';
import { useNavigate } from 'react-router-dom';

interface BeautyCategoriesProps {
  onSelectCategory: (categoryKey: string) => void;
}

export const BeautyCategories: React.FC<BeautyCategoriesProps> = ({
  onSelectCategory,
}) => {
  const navigate = useNavigate();

  const categories = [
    {
      id: 'skin-care',
      title: 'Skin Care',
      href: '/catalog?category=Skincare',
      image:
        'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      gradient: 'from-[#FFE4EE] via-[#FFF0F6] to-[#FAD3E2]',
    },
    {
      id: 'face-care',
      title: 'Face Care',
      href: '/catalog?category=Cleansers',
      image:
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80',
      gradient: 'from-[#FCE7F3] via-[#FDF2F8] to-[#FBCFE8]',
    },
    {
      id: 'eye-care',
      title: 'Eye Care',
      href: '/catalog?search=Eye',
      image: '/products/abib-glutathiosome-dark-spot-serum.jpg',
      gradient: 'from-[#FFE4EE] via-[#FFF1F5] to-[#FBD6E4]',
    },
    {
      id: 'hair-care',
      title: 'Hair Care',
      href: '/catalog?search=Skala',
      image:
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      gradient: 'from-[#FDE8F0] via-[#FFF4F8] to-[#FAD8E6]',
    },
    {
      id: 'cosmetics',
      title: 'Cosmetics',
      href: '/catalog?category=Beauty%20Essentials',
      image:
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
      gradient: 'from-[#FCE7F3] via-[#FFF0F5] to-[#F9CFE0]',
    },
  ];

  return (
    <section
      id="categories"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
          Explore Beauty Categories
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
          Find everything you need, from everyday essentials to professional beauty favourites, all in one place.
        </p>
      </div>

      {/* Horizontal Scroll on Mobile, 5-Col Studio Row on Desktop */}
      <div className="flex md:grid md:grid-cols-5 gap-3 sm:gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 snap-x scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              if (cat.href.includes('search=')) {
                navigate(cat.href);
              } else {
                const catName = new URLSearchParams(cat.href.split('?')[1]).get('category') || 'All';
                onSelectCategory(catName);
              }
            }}
            className={`group relative shrink-0 w-36 sm:w-44 md:w-auto h-48 sm:h-56 rounded-2xl bg-gradient-to-b ${cat.gradient} border border-pink-100 overflow-hidden snap-start flex flex-col justify-between p-3 sm:p-4 hover:shadow-md transition-all duration-300 cursor-pointer text-center`}
          >
            {/* Top Stylized Category Name */}
            <div className="relative z-10 pt-1">
              <span className="font-serif text-base sm:text-lg font-bold text-[#3B0A1E] group-hover:text-[#003835] transition-colors tracking-tight block leading-tight">
                {cat.title}
              </span>
            </div>

            {/* Bottom Studio Visual */}
            <div className="relative z-10 w-full h-32 sm:h-36 rounded-xl overflow-hidden bg-white/80 shadow-xs p-1.5 mt-2">
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
