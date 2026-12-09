import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../services/api';
import { Address, PaymentMethod } from '../types';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  Banknote,
  CheckCircle,
  Tag,
  ArrowRight,
  MapPin,
  Lock,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCart();
  const { user, openLoginModal } = useAuth();
  const { placeOrder, applyCoupon } = useShop();
  const { currency, formatPrice } = useCurrency();

  // If cart is empty, redirect to catalog
  useEffect(() => {
    if (items.length === 0) {
      navigate('/catalog');
    }
  }, [items, navigate]);

  // Default address or form address
  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];

  const [formData, setFormData] = useState<Address>({
    id: defaultAddr?.id || 'addr-temp',
    fullName: defaultAddr?.fullName || user?.displayName || '',
    phone: defaultAddr?.phone || user?.phone || '',
    streetAddress: defaultAddr?.streetAddress || '',
    apartment: defaultAddr?.apartment || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    postalCode: defaultAddr?.postalCode || '',
    country: defaultAddr?.country || 'India',
  });

  const [email, setEmail] = useState<string>(user?.email || '');

  // Keep user email and default address synced automatically after signing in on checkout
  useEffect(() => {
    if (!user) return;
    if (!email) setEmail(user.email);
    const addr = user.addresses.find((a) => a.isDefault) || user.addresses[0];
    setFormData((prev) => ({
      ...prev,
      id: prev.streetAddress ? prev.id : addr?.id || prev.id,
      fullName: prev.fullName || addr?.fullName || user.displayName || '',
      phone: prev.phone || addr?.phone || user.phone || '',
      streetAddress: prev.streetAddress || addr?.streetAddress || '',
      apartment: prev.apartment || addr?.apartment || '',
      city: prev.city || addr?.city || '',
      state: prev.state || addr?.state || '',
      postalCode: prev.postalCode || addr?.postalCode || '',
      country: prev.country || addr?.country || 'India',
    }));
  }, [user]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card_test');
  const [couponCode, setCouponCode] = useState<string>('');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponMessage, setCouponMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [pendingSession, setPendingSession] = useState<{
    orderId: number;
    orderNumber: string;
    gatewayOrderId: string;
    testPaymentId: string;
    testSignature: string;
    amount: number;
    currency: string;
  } | null>(null);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState<boolean>(false);

  // Authoritative pricing rule matching CartContext & backend
  const shippingFee = subtotal >= 150 || subtotal === 0 ? 0 : 10;
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    try {
      const apiRes = await api.coupons.validate(couponCode.trim(), subtotal);
      if (apiRes.valid) {
        setDiscountAmount(Number(apiRes.discount_amount || 0));
        setCouponMessage({ text: apiRes.message, isError: false });
      } else {
        setDiscountAmount(0);
        setCouponMessage({ text: apiRes.message, isError: true });
      }
      return;
    } catch {
      // Fall back to local coupon state if backend is unreachable
    }

    const res = applyCoupon(couponCode, subtotal);
    if (res.valid) {
      setDiscountAmount(res.discountAmount);
      setCouponMessage({ text: res.message, isError: false });
    } else {
      setDiscountAmount(0);
      setCouponMessage({ text: res.message, isError: true });
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || isPlacingOrder) return;
    setCheckoutError(null);

    if (formData.country.trim().toLowerCase() === 'india' && !/^[1-9][0-9]{5}$/.test(formData.postalCode.trim())) {
      setCheckoutError('Please enter a valid 6-digit Indian PIN code (e.g. 682001).');
      return;
    }

    if (!user) {
      openLoginModal();
      setCheckoutError('Please sign in or register before placing your order. Your bag stays saved.');
      return;
    }

    setIsPlacingOrder(true);

    try {
      const placed = await placeOrder({
        userId: user.uid,
        customerName: formData.fullName,
        customerEmail: email || user.email,
        customerPhone: formData.phone,
        shippingAddress: formData,
        items: [...items],
        subtotal,
        shippingFee,
        discount: discountAmount,
        total: grandTotal,
        paymentMethod,
        paymentStatus: 'pending',
        couponCode: discountAmount > 0 ? couponCode : undefined,
        currencyCode: currency,
        idempotencyKey,
      });

      if (paymentMethod === 'cod') {
        clearCart();
        navigate(`/order-confirmation/${placed.orderNumber}`);
        return;
      }

      // Initialize test-mode online payment session without clearing cart until verified
      const session = await api.payments.createSession(Number(placed.id), 'test_gateway');
      setPendingSession({
        orderId: Number(placed.id),
        orderNumber: placed.orderNumber,
        gatewayOrderId: session.gateway_order_id,
        testPaymentId: session.test_payment_id || '',
        testSignature: session.test_signature || '',
        amount: session.amount,
        currency: session.currency,
      });
    } catch (err: any) {
      setCheckoutError(err?.message || 'Could not place order. Please review your details and try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleCompleteTestPayment = async (outcome: 'paid' | 'failed') => {
    if (!pendingSession || isVerifyingPayment) return;
    setIsVerifyingPayment(true);
    setCheckoutError(null);
    try {
      const res = await api.payments.verify({
        order_id: pendingSession.orderId,
        gateway_order_id: pendingSession.gatewayOrderId,
        gateway_payment_id: pendingSession.testPaymentId || `gwy_pay_retry_${Date.now()}`,
        signature: pendingSession.testSignature,
        outcome,
      });
      if (res.verified) {
        const ordNum = pendingSession.orderNumber;
        setPendingSession(null);
        clearCart();
        navigate(`/order-confirmation/${ordNum}`);
        return;
      }
      setPendingSession(null);
      setCheckoutError(
        'Payment failed or was cancelled. Your bag items remain intact — click Complete Order to retry or switch to COD.'
      );
    } catch (err: any) {
      setPendingSession(null);
      setCheckoutError(err?.message || 'Payment verification failed. Your cart is preserved for retry.');
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumbs */}
      <nav className="text-xs text-[#6B7280] mb-6 flex items-center space-x-2">
        <Link to="/" className="hover:text-[#003835] transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-[#003835] transition-colors">
          Catalog
        </Link>
        <span>/</span>
        <span className="text-[#111827] font-semibold">Secure Checkout</span>
      </nav>

      <div className="flex flex-col lg:flex-row gap-10 items-start">
        {/* Left Column: Form Details */}
        <div className="flex-1 w-full space-y-8">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-[#003835] mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>256-Bit Encrypted Checkout</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#111827]">
              Delivery & Payment
            </h1>
          </div>

          {/* Enforce Login Gate at Checkout while keeping bag intact */}
          {!user ? (
            <div className="p-8 rounded-3xl bg-[#F8FAFC] border border-[#CBD5E1] text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#003835] text-white flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-serif text-xl font-bold text-[#111827]">
                  Sign In to Continue Checkout
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Sign in or create an account to confirm your delivery address and track your order. Your {items.length} bag item(s) are safely preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={openLoginModal}
                className="px-7 py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
              >
                Sign In / Create Account
              </button>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-8">
            {checkoutError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {checkoutError}
              </div>
            )}
            {/* 1. Contact Info */}
            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#111827] flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-[#003835] text-white text-xs flex items-center justify-center font-bold">
                  1
                </span>
                <span>Contact Information</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Phone Number (for Courier SMS updates) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#111827] flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-[#003835] text-white text-xs flex items-center justify-center font-bold">
                  2
                </span>
                <span>Shipping Address</span>
              </h2>

              {user.addresses && user.addresses.length > 0 && (
                <div className="space-y-2 pb-2 border-b border-[#F3F4F6]">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Select a Saved Address
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {user.addresses.map((addr) => {
                      const isSelected = formData.id === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setFormData({ ...addr })}
                          className={`p-3 rounded-2xl border text-left text-xs transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#003835] bg-[#E6F4F1]/60 shadow-2xs'
                              : 'border-[#E5E7EB] bg-[#F8FAFC] hover:border-[#003835]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-[#111827]">{addr.fullName}</span>
                            {addr.isDefault && (
                              <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#003835] text-white">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#4B5563] line-clamp-2">
                            {addr.streetAddress}, {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Full Name"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Street Address / House / Building *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.streetAddress}
                    onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                    placeholder="Flat No, Street, Landmark"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="City"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      State / Region *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="State"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      PIN / Zip Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                      placeholder="682001"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Country *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      placeholder="Country"
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#003835]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Payment Method */}
            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#111827] flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-[#003835] text-white text-xs flex items-center justify-center font-bold">
                  3
                </span>
                <span>Select Payment Method</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Simulated Card */}
                <div
                  onClick={() => setPaymentMethod('card_test')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3 ${
                    paymentMethod === 'card_test'
                      ? 'border-[#003835] bg-[#E6F4F1]/50'
                      : 'border-[#E5E7EB] bg-white hover:border-[#003835]'
                  }`}
                >
                  <CreditCard className={`w-5 h-5 mt-0.5 ${paymentMethod === 'card_test' ? 'text-[#003835]' : 'text-gray-400'}`} />
                  <div className="flex-1">
                    <span className="block text-xs font-bold text-[#111827]">
                      Online Payment (UPI / Card / NetBanking — Test Mode)
                    </span>
                    <span className="block text-[11px] text-[#6B7280] mt-0.5">
                      Verified via signed test-mode gateway session. Live gateway keys can be added anytime.
                    </span>
                  </div>
                </div>

                {/* Cash on Delivery */}
                <div
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start space-x-3 ${
                    paymentMethod === 'cod'
                      ? 'border-[#003835] bg-[#E6F4F1]/50'
                      : 'border-[#E5E7EB] bg-white hover:border-[#003835]'
                  }`}
                >
                  <Banknote className={`w-5 h-5 mt-0.5 ${paymentMethod === 'cod' ? 'text-[#003835]' : 'text-gray-400'}`} />
                  <div className="flex-1">
                    <span className="block text-xs font-bold text-[#111827]">
                      Cash on Delivery (COD)
                    </span>
                    <span className="block text-[11px] text-[#6B7280] mt-0.5">
                      Pay cash upon delivery at your doorstep.
                    </span>
                  </div>
                </div>
              </div>

              {paymentMethod === 'card_test' && (
                <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#E5E7EB] space-y-2 mt-4">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-[#003835]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Test-Mode Hosted Payment Sandbox (PCI Safe)</span>
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    Card details are never entered or stored on this server. Clicking Complete Order opens the test verification prompt (supporting Success &amp; Failure/Retry testing).
                  </p>
                </div>
              )}
            </div>

            {/* Place Order CTA for mobile */}
            <div className="lg:hidden">
              <button
                type="submit"
                disabled={isPlacingOrder}
                className="w-full py-4 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-sm font-bold uppercase tracking-wider transition-colors shadow-lg flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{isPlacingOrder ? 'Processing Order...' : `Place Order • ${formatPrice(grandTotal)}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
          )}
        </div>

        {/* Right Column: Order Summary & Coupon */}
        <div className="w-full lg:w-96 shrink-0 sticky top-24 space-y-6">
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-5">
            <h2 className="font-serif text-lg font-semibold text-[#111827] pb-3 border-b border-[#F3F4F6]">
              Order Summary ({items.length} items)
            </h2>

            {/* Item list */}
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.product.id} className="flex items-center space-x-3 text-xs">
                  <div className="w-14 h-14 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-1 flex items-center justify-center shrink-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-[#111827] truncate">
                      {item.product.name}
                    </h4>
                    <span className="text-[11px] text-[#6B7280]">
                      Qty: {item.quantity} × {formatPrice(item.product.price)}
                    </span>
                  </div>
                  <span className="font-bold text-[#111827]">
                    {formatPrice(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Code Input */}
            <div className="pt-3 border-t border-[#F3F4F6]">
              <form onSubmit={handleApplyCoupon} className="flex space-x-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Promo Code (e.g. GRACE10)"
                  className="flex-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs uppercase tracking-wider font-semibold text-[#111827] focus:outline-none focus:border-[#003835]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-semibold tracking-wide transition-colors"
                >
                  Apply
                </button>
              </form>

              {couponMessage && (
                <p
                  className={`text-[11px] mt-2 font-medium ${
                    couponMessage.isError ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {couponMessage.text}
                </p>
              )}
            </div>

            {/* Price Calculations */}
            <div className="pt-4 border-t border-[#F3F4F6] space-y-2 text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#111827]">{formatPrice(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-semibold">-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-[#6B7280]">
                <span>Insured Express Shipping</span>
                <span className="font-semibold text-[#111827]">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase text-[10px]">Free</span>
                  ) : (
                    formatPrice(shippingFee)
                  )}
                </span>
              </div>

              <div className="pt-3 border-t border-[#F3F4F6] flex justify-between text-base font-serif font-bold text-[#111827]">
                <span>Total Amount</span>
                <span className="text-[#003835]">{formatPrice(grandTotal)}</span>
              </div>
              {currency !== 'USD' && (
                <p className="text-[10px] text-[#6B7280] text-right">
                  Equivalent base charge: ${grandTotal.toFixed(2)} USD
                </p>
              )}
            </div>

            {/* Desktop Place Order Button */}
            <button
              onClick={handleFormSubmit}
              disabled={isPlacingOrder}
              className="hidden lg:flex w-full py-3.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-md items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{isPlacingOrder ? 'Processing...' : 'Complete Order'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Guarantees Box */}
          <div className="bg-[#F1F5F9] rounded-2xl p-4 border border-[#CBD5E1] text-xs text-[#003835] space-y-2">
            <div className="flex items-center space-x-2 font-semibold">
              <Sparkles className="w-4 h-4 text-[#003835]" />
              <span>Grace Beauty Guarantee</span>
            </div>
            <p className="text-[11px] text-[#374151] leading-relaxed">
              100% Original Authentic K-Beauty imported directly from authorized laboratories in Seoul. Free express shipping on orders over {formatPrice(150)}.
            </p>
          </div>
        </div>
      </div>

      {/* Test-Mode Hosted Payment Verification Modal */}
      {pendingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-[#003835]">
              <Lock className="w-4 h-4" />
              <span>Test-Mode Payment Gateway</span>
            </div>
            <h3 className="font-serif text-xl font-bold text-[#111827]">
              Complete Payment for #{pendingSession.orderNumber}
            </h3>
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Gateway Session</span>
                <span className="font-mono text-[#111827]">{pendingSession.gatewayOrderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Charge Amount</span>
                <span className="font-bold text-[#003835]">
                  {pendingSession.currency} {pendingSession.amount.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={isVerifyingPayment}
                onClick={() => handleCompleteTestPayment('paid')}
                className="w-full py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
              >
                {isVerifyingPayment ? 'Verifying Signature...' : 'Authorize & Pay (Test Success)'}
              </button>
              <button
                type="button"
                disabled={isVerifyingPayment}
                onClick={() => handleCompleteTestPayment('failed')}
                className="w-full py-2.5 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                Simulate Failed / Cancelled Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
