import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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

// Dedicated Pages
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { RitualsPage } from './pages/RitualsPage';
import { ContactPage } from './pages/ContactPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

import { Check, X } from 'lucide-react';

const AppRoutes: React.FC = () => {
  const navigate = useNavigate();
  const { isCartOpen, setIsCartOpen, notificationMessage, dismissNotification } = useCart();
  const { isWishlistOpen, setIsWishlistOpen } = useWishlist();

  const [activeQuickDetailProductId, setActiveQuickDetailProductId] = useState<string | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-[#111827] font-sans selection:bg-[#E6F4F1] selection:text-[#003835] flex flex-col justify-between">
      {/* Scroll to top on every route transition */}
      <ScrollToTop />

      {/* Main Navbar */}
      <Navbar
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Floating Notification Toast */}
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

      {/* Dedicated Page Router */}
      <main className="flex-1">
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
          <Route path="/contact" element={<ContactPage />} />

          {/* Real E-Commerce Core Routes */}
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Main Footer */}
      <Footer />

      {/* Global Interactive Drawers & Overlays */}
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

      {/* Quick View Modal if triggered */}
      <ProductDetailModal
        productId={activeQuickDetailProductId}
        onClose={() => setActiveQuickDetailProductId(null)}
        onOpenAnotherProduct={(id) => {
          setActiveQuickDetailProductId(null);
          navigate(`/product/${id}`);
        }}
      />

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectProduct={(id) => {
          setIsSearchModalOpen(false);
          navigate(`/product/${id}`);
        }}
      />

      {/* Checkout Modal (kept for legacy popups, redirects to checkout page) */}
      <CheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
      />

      {/* Global Auth Modal for Login & Registration */}
      <AuthModal />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ShopProvider>
          <CartProvider>
            <WishlistProvider>
              <AppRoutes />
            </WishlistProvider>
          </CartProvider>
        </ShopProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
