import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  Menu,
  X,
  User,
  Shield,
  Package,
  LogOut,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useCurrency, CURRENCY_OPTIONS, CurrencyCode } from '../../context/CurrencyContext';
import { MEGA_MENU_CATEGORIES, TopCategoryNav } from '../../data/megaMenuCategories';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
}) => {
  const { totalItems } = useCart();
  const { wishlistIds } = useWishlist();
  const { user, isAdmin, openLoginModal, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Desktop hover Mega Menu state
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  // Mobile click-to-expand category state (both strip under header & inside hamburger drawer)
  const [mobileExpandedCatId, setMobileExpandedCatId] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (mobileBarRef.current && !mobileBarRef.current.contains(e.target as Node)) {
        setMobileExpandedCatId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route navigation
  useEffect(() => {
    setHoveredCatId(null);
    setMobileExpandedCatId(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleDesktopSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      onOpenSearch();
    }
  };

  const activeHoveredCategory: TopCategoryNav | undefined = MEGA_MENU_CATEGORIES.find(
    (c) => c.id === hoveredCatId
  );

  const activeMobileCategory: TopCategoryNav | undefined = MEGA_MENU_CATEGORIES.find(
    (c) => c.id === mobileExpandedCatId
  );

  return (
    <header
      className="sticky top-0 z-50 w-full shadow-xs"
      onMouseLeave={() => setHoveredCatId(null)}
    >
      {/* TOP BAR: Deep Emerald Teal (#003835) */}
      <div className="bg-[#003835] text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* MOBILE LEFT: Hamburger + Search */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(!mobileMenuOpen);
                setMobileExpandedCatId(null);
              }}
              className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* BRAND LOGO */}
          <Link to="/" className="flex items-center space-x-2.5 group shrink-0">
            <img
              src="/logo/grace_logo.PNG"
              alt="Grace Beauty Store"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover border border-white/30 shadow-2xs"
            />
            <div className="flex flex-col leading-none">
              <span className="text-base sm:text-xl font-extrabold tracking-tight text-white">
                Grace Beauty
              </span>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.2em] text-emerald-200/80 font-semibold mt-0.5">
                100% Original Store
              </span>
            </div>
          </Link>

          {/* DESKTOP CENTER: Pill Search Bar */}
          <form
            onSubmit={handleDesktopSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl mx-auto relative"
          >
            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for skincare, serums, brands, or concerns..."
              className="w-full h-9 pl-10 pr-24 rounded-full bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-shadow"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 bottom-1 px-4 rounded-full bg-[#0B1324] hover:bg-[#002C2A] text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* RIGHT ACTIONS: Currency Switcher, Wishlist (desktop), Cart, Account */}
          <div className="flex items-center space-x-2.5 sm:space-x-4 shrink-0">
            <label className="sr-only" htmlFor="navbar-currency-select">Select Currency</label>
            <select
              id="navbar-currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              aria-label="Currency selector"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/25 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide focus:outline-none focus:ring-1 focus:ring-white cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="text-[#111827] bg-white">
                  {opt.shortLabel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenWishlist}
              className="hidden sm:flex flex-col items-center text-white/90 hover:text-white transition-colors relative cursor-pointer"
              aria-label="Wishlist"
            >
              <div className="relative">
                <Heart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold flex items-center justify-center">
                    {wishlistIds.length}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-0.5 hidden md:block">Wishlist</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="flex flex-col items-center text-white/90 hover:text-white transition-colors relative cursor-pointer"
              aria-label="Cart"
            >
              <div className="relative">
                <ShoppingCart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-0.5 hidden md:block">Cart</span>
            </button>

            <div className="relative" ref={dropdownRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex flex-col items-center text-white/90 hover:text-white transition-colors cursor-pointer"
                  aria-label="Account"
                >
                  <div className="flex items-center space-x-1">
                    <div className="w-5 h-5 rounded-full bg-white text-[#003835] text-[10px] font-extrabold flex items-center justify-center">
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                    <ChevronDown className="w-3 h-3 hidden md:inline" />
                  </div>
                  <span className="text-[10px] font-medium mt-0.5 hidden md:block max-w-[64px] truncate">
                    {user.displayName.split(' ')[0]}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openLoginModal}
                  className="flex flex-col items-center text-white/90 hover:text-white transition-colors cursor-pointer"
                  aria-label="Account"
                >
                  <User className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  <span className="text-[10px] font-medium mt-0.5 hidden md:block">Account</span>
                </button>
              )}

              {user && userDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-56 bg-white rounded-2xl border border-gray-200 p-2 shadow-xl z-50 text-xs text-gray-800">
                  <div className="px-3 py-2 border-b border-gray-100 mb-1">
                    <span className="font-bold text-gray-900 block truncate">{user.displayName}</span>
                    <span className="text-[11px] text-gray-500 block truncate">{user.email}</span>
                    {isAdmin && (
                      <span className="inline-block mt-1 text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                        Store Administrator
                      </span>
                    )}
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-xl text-gray-700 hover:text-[#003835] hover:bg-gray-50 transition-colors"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>My Profile & Orders</span>
                  </Link>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center space-x-2 px-3 py-2 rounded-xl text-amber-900 bg-amber-50/70 hover:bg-amber-100/70 transition-colors font-semibold mt-0.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-amber-700" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}

                  <div className="pt-1 mt-1 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setUserDropdownOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP CATEGORY STRIP WITH HOVER MEGA MENU */}
      <nav className="hidden md:block relative bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center space-x-5 lg:space-x-7 h-11 overflow-x-auto scrollbar-none">
            {MEGA_MENU_CATEGORIES.map((cat) => {
              const isHovered = hoveredCatId === cat.id;
              return (
                <div
                  key={cat.id}
                  onMouseEnter={() => setHoveredCatId(cat.id)}
                  className="h-full flex items-center"
                >
                  <Link
                    to={cat.to}
                    onClick={() => setHoveredCatId(null)}
                    className={`text-[11px] font-semibold tracking-[0.08em] uppercase whitespace-nowrap py-2.5 border-b-2 transition-colors ${
                      isHovered
                        ? 'text-[#8B1E3F] border-[#8B1E3F]'
                        : 'text-[#374151] hover:text-[#8B1E3F] border-transparent'
                    }`}
                  >
                    {cat.label}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* FULL-WIDTH HOVER MEGA MENU DROPDOWN PANEL */}
        {activeHoveredCategory && (
          <div
            onMouseEnter={() => setHoveredCatId(activeHoveredCategory.id)}
            onMouseLeave={() => setHoveredCatId(null)}
            className="absolute left-0 right-0 top-full bg-white border-b border-gray-200 shadow-[0_18px_40px_rgba(0,0,0,0.08)] z-50"
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-10 py-7">
              <div
                className={`grid gap-8 ${
                  activeHoveredCategory.columns.length >= 5
                    ? 'grid-cols-5'
                    : activeHoveredCategory.columns.length === 4
                    ? 'grid-cols-4'
                    : activeHoveredCategory.columns.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2'
                }`}
              >
                {activeHoveredCategory.columns.map((col) => (
                  <div key={col.heading} className="space-y-3">
                    <Link
                      to={col.to}
                      onClick={() => setHoveredCatId(null)}
                      className="block text-[13px] font-bold text-[#8B1E3F] hover:text-[#003835] transition-colors"
                    >
                      {col.heading}
                    </Link>
                    <ul className="space-y-2">
                      {col.items.map((sub) => (
                        <li key={sub.label}>
                          <Link
                            to={sub.to}
                            onClick={() => setHoveredCatId(null)}
                            className="text-xs text-[#4B5563] hover:text-[#111827] hover:underline transition-colors block"
                          >
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* MOBILE CATEGORY BAR (TAP TO EXPAND SUBCATEGORIES BELOW) */}
      <div ref={mobileBarRef} className="md:hidden relative bg-white border-b border-gray-200">
        <div className="flex items-center space-x-2 px-3 py-2 overflow-x-auto scrollbar-none">
          {MEGA_MENU_CATEGORIES.map((cat) => {
            const isExpanded = mobileExpandedCatId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setMobileExpandedCatId(isExpanded ? null : cat.id)
                }
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase whitespace-nowrap shrink-0 flex items-center space-x-1 transition-colors cursor-pointer ${
                  isExpanded
                    ? 'bg-[#8B1E3F] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{cat.label}</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* MOBILE EXPANDED SUBCATEGORY PANEL */}
        {activeMobileCategory && (
          <div className="bg-white border-t border-gray-100 shadow-xl px-4 py-4 max-h-[68vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <Link
                to={activeMobileCategory.to}
                onClick={() => setMobileExpandedCatId(null)}
                className="text-xs font-extrabold uppercase tracking-wider text-[#8B1E3F] flex items-center space-x-1"
              >
                <span>View All {activeMobileCategory.label}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileExpandedCatId(null)}
                className="p-1 text-gray-400 hover:text-black"
                aria-label="Close category menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {activeMobileCategory.columns.map((col) => (
                <div key={col.heading} className="space-y-1.5">
                  <Link
                    to={col.to}
                    onClick={() => setMobileExpandedCatId(null)}
                    className="block text-xs font-bold text-[#8B1E3F]"
                  >
                    {col.heading}
                  </Link>
                  <ul className="space-y-1">
                    {col.items.map((sub) => (
                      <li key={sub.label}>
                        <Link
                          to={sub.to}
                          onClick={() => setMobileExpandedCatId(null)}
                          className="text-[11px] text-gray-600 hover:text-[#003835] block py-0.5"
                        >
                          {sub.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE HAMBURGER MENU DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-200 shadow-xl px-4 py-4 space-y-3 max-h-[75vh] overflow-y-auto">
          <form
            onSubmit={(e) => {
              handleDesktopSearchSubmit(e);
              setMobileMenuOpen(false);
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search skincare, serums, brands..."
              className="w-full pl-9 pr-4 py-2 rounded-full bg-gray-100 text-xs text-gray-900 focus:outline-none"
            />
          </form>

          <div className="grid grid-cols-3 gap-1.5 pb-2 border-b border-gray-100 text-center">
            <Link
              to="/catalog"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 rounded-lg bg-[#F8FAFC] text-[11px] font-bold text-[#003835]"
            >
              All Products
            </Link>
            <Link
              to="/solutions"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 rounded-lg bg-[#F8FAFC] text-[11px] font-bold text-gray-700"
            >
              Solutions
            </Link>
            <Link
              to="/rituals"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 rounded-lg bg-[#F8FAFC] text-[11px] font-bold text-gray-700"
            >
              Rituals
            </Link>
          </div>

          <div className="pt-1 border-t border-gray-100">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Display Currency
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {CURRENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setCurrency(opt.code)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    currency === opt.code
                      ? 'bg-[#003835] text-white border-[#003835]'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  {opt.code === 'AED' ? 'UAE' : opt.code}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWishlist();
              }}
              className="flex-1 py-2 px-3 rounded-lg bg-gray-100 text-xs font-semibold text-gray-700 flex items-center justify-center space-x-1.5"
            >
              <Heart className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Wishlist ({wishlistIds.length})</span>
            </button>

            {user ? (
              <Link
                to={isAdmin ? '/admin' : '/profile'}
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2 px-3 rounded-lg bg-[#003835] text-white text-xs font-semibold text-center"
              >
                {isAdmin ? 'Admin Panel' : 'My Profile'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openLoginModal();
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-[#0B1324] text-white text-xs font-semibold"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
