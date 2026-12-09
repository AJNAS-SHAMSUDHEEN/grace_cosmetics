import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../services/api';
import { StoreProductCard } from '../components/products/StoreProductCard';
import {
  Star,
  Search,
  X,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Check,
  DollarSign,
} from 'lucide-react';

type PriceBracket = 'all' | 'under-20' | '20-30' | '30-50' | 'above-50';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { products } = useShop();
  const { formatPrice } = useCurrency();

  // Read params from URL
  const initialCategory = searchParams.get('category') || 'All';
  const initialConcern = searchParams.get('concern') || null;
  const initialSearch = searchParams.get('search') || '';

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);
  const [activeConcern, setActiveConcern] = useState<string | null>(initialConcern);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [priceMax, setPriceMax] = useState<number>(100);
  const [priceBracket, setPriceBracket] = useState<PriceBracket>('all');
  const [minRating, setMinRating] = useState<number>(0);

  // Filter drawer & sidebar controls
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [dynamicCategories, setDynamicCategories] = useState<string[]>([]);
  const [activeBanners, setActiveBanners] = useState<any[]>([]);
  const PAGE_SIZE = 24;

  useEffect(() => {
    api.admin.getCategories().then((rows) => {
      if (Array.isArray(rows)) setDynamicCategories(rows.map((r: any) => r.name).filter(Boolean));
    }).catch(() => { });
    api.admin.getPublicBanners().then((rows) => {
      if (Array.isArray(rows)) setActiveBanners(rows.filter((b: any) => b.is_active !== false));
    }).catch(() => { });
  }, []);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, activeConcern, searchQuery, priceBracket, priceMax, minRating, sortBy]);

  // Sync state when URL params change
  useEffect(() => {
    const cat = searchParams.get('category') || 'All';
    const con = searchParams.get('concern') || null;
    const q = searchParams.get('search') || '';
    setActiveCategory(cat);
    setActiveConcern(con);
    setSearchQuery(q);
  }, [searchParams]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          'All',
          'Skincare',
          'Serums',
          'Moisturizers',
          'Cleansers',
          'Sunscreen',
          'Face Masks',
          'Beauty Essentials',
          ...dynamicCategories,
        ])
      ),
    [dynamicCategories]
  );

  const skinConcerns = [
    { label: 'All Concerns', value: null },
    { label: 'Acne & Blemishes', value: 'Acne' },
    { label: 'Hyperpigmentation', value: 'Pigmentation' },
    { label: 'Dull Skin & Radiance', value: 'Dull skin' },
    { label: 'Tan & Sun Care', value: 'Tan' },
    { label: 'Dryness & Moisture Barrier', value: 'Dryness' },
    { label: 'Fine Lines & Wrinkles', value: 'Wrinkles' },
  ];

  const priceBrackets = [
    { id: 'all' as PriceBracket, label: 'All Prices', min: 0, max: 200 },
    { id: 'under-20' as PriceBracket, label: `Under ${formatPrice(20)}`, min: 0, max: 20 },
    { id: '20-30' as PriceBracket, label: `${formatPrice(20)} to ${formatPrice(30)}`, min: 20, max: 30 },
    { id: '30-50' as PriceBracket, label: `${formatPrice(30)} to ${formatPrice(50)}`, min: 30, max: 50 },
    { id: 'above-50' as PriceBracket, label: `${formatPrice(50)} and Above`, min: 50, max: 200 },
  ];

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: products.length };
    categories.forEach((cat) => {
      if (cat !== 'All') {
        counts[cat] = products.filter((p) => p.category === cat).length;
      }
    });
    return counts;
  }, [products, categories]);

  const handleCategoryClick = (cat: string) => {
    setActiveCategory(cat);
    const newParams = new URLSearchParams(searchParams);
    if (cat === 'All') {
      newParams.delete('category');
    } else {
      newParams.set('category', cat);
    }
    setSearchParams(newParams);
  };

  const handleConcernClick = (conValue: string | null) => {
    setActiveConcern(conValue);
    const newParams = new URLSearchParams(searchParams);
    if (!conValue) {
      newParams.delete('concern');
    } else {
      newParams.set('concern', conValue);
    }
    setSearchParams(newParams);
  };

  const handlePriceBracketClick = (bracket: PriceBracket) => {
    setPriceBracket(bracket);
    const found = priceBrackets.find((b) => b.id === bracket);
    if (found && bracket !== 'all') {
      setPriceMax(found.max);
    } else if (bracket === 'all') {
      setPriceMax(100);
    }
  };

  const resetAllFilters = () => {
    setActiveCategory('All');
    setActiveConcern(null);
    setSearchQuery('');
    setPriceMax(100);
    setPriceBracket('all');
    setMinRating(0);
    setSortBy('featured');
    setSearchParams({});
  };

  // Active filter counter
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (activeCategory !== 'All') count++;
    if (activeConcern !== null) count++;
    if (priceBracket !== 'all' || priceMax < 100) count++;
    if (minRating > 0) count++;
    if (searchQuery.trim() !== '') count++;
    return count;
  }, [activeCategory, activeConcern, priceBracket, priceMax, minRating, searchQuery]);

  // Filter & sort products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (activeCategory !== 'All') {
      result = result.filter((p) => p.category === activeCategory);
    }

    if (activeConcern) {
      const c = activeConcern.toLowerCase();
      result = result.filter(
        (p) =>
          p.skinType.some((st) => st.toLowerCase().includes(c)) ||
          p.keyBenefits.some((kb) => kb.toLowerCase().includes(c)) ||
          p.description.toLowerCase().includes(c)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subTitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.ingredientsList.some((ing) => ing.toLowerCase().includes(q))
      );
    }

    if (priceBracket !== 'all') {
      const found = priceBrackets.find((b) => b.id === priceBracket);
      if (found) {
        result = result.filter((p) => p.price >= found.min && p.price <= found.max);
      }
    } else if (priceMax < 100) {
      result = result.filter((p) => p.price <= priceMax);
    }

    if (minRating > 0) {
      result = result.filter((p) => p.rating >= minRating);
    }

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b.tag === 'Best Seller' ? 1 : 0) - (a.tag === 'Best Seller' ? 1 : 0));
        break;
    }

    return result;
  }, [products, activeCategory, activeConcern, searchQuery, priceBracket, priceMax, minRating, sortBy]);

  // Reusable Filter Sidebar/Drawer Content
  const renderFilterPanel = () => (
    <div className="space-y-6 text-[#111827]">
      {/* Sidebar Header with Reset */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <div className="flex items-center space-x-2">
          <SlidersHorizontal className="w-4 h-4 text-[#003835]" />
          <h2 className="text-base font-bold text-[#111827]">Filters</h2>
          {activeFiltersCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#003835] text-white">
              {activeFiltersCount}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs text-[#003835] hover:underline font-semibold flex items-center space-x-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset All</span>
          </button>
        )}
      </div>

      {/* 1. Price Filter */}
      <div className="space-y-3 pb-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Price Range
          </span>
          <span className="text-xs font-bold text-[#003835]">
            {priceBracket !== 'all'
              ? priceBrackets.find((b) => b.id === priceBracket)?.label
              : `Up to ${formatPrice(priceMax)}`}
          </span>
        </div>

        <div className="space-y-2">
          <input
            type="range"
            min="15"
            max="100"
            step="5"
            value={priceMax}
            onChange={(e) => {
              setPriceMax(Number(e.target.value));
              setPriceBracket('all');
            }}
            className="w-full accent-[#003835] cursor-pointer h-1.5 bg-gray-200 rounded-lg"
          />
          <div className="flex justify-between text-[11px] text-gray-500">
            <span>{formatPrice(15)}</span>
            <span>{formatPrice(50)}</span>
            <span>{formatPrice(100)}+</span>
          </div>
        </div>

        <div className="space-y-1.5 pt-2">
          {priceBrackets.map((bracket) => {
            const isSelected = priceBracket === bracket.id;
            return (
              <button
                key={bracket.id}
                type="button"
                onClick={() => handlePriceBracketClick(bracket.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer text-left ${isSelected
                  ? 'bg-[#E6F4F1] text-[#003835] font-semibold border border-[#003835]/20'
                  : 'text-gray-700 hover:bg-gray-50 border border-transparent'
                  }`}
              >
                <span>{bracket.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#003835]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Category Filter */}
      <div className="space-y-3 pb-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Category
          </span>
          {activeCategory !== 'All' && (
            <button
              type="button"
              onClick={() => handleCategoryClick('All')}
              className="text-[11px] text-[#003835] hover:underline font-medium"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all cursor-pointer ${isSelected
                  ? 'bg-[#003835] text-white font-semibold shadow-2xs'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <span className="truncate">{cat}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'text-gray-500 bg-gray-100'
                    }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Skin Concern Filter */}
      <div className="space-y-3 pb-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Skin Concern
          </span>
          {activeConcern && (
            <button
              type="button"
              onClick={() => handleConcernClick(null)}
              className="text-[11px] text-[#003835] hover:underline font-medium"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1">
          {skinConcerns.map((con) => {
            const isSelected =
              (con.value === null && !activeConcern) || activeConcern === con.value;
            return (
              <button
                key={con.label}
                type="button"
                onClick={() => handleConcernClick(con.value)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${isSelected
                  ? 'bg-[#E6F4F1] text-[#003835] font-semibold border border-[#003835]/20'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <span className="truncate">{con.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#003835]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Customer Rating Filter */}
      <div className="space-y-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
          Customer Rating
        </span>
        <div className="space-y-1.5">
          {[
            { stars: 4.8, label: '4.8★ & above' },
            { stars: 4.5, label: '4.5★ & above' },
            { stars: 4.0, label: '4.0★ & above' },
            { stars: 0, label: 'All Ratings' },
          ].map((item) => {
            const isSelected = minRating === item.stars;
            return (
              <button
                key={item.stars}
                type="button"
                onClick={() => setMinRating(item.stars)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${isSelected
                  ? 'bg-[#E6F4F1] text-[#003835] font-semibold border border-[#003835]/20'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <div className="flex items-center space-x-1.5">
                  {item.stars > 0 ? (
                    <>
                      <div className="flex items-center text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < Math.floor(item.stars) ? 'fill-current' : 'text-gray-300'
                              }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs">{item.label}</span>
                    </>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#003835]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Breadcrumb Navigation */}
      <nav className="text-xs text-gray-500 mb-3 flex items-center space-x-2">
        <Link to="/" className="hover:text-[#003835] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#111827] font-medium">Catalog</span>
        {activeCategory !== 'All' && (
          <>
            <span>/</span>
            <span className="text-[#003835] font-semibold">{activeCategory}</span>
          </>
        )}
      </nav>

      {/* Dynamic Promotional Banner from Admin */}
      {activeBanners.length > 0 && (
        <div className="mb-6 rounded-2xl bg-gradient-to-r from-[#003835] to-[#0B1324] text-white p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 block">
              Featured Promotion
            </span>
            <h2 className="font-serif text-base sm:text-lg font-bold">{activeBanners[0].title}</h2>
            {activeBanners[0].subtitle && (
              <p className="text-xs text-gray-200 mt-0.5">{activeBanners[0].subtitle}</p>
            )}
          </div>
          {activeBanners[0].link_url && (
            <Link
              to={activeBanners[0].link_url}
              className="px-4 py-2 rounded-full bg-white text-[#003835] text-xs font-bold uppercase tracking-wider shrink-0 text-center hover:bg-emerald-50 transition-colors"
            >
              Explore Now
            </Link>
          )}
        </div>
      )}

      {/* Page Title & Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
            All Products & Formulations
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1 max-w-2xl">
            Science-backed dermatological skincare, active cellular serums, and everyday radiance essentials.
          </p>
        </div>
        <span className="text-xs text-gray-500 font-medium whitespace-nowrap">
          Showing <strong>{filteredProducts.length}</strong> products
        </span>
      </div>

      {/* Top Filter & Search Action Bar */}
      <div className="mb-6 space-y-3">
        <div className="flex items-center gap-3">
          {/* Side Filter Toggle Button */}
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setIsMobileDrawerOpen(true);
              } else {
                setIsDesktopSidebarOpen(!isDesktopSidebarOpen);
              }
            }}
            className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all cursor-pointer shadow-2xs border ${activeFiltersCount > 0
              ? 'bg-[#0B1324] text-white border-[#0B1324]'
              : 'bg-white text-[#111827] border-gray-200 hover:border-[#003835]'
              }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full bg-white text-[#0B1324] text-[10px] font-bold flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search formulations, brands, active ingredients..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                const newParams = new URLSearchParams(searchParams);
                if (e.target.value) {
                  newParams.set('search', e.target.value);
                } else {
                  newParams.delete('search');
                }
                setSearchParams(newParams);
              }}
              className="w-full pl-10 pr-9 py-2.5 rounded-full bg-white border border-gray-200 text-xs text-[#111827] placeholder:text-gray-400 focus:outline-none focus:border-[#003835] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  const newParams = new URLSearchParams(searchParams);
                  newParams.delete('search');
                  setSearchParams(newParams);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort By Dropdown */}
          <div className="relative shrink-0 hidden sm:block">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="appearance-none bg-white border border-gray-200 rounded-full pl-4 pr-9 py-2.5 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#003835] cursor-pointer"
            >
              <option value="featured">Sort by: Featured</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Mobile Sort By */}
        <div className="sm:hidden flex items-center justify-between pt-1">
          <span className="text-xs text-gray-500">
            {filteredProducts.length} items found
          </span>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="appearance-none bg-white border border-gray-200 rounded-full pl-3 pr-8 py-1.5 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#003835]"
            >
              <option value="featured">Featured</option>
              <option value="rating">Top Rated</option>
              <option value="price-asc">Price: Low</option>
              <option value="price-desc">Price: High</option>
            </select>
            <ChevronDown className="w-3 h-3 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-gray-600">
            <span className="text-[11px] font-semibold text-[#111827]">Active Filters:</span>
            {activeCategory !== 'All' && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>Category: {activeCategory}</span>
                <button type="button" onClick={() => handleCategoryClick('All')}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {activeConcern && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>Concern: {activeConcern}</span>
                <button type="button" onClick={() => handleConcernClick(null)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {priceBracket !== 'all' && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>Price: {priceBrackets.find((b) => b.id === priceBracket)?.label}</span>
                <button type="button" onClick={() => handlePriceBracketClick('all')}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {priceBracket === 'all' && priceMax < 100 && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>Under ${priceMax}</span>
                <button type="button" onClick={() => setPriceMax(100)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {minRating > 0 && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>{minRating}★ & Above</span>
                <button type="button" onClick={() => setMinRating(0)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-medium text-[11px] border border-[#003835]/20">
                <span>Search: "{searchQuery}"</span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    const newParams = new URLSearchParams(searchParams);
                    newParams.delete('search');
                    setSearchParams(newParams);
                  }}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-[11px] text-[#003835] hover:underline font-semibold ml-1"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Main Content Layout: Side Filter Panel + Product Grid */}
      <div className="flex gap-8 items-start">
        {isDesktopSidebarOpen && (
          <aside className="hidden lg:block w-72 shrink-0 sticky top-28 bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs">
            {renderFilterPanel()}
          </aside>
        )}

        <div className="flex-1 min-w-0">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 p-8 space-y-4">
              <p className="text-base font-bold text-[#111827]">
                No products matched your criteria.
              </p>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Try adjusting your search terms, changing price range, or resetting filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-6 py-2.5 rounded-full bg-[#0B1324] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#003835] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 ${isDesktopSidebarOpen
                  ? 'sm:grid-cols-2 lg:grid-cols-4'
                  : 'sm:grid-cols-3 lg:grid-cols-5'
                  } gap-3 sm:gap-4`}
              >
                {filteredProducts
                  .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                  .map((p) => (
                    <StoreProductCard
                      key={p.id}
                      product={p}
                      onOpenDetail={(id) => navigate(`/product/${id}`)}
                    />
                  ))}
              </div>

              {filteredProducts.length > PAGE_SIZE && (
                <div className="mt-8 flex items-center justify-center space-x-2 text-xs">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="px-4 py-2 rounded-full border border-gray-200 bg-white font-semibold disabled:opacity-40 hover:border-[#003835] cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 font-semibold text-gray-600">
                    Page {currentPage} of {Math.ceil(filteredProducts.length / PAGE_SIZE)}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= Math.ceil(filteredProducts.length / PAGE_SIZE)}
                    onClick={() => {
                      setCurrentPage((p) => p + 1);
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className="px-4 py-2 rounded-full border border-gray-200 bg-white font-semibold disabled:opacity-40 hover:border-[#003835] cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {/* Under Page Quick Price Filter Section */}
          <div className="mt-12 p-6 sm:p-8 bg-[#F8FAFC] rounded-2xl border border-gray-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#111827] flex items-center space-x-2">
                  <DollarSign className="w-5 h-5 text-[#003835]" />
                  <span>Shop by Price Range</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Browse authentic skincare tailored to your personal beauty budget.
                </p>
              </div>
              {priceBracket !== 'all' && (
                <button
                  type="button"
                  onClick={() => handlePriceBracketClick('all')}
                  className="text-xs font-semibold text-[#003835] hover:underline"
                >
                  View All Prices
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'under-20' as PriceBracket, label: `Under ${formatPrice(20)}`, desc: 'Everyday budget picks' },
                { id: '20-30' as PriceBracket, label: `${formatPrice(20)} – ${formatPrice(30)}`, desc: 'Korean best sellers' },
                { id: '30-50' as PriceBracket, label: `${formatPrice(30)} – ${formatPrice(50)}`, desc: 'Targeted serums & treatments' },
                { id: 'above-50' as PriceBracket, label: `${formatPrice(50)}+`, desc: 'Complete luxury routines' },
              ].map((bracket) => {
                const active = priceBracket === bracket.id;
                return (
                  <button
                    key={bracket.id}
                    type="button"
                    onClick={() => {
                      handlePriceBracketClick(bracket.id);
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                    className={`p-4 rounded-xl text-left transition-all border cursor-pointer ${active
                      ? 'bg-[#003835] text-white border-[#003835] shadow-md'
                      : 'bg-white text-[#111827] border-gray-200 hover:border-[#003835]'
                      }`}
                  >
                    <span className="block text-sm font-bold">{bracket.label}</span>
                    <span
                      className={`block text-[11px] mt-0.5 ${active ? 'text-emerald-100' : 'text-gray-500'
                        }`}
                    >
                      {bracket.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileDrawerOpen(false)}
          />

          <div className="relative ml-auto w-full max-w-xs sm:max-w-sm bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <SlidersHorizontal className="w-4 h-4 text-[#003835]" />
                <span className="font-bold text-base text-[#111827]">Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#003835] text-white">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1 rounded-full text-gray-400 hover:text-black hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">{renderFilterPanel()}</div>

            <div className="p-4 border-t border-gray-100 bg-white flex items-center space-x-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 py-2.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-[#0B1324] text-white text-xs font-bold hover:bg-[#003835] transition-colors shadow-xs"
              >
                Apply ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
