import React from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCurrency } from '../../context/CurrencyContext';

interface StoreProductCardProps {
  product: Product;
  onOpenDetail: (productId: string) => void;
}

export const StoreProductCard: React.FC<StoreProductCardProps> = ({
  product,
  onOpenDetail,
}) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { formatPrice } = useCurrency();
  const inWishlist = isInWishlist(product.id);

  const hasDiscount =
    typeof product.originalPrice === 'number' &&
    product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) * 100
      )
    : 0;

  const isInStock = product.inStock !== false;

  return (
    <div className="group bg-white rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden">
      {/* Studio Gray Image Container */}
      <div
        onClick={() => onOpenDetail(product.id)}
        className="relative aspect-square w-full bg-[#F6F6F6] p-4 flex items-center justify-center cursor-pointer overflow-hidden"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-contain mix-blend-multiply transform duration-300 group-hover:scale-105"
        />

        {/* Top-Left Red Discount Badge (or New/Tag pill) */}
        {discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#DC2626] text-white text-[9px] font-bold uppercase tracking-wide shadow-2xs">
            {discountPercent}% OFF
          </span>
        ) : product.tag ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#DC2626] text-white text-[9px] font-bold uppercase tracking-wide shadow-2xs">
            {product.tag}
          </span>
        ) : null}

        {/* Top-Right Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
            inWishlist
              ? 'bg-rose-50 text-[#DC2626]'
              : 'bg-white text-gray-400 hover:text-[#DC2626]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Info */}
      <div className="p-3 flex-1 flex flex-col justify-between space-y-2.5">
        <div className="space-y-1">
          <h3
            onClick={() => onOpenDetail(product.id)}
            className="text-xs sm:text-[13px] font-semibold text-[#111827] group-hover:text-[#003835] transition-colors line-clamp-2 min-h-[2.3em] leading-snug cursor-pointer"
          >
            {product.name}
          </h3>

          {/* Star Rating */}
          <div className="flex items-center space-x-1">
            <div className="flex items-center text-amber-400">
              {[...Array(5)].map((_, idx) => (
                <Star
                  key={idx}
                  className={`w-2.5 h-2.5 ${
                    idx < Math.round(product.rating || 5)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className="text-[10px] text-gray-400 font-medium">
              ({product.reviewCount || 0})
            </span>
          </div>

          {/* Price */}
          <div className="flex items-baseline space-x-1.5 pt-0.5">
            <span className="text-sm font-bold text-[#111827]">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-gray-400 line-through">
                {formatPrice(product.originalPrice!)}
              </span>
            )}
          </div>
        </div>

        {/* Add to Cart + Stock */}
        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            disabled={!isInStock}
            onClick={() => addToCart(product, 1)}
            className={`w-full py-2 rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
              isInStock
                ? 'bg-[#0B1324] hover:bg-[#003835] text-white'
                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
            }`}
          >
            <ShoppingCart className="w-3 h-3" />
            <span>{isInStock ? 'ADD TO CART' : 'OUT OF STOCK'}</span>
          </button>

          <div className="flex items-center space-x-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isInStock ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span
              className={`text-[9px] font-bold uppercase tracking-wider ${
                isInStock ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {isInStock ? 'IN STOCK' : 'OUT OF STOCK'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
