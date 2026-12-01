import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LumiereHero } from '../components/hero/LumiereHero';
import { BeautyCategories } from '../components/categories/BeautyCategories';
import { TargetedSolutions } from '../components/solutions/TargetedSolutions';
import { SkinConcerns } from '../components/concerns/SkinConcerns';
import { SkincareRituals } from '../components/rituals/SkincareRituals';
import { LumiereProducts } from '../components/products/LumiereProducts';
import { TopBrands } from '../components/brands/TopBrands';

interface HomePageProps {
  onOpenDetailModal: (id: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenDetailModal: _ }) => {
  const navigate = useNavigate();

  const handleSelectCategory = (categoryName: string) => {
    navigate(`/catalog?category=${encodeURIComponent(categoryName)}`);
  };

  const handleSelectConcern = (concernName: string) => {
    if (concernName) {
      navigate(`/catalog?concern=${encodeURIComponent(concernName)}`);
    } else {
      navigate('/catalog');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* 1. Promotional Pastel Lavender Banner Hero */}
      <LumiereHero
        onShopNow={() => navigate('/catalog')}
        onOpenDetail={(id) => navigate(`/product/${id}`)}
      />

      {/* 2. Explore Beauty Categories */}
      <BeautyCategories onSelectCategory={handleSelectCategory} />

      {/* 3. Targeted Solutions */}
      <TargetedSolutions onShopCollection={() => navigate('/solutions')} />

      {/* 4. Find the Right Care for Your Skin */}
      <SkinConcerns
        selectedConcern={null}
        onSelectConcern={handleSelectConcern}
      />

      {/* 5. Skincare Rituals */}
      <SkincareRituals onSelectStep={handleSelectCategory} />

      {/* 6. Best Sellers (5-Col Desktop / 2-Col Mobile Grid) */}
      <LumiereProducts
        limit={15}
        onOpenDetail={(id) => navigate(`/product/${id}`)}
      />

      {/* 7. Top Brands */}
      <TopBrands />
    </div>
  );
};
