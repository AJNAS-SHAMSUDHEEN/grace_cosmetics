import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { ShopProvider } from './context/ShopContext';
import { CartProvider, useCart } from './context/CartContext';
import { WishlistProvider, useWishlist } from './context/WishlistContext';
import { ScrollToTop } from './components/common/ScrollToTop';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { WishlistDrawer } from './components/layout/WishlistDrawer';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { CheckoutModal } from './components/common/CheckoutModal';
import { ProductDetailModal } from './components/products/ProductDetailModal';
import { AuthModal } from './components/auth/AuthModal';
import { HomePage } from './pages/HomePage';

// Code-split secondary routes for faster initial load
const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const SolutionsPage = lazy(() => import('./pages/SolutionsPage').then((m) => ({ default: m.SolutionsPage })));
const RitualsPage = lazy(() => import('./pages/RitualsPage').then((m) => ({ default: m.RitualsPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const AboutPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.AboutPage })));
const PolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.PolicyPage })));
const NotFoundPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.NotFoundPage })));
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage })));

import { Check, X } from 'lucide-react';

const ROUTE_META: Record<string, { title: string; desc: string }> = {
  '/': {
    title: 'Grace Beauty Store | Authentic K-Beauty & Clinical Skincare',
    desc: 'Shop 100% original Korean skincare, serums, cleansers, moisturizers, and sunscreens from Abib, Anua, COSRX, Medicube, and Bioderma.',
  },
  '/catalog': {
    title: 'Shop Catalog | Grace Beauty Store',
    desc: 'Browse our complete catalog of authentic K-Beauty and dermatological skincare formulations with multi-currency pricing.',
  },
  '/categories': {
    title: 'Beauty Categories | Grace Beauty Store',
    desc: 'Explore skincare, serums, cleansers, moisturizers, sunscreens, haircare, and beauty essentials.',
  },
  '/solutions': {
    title: 'Targeted Skin Solutions | Grace Beauty Store',
    desc: 'Find targeted skincare formulations for acne, pigmentation, dullness, sensitivity, and barrier repair.',
  },
  '/rituals': {
    title: 'Skincare Rituals | Grace Beauty Store',
    desc: 'Build a complete 6-step dermatologist-inspired Korean skincare routine.',
  },
  '/checkout': {
    title: 'Secure Checkout | Grace Beauty Store',
    desc: 'Complete your order securely with verified pricing and multi-currency checkout.',
  },
  '/profile': {
    title: 'My Profile & Orders | Grace Beauty Store',
    desc: 'Manage saved delivery addresses, track shipments, download GST invoices, or request returns.',
  },
  '/about': {
    title: 'About Us | Grace Beauty Store',
    desc: 'Learn about Grace Beauty Store and our 100% authentic Seoul & clinical sourcing guarantee.',
  },
  '/contact': {
    title: 'Skin Concierge & Contact | Grace Beauty Store',
    desc: 'Contact our skincare concierge team on email, WhatsApp, or Instagram.',
  },
  '/privacy-policy': { title: 'Privacy Policy | Grace Beauty Store', desc: 'How we protect your privacy and personal information.' },
  '/terms': { title: 'Terms & Conditions | Grace Beauty Store', desc: 'Store terms governing purchases and service.' },
  '/shipping-policy': { title: 'Shipping Policy | Grace Beauty Store', desc: 'Express regional shipping timelines and dispatch details.' },
  '/refund-policy': { title: 'Return & Refund Policy | Grace Beauty Store', desc: 'Return eligibility, quality checks, and refund timelines.' },
};

const RouteMetaUpdater: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = ROUTE_META[pathname] || {
      title: 'Grace Beauty Store | Authentic K-Beauty & Skincare',
      desc: 'Grace Beauty Store (G.B.S) - 100% Original Products shipped across India, Qatar, UAE & worldwide.',
    };
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', meta.desc);
    }
  }, [pathname]);
  return null;
};

const PageLoader: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 py-20 text-center text-xs text-[#6B7280] font-medium">
    Loading Grace Beauty Store...
  </div>
);

const AppRoutes: React.FC = () => {
  const navigate = useNavigate();
  const { isCartOpen, setIsCartOpen, notificationMessage, dismissNotification } = useCart();
  const { isWishlistOpen, setIsWishlistOpen } = useWishlist();

  const [activeQuickDetailProductId, setActiveQuickDetailProductId] = useState<string | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-[#111827] font-sans selection:bg-[#E6F4F1] selection:text-[#003835] flex flex-col justify-between">
      <ScrollToTop />
      <RouteMetaUpdater />

      <Navbar
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {notificationMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B1324] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center space-x-3 text-xs border border-emerald-500/30">
          <div className="w-5 h-5 rounded-full bg-[#003835] text-white flex items-center justify-center font-bold">
            <Check className="w-3 h-3" />
          </div>
          <span>{notificationMessage}</span>
          <button onClick={dismissNotification} className="text-gray-400 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route
              path="/"
              element={<HomePage onOpenDetailModal={(id) => navigate(`/product/${id}`)} />}
            />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route
              path="/product/:id"
              element={<ProductDetailPage onOpenCheckoutModal={() => navigate('/checkout')} />}
            />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/rituals" element={<RitualsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
            <Route path="/terms" element={<PolicyPage type="terms" />} />
            <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
            <Route path="/refund-policy" element={<PolicyPage type="refund" />} />

            {/* Core E-Commerce Routes */}
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />

      <CartDrawer
        onOpenCheckoutModal={() => navigate('/checkout')}
        onExploreProducts={() => {
          setIsCartOpen(false);
          navigate('/catalog');
        }}
      />

      <WishlistDrawer
        onOpenProductDetail={(id) => {
          setIsWishlistOpen(false);
          navigate(`/product/${id}`);
        }}
        onExploreProducts={() => {
          setIsWishlistOpen(false);
          navigate('/catalog');
        }}
      />

      <ProductDetailModal
        productId={activeQuickDetailProductId}
        onClose={() => setActiveQuickDetailProductId(null)}
        onOpenAnotherProduct={(id) => {
          setActiveQuickDetailProductId(null);
          navigate(`/product/${id}`);
        }}
      />

      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectProduct={(id) => {
          setIsSearchModalOpen(false);
          navigate(`/product/${id}`);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
      />

      <AuthModal />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <CurrencyProvider>
        <AuthProvider>
          <ShopProvider>
            <CartProvider>
              <WishlistProvider>
                <AppRoutes />
              </WishlistProvider>
            </CartProvider>
          </ShopProvider>
        </AuthProvider>
      </CurrencyProvider>
    </BrowserRouter>
  );
}

export default App;
