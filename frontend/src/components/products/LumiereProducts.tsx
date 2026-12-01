import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { StoreProductCard } from './StoreProductCard';

interface LumiereProductsProps {
  onOpenDetail: (productId: string) => void;
  selectedCategoryFromParent?: string;
  selectedConcernFromParent?: string | null;
  limit?: number;
}

export const LumiereProducts: React.FC<LumiereProductsProps> = ({
  onOpenDetail,
  selectedCategoryFromParent,
  selectedConcernFromParent,
  limit = 15,
}) => {
  const { products } = useShop();

  const displayedProducts = useMemo(() => {
    let result = [...products];

    if (selectedConcernFromParent) {
      const concern = selectedConcernFromParent.toLowerCase();
      result = result.filter(
        (p) =>
          p.skinType.some((st) => st.toLowerCase().includes(concern)) ||
          p.keyBenefits.some((kb) => kb.toLowerCase().includes(concern)) ||
          p.description.toLowerCase().includes(concern)
      );
    }

    if (selectedCategoryFromParent && selectedCategoryFromParent !== 'All') {
      result = result.filter((p) => p.category === selectedCategoryFromParent);
    }

    return limit > 0 ? result.slice(0, limit) : result;
  }, [products, selectedCategoryFromParent, selectedConcernFromParent, limit]);

  return (
    <section
      id="best-sellers"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Header Row matching Screenshot ("Best Sellers" + "VIEW ALL ->") */}
      <div className="flex items-center justify-between mb-5 gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Best Sellers
          </h2>
          {selectedConcernFromParent && (
            <p className="text-xs text-[#003835] font-medium mt-0.5">
              Showing solutions for: <strong>{selectedConcernFromParent}</strong>
            </p>
          )}
        </div>

        <Link
          to="/catalog"
          className="inline-flex items-center space-x-2 px-5 py-2 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[11px] font-bold uppercase tracking-wider transition-colors shrink-0"
        >
          <span>VIEW ALL</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2 Cols on Mobile, 5 Cols on Desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {displayedProducts.map((product) => (
          <StoreProductCard
            key={product.id}
            product={product}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </div>
    </section>
  );
};
