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
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';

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
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDesktopSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      onOpenSearch();
    }
  };

  const subNavLinks = [
    { label: 'All Products', path: '/catalog' },
    { label: 'Skincare', path: '/catalog?category=Skincare' },
    { label: 'Serums', path: '/catalog?category=Serums' },
    { label: 'Moisturizers', path: '/catalog?category=Moisturizers' },
    { label: 'Cleansers', path: '/catalog?category=Cleansers' },
    { label: 'Sunscreen', path: '/catalog?category=Sunscreen' },
    { label: 'Beauty Essentials', path: '/catalog?category=Beauty%20Essentials' },
    { label: 'Face Masks', path: '/catalog?category=Face%20Masks' },
    { label: 'Hair & Devices', path: '/catalog?category=Beauty%20Essentials' },
    { label: 'Solutions', path: '/solutions' },
    { label: 'Rituals', path: '/rituals' },
    { label: 'Contact', path: '/contact' },
  ];

  const isLinkActive = (path: string) => {
    const fullCurrent = location.pathname + location.search;
    if (path === '/catalog' && location.pathname === '/catalog' && !location.search) {
      return true;
    }
    return fullCurrent === path || (path !== '/catalog' && location.pathname === path && !path.includes('?'));
  };

  return (
    <header className="sticky top-0 z-50 w-full shadow-xs">
      {/* TOP BAR: Deep Emerald Teal (#003835) */}
      <div className="bg-[#003835] text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* MOBILE LEFT: Hamburger + Search */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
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

          {/* BRAND LOGO (Left on Desktop, Centered on Mobile) */}
          <Link
            to="/"
            className="flex items-center space-x-2.5 group shrink-0"
          >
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

          {/* RIGHT ACTIONS: Wishlist (desktop), Cart, Account */}
          <div className="flex items-center space-x-3 sm:space-x-5 shrink-0">
            {/* Wishlist (Desktop) */}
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
              <span className="text-[10px] font-medium mt-0.5 hidden md:block">
                Wishlist
              </span>
            </button>

            {/* Cart */}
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
              <span className="text-[10px] font-medium mt-0.5 hidden md:block">
                Cart
              </span>
            </button>

            {/* Account / User Dropdown */}
            <div className="relative" ref={dropdownRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex flex-col items-center text-white/90 hover:text-white transition-colors cursor-pointer"
                  aria-label="Account"
                >
                  <div className="flex items-center space-x-1">
                    <div className="w-5 h-5 sm:w-5 sm:h-5 rounded-full bg-white text-[#003835] text-[10px] font-extrabold flex items-center justify-center">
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
                  <span className="text-[10px] font-medium mt-0.5 hidden md:block">
                    Account
                  </span>
                </button>
              )}

              {/* Account Dropdown */}
              {user && userDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-56 bg-white rounded-2xl border border-gray-200 p-2 shadow-xl z-50 text-xs text-gray-800">
                  <div className="px-3 py-2 border-b border-gray-100 mb-1">
                    <span className="font-bold text-gray-900 block truncate">
                      {user.displayName}
                    </span>
                    <span className="text-[11px] text-gray-500 block truncate">
                      {user.email}
                    </span>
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

      {/* DESKTOP SUB-NAVIGATION STRIP (White background) */}
      <nav className="hidden md:block bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center space-x-6 lg:space-x-8 h-10 overflow-x-auto scrollbar-none">
            {subNavLinks.map((item) => {
              const active = isLinkActive(item.path);
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`text-xs whitespace-nowrap transition-colors py-2 border-b-2 ${
                    active
                      ? 'text-[#003835] font-bold border-[#003835]'
                      : 'text-gray-700 hover:text-[#003835] font-medium border-transparent'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* MOBILE MENU DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-200 shadow-xl px-4 py-4 space-y-3">
          {/* Mobile quick search */}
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

          <div className="grid grid-cols-2 gap-1.5">
            {subNavLinks.map((item) => (
              <Link
                key={item.label}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-[#003835]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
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
