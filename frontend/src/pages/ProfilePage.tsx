import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useCart } from '../context/CartContext';
import { CurrencyCode, useCurrency } from '../context/CurrencyContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Package,
  MapPin,
  Settings,
  Shield,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  CheckCircle,
  ExternalLink,
  RotateCcw,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import { Address, ReturnRequest } from '../types';
import { api } from '../services/api';

export const ProfilePage: React.FC = () => {
  const {
    user,
    isAdmin,
    logout,
    openLoginModal,
    addAddress,
    updateAddress,
    removeAddress,
    setDefaultAddress,
    updateUserProfile,
  } = useAuth();
  const { getUserOrders, cancelOrder } = useShop();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'settings'>('orders');
  const [myReturns, setMyReturns] = useState<ReturnRequest[]>([]);
  const [returnTargetOrder, setReturnTargetOrder] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [orderActionMsg, setOrderActionMsg] = useState<string | null>(null);
  const [invoiceData, setInvoiceData] = useState<any>(null);

  React.useEffect(() => {
    if (!user || !localStorage.getItem('grace_auth_token')) return;
    api.orders
      .getMyReturns()
      .then((rows) => {
        if (Array.isArray(rows)) setMyReturns(rows);
      })
      .catch(() => {});
  }, [user]);

  // Address modal form
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [newAddr, setNewAddr] = useState<Omit<Address, 'id'>>({
    fullName: user?.displayName || '',
    phone: user?.phone || '',
    streetAddress: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });

  // Settings form
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isSavedSettings, setIsSavedSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-[#F1F5F9] border border-[#CBD5E1] text-[#003835] flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#111827]">
            Grace Beauty Account
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Sign in to track your orders, manage saved addresses, and receive tailored K-Beauty formulations.
          </p>
        </div>
        <button
          onClick={openLoginModal}
          className="w-full py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-md cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const userOrders = getUserOrders(user.uid, user.email);

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError(null);
    try {
      if (editingAddressId) {
        await updateAddress(editingAddressId, newAddr);
      } else {
        await addAddress(newAddr);
      }
      setIsAddingAddress(false);
      setEditingAddressId(null);
      setNewAddr({
        fullName: user.displayName,
        phone: user.phone || '',
        streetAddress: '',
        apartment: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
    } catch (err: any) {
      setAddressError(err?.message || 'Failed to save address.');
    }
  };

  const handleEditAddressClick = (addr: Address) => {
    setAddressError(null);
    setEditingAddressId(addr.id);
    setNewAddr({
      fullName: addr.fullName,
      phone: addr.phone,
      streetAddress: addr.streetAddress,
      apartment: addr.apartment || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
      isDefault: Boolean(addr.isDefault),
    });
    setIsAddingAddress(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    const res = await updateUserProfile({ displayName, phone });
    if (res.success) {
      setIsSavedSettings(true);
      setTimeout(() => setIsSavedSettings(false), 3000);
    } else {
      setSettingsError(res.error || 'Could not save settings.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Admin Dashboard Quick Link Banner */}
      {isAdmin && (
        <div className="mb-8 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-900 block">
                Store Administrator Access Active
              </span>
              <span className="text-xs text-amber-700">
                You have administrative access to manage products, customer orders, and discounts.
              </span>
            </div>
          </div>
          <Link
            to="/admin"
            className="px-5 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center space-x-1.5 whitespace-nowrap"
          >
            <span>Open Admin Dashboard</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Profile Header */}
      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-8">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#003835] to-[#014745] text-white flex items-center justify-center font-serif text-2xl font-bold shadow-md">
            {user.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-serif text-2xl font-bold text-[#111827]">
                {user.displayName}
              </h1>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  isAdmin
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-[#E6F4F1] text-[#003835] border-[#CBD5E1]'
                }`}
              >
                {isAdmin ? 'Store Admin' : 'Grace VIP Member'}
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">{user.email}</p>
          </div>
        </div>

        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="px-4 py-2 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-xs font-semibold text-[#374151] hover:text-[#003835] transition-colors flex items-center space-x-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs Layout */}
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Left Navigation */}
        <div className="w-full md:w-60 shrink-0 bg-white rounded-3xl border border-[#E5E7EB] p-3 shadow-xs space-y-1">
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:bg-[#F8FAFC]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span className="flex-1 text-left">My Orders</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'orders' ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
              {userOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('addresses')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'addresses'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:bg-[#F8FAFC]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span className="flex-1 text-left">Saved Addresses</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'addresses' ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
              {user.addresses.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#003835] text-white shadow-xs'
                : 'text-[#374151] hover:bg-[#F8FAFC]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span className="flex-1 text-left">Account Settings</span>
          </button>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 w-full min-w-0">
          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-serif text-xl font-semibold text-[#111827]">
                  Order History & Live Status
                </h2>
                <span className="text-xs text-[#6B7280]">
                  {userOrders.length} orders placed
                </span>
              </div>

              {userOrders.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-3xl border border-[#E5E7EB] p-6 space-y-3">
                  <Package className="w-10 h-10 text-gray-300 mx-auto" />
                  <p className="text-sm font-semibold text-[#111827]">No orders placed yet</p>
                  <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                    Experience authentic K-Beauty formulations delivered to your doorstep.
                  </p>
                  <Link
                    to="/catalog"
                    className="inline-block mt-2 px-6 py-2 rounded-full bg-[#003835] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#002C2A] transition-colors"
                  >
                    Explore Formulations
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {userOrders.map((order) => {
                    const st = (order.orderStatus || '').toLowerCase();
                    const canCancel = ['pending', 'confirmed', 'packed', 'processing'].includes(st);
                    const canReturn = st === 'delivered';
                    const existingReturn = myReturns.find((r) => r.order_number === order.orderNumber);
                    const statusColor =
                      st === 'delivered'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : st === 'shipped' || st === 'out_for_delivery'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : st === 'cancelled'
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200';

                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F3F4F6]">
                          <div>
                            <span className="text-xs text-[#6B7280] block">
                              Order placed on {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                            <span className="text-sm font-bold text-[#003835] font-mono">
                              #{order.orderNumber}
                            </span>
                          </div>

                          <div className="flex items-center space-x-3">
                            <span className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${statusColor}`}>
                              {order.orderStatus.replace(/_/g, ' ')}
                            </span>
                            <span className="text-sm font-bold text-[#111827]">
                              {formatPrice(order.total, (order.currencyCode as CurrencyCode) || 'USD', order.exchangeRate)}
                            </span>
                          </div>
                        </div>

                        {order.trackingNumber && (
                          <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Courier: <strong>{order.courierName || 'Express Partner'}</strong> • Tracking: <strong className="font-mono">{order.trackingNumber}</strong>
                            </span>
                            {order.trackingUrl && (
                              <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="underline font-semibold">
                                Track Shipment
                              </a>
                            )}
                          </div>
                        )}

                        {order.refundStatus && (
                          <div className="px-3.5 py-2 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
                            Refund Status: <strong className="uppercase">{order.refundStatus}</strong>
                          </div>
                        )}

                        {existingReturn && (
                          <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                            Return Request: <strong className="uppercase">{existingReturn.status.replace(/_/g, ' ')}</strong> — {existingReturn.reason}
                          </div>
                        )}

                        {/* Items in this order */}
                        <div className="space-y-3">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <div className="flex items-center space-x-3">
                                <img
                                  src={it.product.image}
                                  alt={it.product.name}
                                  className="w-12 h-12 object-contain rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-1"
                                />
                                <div>
                                  <Link
                                    to={`/product/${it.product.id}`}
                                    className="font-medium text-[#111827] hover:text-[#003835] transition-colors block"
                                  >
                                    {it.product.name}
                                  </Link>
                                  <span className="text-[11px] text-[#6B7280]">
                                    Qty: {it.quantity} • {formatPrice(it.product.price, (order.currencyCode as CurrencyCode) || 'USD', order.exchangeRate)} each
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => addToCart(it.product, 1)}
                                className="px-3 py-1 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-[11px] font-semibold text-[#003835] hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                Buy Again
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Footer info */}
                        <div className="pt-3 border-t border-[#F3F4F6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                          <span>
                            Est. Delivery: <strong>{order.estimatedDelivery}</strong> • Payment:{' '}
                            <strong className="capitalize">
                              {order.paymentMethod === 'cod' ? `COD (${order.paymentStatus})` : `Online (${order.paymentStatus})`}
                            </strong>
                          </span>

                          <div className="flex items-center space-x-2">
                            {/^\d+$/.test(String(order.id)) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    setInvoiceData(await api.orders.getInvoice(Number(order.id)));
                                  } catch {
                                    setOrderActionMsg('Could not load invoice.');
                                  }
                                }}
                                className="px-2.5 py-1 rounded-full border border-gray-200 hover:border-[#003835] text-[#003835] font-semibold flex items-center space-x-1 cursor-pointer"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Invoice</span>
                              </button>
                            )}

                            {canCancel && /^\d+$/.test(String(order.id)) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await cancelOrder(order.id);
                                    setOrderActionMsg(`Order #${order.orderNumber} cancelled and stock restored.`);
                                  } catch (err: any) {
                                    setOrderActionMsg(err?.message || 'Could not cancel order.');
                                  }
                                }}
                                className="px-2.5 py-1 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                              >
                                Cancel Order
                              </button>
                            )}

                            {canReturn && !existingReturn && /^\d+$/.test(String(order.id)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnTargetOrder(order.id);
                                  setReturnReason('');
                                }}
                                className="px-2.5 py-1 rounded-full border border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold flex items-center space-x-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Return</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {returnTargetOrder === order.id && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              try {
                                const created = await api.orders.requestReturn(Number(order.id), returnReason);
                                setMyReturns((prev) => [created, ...prev]);
                                setReturnTargetOrder(null);
                                setOrderActionMsg(`Return requested for #${order.orderNumber}.`);
                              } catch (err: any) {
                                setOrderActionMsg(err?.message || 'Return request failed.');
                              }
                            }}
                            className="pt-2 flex flex-col sm:flex-row gap-2"
                          >
                            <input
                              type="text"
                              required
                              minLength={5}
                              value={returnReason}
                              onChange={(e) => setReturnReason(e.target.value)}
                              placeholder="Reason for return (e.g. damaged seal / wrong shade)..."
                              className="flex-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-1.5 text-xs"
                            />
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-[#003835] text-white text-xs font-semibold cursor-pointer"
                            >
                              Submit Return
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                  {orderActionMsg && (
                    <div className="p-3 rounded-2xl bg-[#E6F4F1] border border-[#CBD5E1] text-xs text-[#003835] font-medium">
                      {orderActionMsg}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {invoiceData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
              <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <span className="font-mono font-bold text-[#003835] text-sm">{invoiceData.invoice_number}</span>
                    <p className="text-[11px] text-gray-500">{invoiceData.seller?.name} • GSTIN: {invoiceData.seller?.gstin}</p>
                  </div>
                  <button onClick={() => setInvoiceData(null)} className="text-gray-400 hover:text-black">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-1 text-gray-700">
                  <p><strong>Customer:</strong> {invoiceData.customer?.name} ({invoiceData.customer?.email})</p>
                  <p><strong>HSN:</strong> {invoiceData.seller?.hsn_code}</p>
                  <p><strong>Taxable Value:</strong> {invoiceData.currency_code} {invoiceData.taxable_value}</p>
                  {invoiceData.gst_rate_percent > 0 && (
                    <p>
                      <strong>GST ({invoiceData.gst_rate_percent}%):</strong> CGST {invoiceData.cgst_amount} + SGST {invoiceData.sgst_amount} = {invoiceData.currency_code} {invoiceData.total_gst}
                    </p>
                  )}
                  <p className="text-sm font-bold text-[#003835] pt-2">
                    Grand Total: {invoiceData.currency_code} {invoiceData.grand_total}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-2.5 rounded-full bg-[#003835] text-white font-semibold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Tax Invoice</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#111827]">
                    Saved Delivery Addresses
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Save multiple addresses for fast 1-click checkout.
                  </p>
                </div>
                {!isAddingAddress && (
                  <button
                    onClick={() => setIsAddingAddress(true)}
                    className="px-4 py-2 rounded-full bg-[#003835] text-white text-xs font-semibold hover:bg-[#002C2A] transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Address</span>
                  </button>
                )}
              </div>

              {/* Add Address Form */}
              {isAddingAddress && (
                <form
                  onSubmit={handleCreateAddress}
                  className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4"
                >
                  <h3 className="font-serif text-base font-semibold text-[#111827]">
                    {editingAddressId ? 'Edit Shipping Address' : 'Add New Shipping Address'}
                  </h3>
                  {addressError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                      {addressError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.fullName}
                        onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={newAddr.phone}
                        onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddr.streetAddress}
                      onChange={(e) => setNewAddr({ ...newAddr, streetAddress: e.target.value })}
                      className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.city}
                        onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.state}
                        onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.postalCode}
                        onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingAddress(false);
                        setEditingAddressId(null);
                        setAddressError(null);
                      }}
                      className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#003835] text-white text-xs font-semibold hover:bg-[#002C2A]"
                    >
                      {editingAddressId ? 'Update Address' : 'Save Address'}
                    </button>
                  </div>
                </form>
              )}

              {/* Address Cards List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {user.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`bg-white rounded-3xl border p-5 space-y-3 relative transition-all ${
                      addr.isDefault
                        ? 'border-[#003835] shadow-xs'
                        : 'border-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#111827]">
                        {addr.fullName}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-[#E6F4F1] text-[#003835] px-2 py-0.5 rounded-full border border-[#CBD5E1]">
                          Default
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#374151] leading-relaxed">
                      {addr.streetAddress}
                      {addr.apartment ? `, ${addr.apartment}` : ''}
                      <br />
                      {addr.city}, {addr.state} {addr.postalCode}
                      <br />
                      {addr.country}
                    </p>

                    <p className="text-xs text-[#6B7280]">Phone: {addr.phone}</p>

                    <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between">
                      {!addr.isDefault && (
                        <button
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-xs font-semibold text-[#003835] hover:underline"
                        >
                          Set as Default
                        </button>
                      )}
                      <div className="flex items-center space-x-2 ml-auto">
                        <button
                          onClick={() => handleEditAddressClick(addr)}
                          className="text-gray-500 hover:text-[#003835] p-1"
                          title="Edit Address"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => removeAddress(addr.id)}
                          className="text-gray-400 hover:text-rose-600 p-1"
                          title="Delete Address"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ACCOUNT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 shadow-xs space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#111827]">
                  Account Details
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Update your contact details and display preferences.
                </p>
              </div>

              {settingsError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {settingsError}
                </div>
              )}

              {isSavedSettings && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Profile details updated successfully!</span>
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Email Address (Read-only)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#111827]"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
