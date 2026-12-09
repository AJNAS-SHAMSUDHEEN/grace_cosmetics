import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { CurrencyCode, useCurrency } from '../context/CurrencyContext';
import { api } from '../services/api';
import { Order } from '../types';
import { CheckCircle2, MapPin, ArrowRight, FileText, Truck, Printer, X } from 'lucide-react';

const STATUS_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status?: string): number {
  const s = (status || 'pending').toLowerCase();
  if (s === 'processing') return 1;
  const idx = STATUS_STEPS.findIndex((st) => st.key === s);
  return idx >= 0 ? idx : 0;
}

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { getOrderById } = useShop();
  const { formatPrice } = useCurrency();
  const [invoice, setInvoice] = useState<any>(null);
  const [fetchedOrder, setFetchedOrder] = useState<Order | undefined>(undefined);

  const contextOrder = orderId ? getOrderById(orderId) : undefined;
  const order = contextOrder || fetchedOrder;

  useEffect(() => {
    if (contextOrder || !orderId || !localStorage.getItem('grace_auth_token')) return;
    api.orders
      .getById(orderId)
      .then((o) => {
        if (o?.order_number) {
          setFetchedOrder({
            id: String(o.id),
            orderNumber: o.order_number,
            userId: o.user_id,
            customerName: o.customer_name,
            customerEmail: o.customer_email,
            customerPhone: o.customer_phone,
            shippingAddress: o.shipping_address,
            items: o.items || [],
            subtotal: Number(o.subtotal ?? 0),
            shippingFee: Number(o.shipping_fee ?? 0),
            discount: Number(o.discount ?? 0),
            taxAmount: Number(o.tax_amount ?? 0),
            total: Number(o.total ?? 0),
            currencyCode: o.currency_code || 'USD',
            exchangeRate: Number(o.exchange_rate ?? 1),
            paymentMethod: o.payment_method || 'cod',
            paymentStatus: o.payment_status || 'pending',
            orderStatus: o.order_status || 'pending',
            couponCode: o.coupon_code,
            courierName: o.courier_name,
            trackingNumber: o.tracking_number,
            trackingUrl: o.tracking_url,
            refundStatus: o.refund_status,
            refundAmount: Number(o.refund_amount ?? 0),
            createdAt: o.created_at || new Date().toISOString(),
            updatedAt: o.updated_at || new Date().toISOString(),
            estimatedDelivery: o.estimated_delivery || 'In 3-5 Business Days',
          });
        }
      })
      .catch(() => {});
  }, [orderId, contextOrder]);
  const currentIdx = getStepIndex(order?.orderStatus);
  const progressWidth = `${Math.round((currentIdx / (STATUS_STEPS.length - 1)) * 100)}%`;

  const handleOpenInvoice = async () => {
    if (!order || !/^\d+$/.test(String(order.id))) return;
    try {
      const inv = await api.orders.getInvoice(Number(order.id));
      setInvoice(inv);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-lg p-6 sm:p-10 space-y-8 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-5 pb-6 border-b border-[#F3F4F6]">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200 shadow-xs">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {order?.orderStatus === 'cancelled' ? 'Order Cancelled' : 'Order Received'}
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827] mt-1.5">
              Thank You for Your Order!
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Order #{order?.orderNumber || orderId} is recorded in your account with live fulfillment updates.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="block text-[11px] text-[#6B7280]">Order Number</span>
            <span className="block text-sm font-bold text-[#003835] font-mono mt-0.5">
              {order?.orderNumber || orderId}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="block text-[11px] text-[#6B7280]">Estimated Delivery</span>
            <span className="block text-sm font-bold text-[#111827] mt-0.5">
              {order?.estimatedDelivery || 'In 3-5 Business Days'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="block text-[11px] text-[#6B7280]">Payment Status</span>
            <span className="block text-sm font-bold text-[#111827] capitalize mt-0.5">
              {order?.paymentMethod === 'cod'
                ? `COD (${order.paymentStatus})`
                : `Online (${order?.paymentStatus || 'pending'})`}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="block text-[11px] text-[#6B7280]">Total Amount</span>
            <span className="block text-sm font-bold text-[#003835] mt-0.5">
              {order
                ? formatPrice(order.total, (order.currencyCode as CurrencyCode) || 'USD', order.exchangeRate)
                : formatPrice(0)}
            </span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#F1F5F9] border border-[#CBD5E1] text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-serif text-sm font-semibold text-[#111827]">
              Live Order Status
            </h3>
            {order?.trackingNumber && (
              <span className="text-[11px] text-[#003835] font-semibold flex items-center space-x-1">
                <Truck className="w-3.5 h-3.5" />
                <span>
                  {order.courierName || 'Courier'}: {order.trackingNumber}
                </span>
              </span>
            )}
          </div>

          {order?.orderStatus === 'cancelled' ? (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              This order was cancelled.
              {order.refundStatus && ` Refund status: ${order.refundStatus}.`}
            </div>
          ) : (
            <div className="relative flex items-center justify-between overflow-x-auto pb-1">
              <div className="absolute top-3.5 left-4 right-4 h-0.5 bg-[#CBD5E1]" />
              <div
                className="absolute top-3.5 left-4 h-0.5 bg-[#003835] transition-all duration-500"
                style={{ width: progressWidth }}
              />

              {STATUS_STEPS.map((st, idx) => {
                const active = idx <= currentIdx;
                return (
                  <div key={st.key} className="relative z-10 flex flex-col items-center px-1 min-w-[68px]">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${
                        active
                          ? 'bg-[#003835] text-white shadow-xs'
                          : 'bg-white border-2 border-gray-300 text-gray-400'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span className="text-[10px] font-semibold text-[#111827] mt-1.5 text-center whitespace-nowrap">
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {order && order.items.length > 0 && (
          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-base font-semibold text-[#111827]">
                Order Items ({order.items.length})
              </h3>
              {/^\d+$/.test(String(order.id)) && (
                <button
                  type="button"
                  onClick={handleOpenInvoice}
                  className="px-3.5 py-1.5 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-xs font-semibold text-[#003835] flex items-center space-x-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Tax Invoice</span>
                </button>
              )}
            </div>
            <div className="divide-y divide-[#F3F4F6] border-t border-b border-[#F3F4F6]">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-12 h-12 object-contain rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-1"
                    />
                    <div>
                      <span className="font-semibold text-[#111827] block">
                        {item.product.name}
                      </span>
                      <span className="text-[11px] text-[#6B7280]">
                        Qty: {item.quantity} × {formatPrice(item.product.price, (order.currencyCode as CurrencyCode) || 'USD', order.exchangeRate)}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-[#111827]">
                    {formatPrice(item.product.price * item.quantity, (order.currencyCode as CurrencyCode) || 'USD', order.exchangeRate)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {order?.shippingAddress && (
          <div className="text-left p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs">
            <span className="font-bold text-[#111827] block mb-1 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#003835]" />
              <span>Delivering To:</span>
            </span>
            <p className="text-[#374151]">
              <strong>{order.shippingAddress.fullName}</strong> — {order.shippingAddress.streetAddress}, {order.shippingAddress.apartment ? order.shippingAddress.apartment + ', ' : ''}{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}, {order.shippingAddress.country}
            </p>
            <p className="text-[#6B7280] mt-0.5">Phone: {order.shippingAddress.phone}</p>
          </div>
        )}

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link
            to="/catalog"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-xs font-semibold text-[#374151] hover:text-[#003835] transition-colors text-center"
          >
            Continue Shopping
          </Link>

          <button
            onClick={() => navigate('/profile')}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-xs text-center flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>View All My Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-[#E5E7EB] space-y-4 text-left text-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="font-mono font-bold text-[#003835] text-sm">{invoice.invoice_number}</span>
                <p className="text-[11px] text-gray-500">{invoice.seller?.name} • GSTIN: {invoice.seller?.gstin}</p>
              </div>
              <button onClick={() => setInvoice(null)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1 text-gray-700">
              <p><strong>Billed To:</strong> {invoice.customer?.name} ({invoice.customer?.email})</p>
              <p><strong>HSN:</strong> {invoice.seller?.hsn_code}</p>
              <p><strong>Taxable Value:</strong> {invoice.currency_code} {invoice.taxable_value}</p>
              {invoice.gst_rate_percent > 0 && (
                <p>
                  <strong>GST ({invoice.gst_rate_percent}%):</strong> CGST {invoice.cgst_amount} + SGST {invoice.sgst_amount} = {invoice.currency_code} {invoice.total_gst}
                </p>
              )}
              <p className="text-sm font-bold text-[#003835] pt-2">
                Grand Total: {invoice.currency_code} {invoice.grand_total}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-full bg-[#003835] text-white font-semibold flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
