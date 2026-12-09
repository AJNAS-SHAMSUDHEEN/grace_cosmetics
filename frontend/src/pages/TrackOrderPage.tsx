import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Package, Search, Truck, MapPin, Clock, CheckCircle2 } from 'lucide-react';

export const TrackOrderPage: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);
    try {
      const data = await api.orders.track(orderNumber.trim(), contact.trim());
      setResult(data);
    } catch (err: any) {
      setError(err?.message || 'Could not find a matching order. Check your order number and email/phone.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[#E6F4F1] text-[#003835] flex items-center justify-center mx-auto">
          <Package className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-[#111827]">Track Your Order</h1>
        <p className="text-xs sm:text-sm text-[#6B7280]">
          Enter your order number (e.g. GBS-12345) along with the email or phone number used at checkout.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Order Number *</label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="GBS-98241"
              className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-xs font-mono uppercase focus:outline-none focus:border-[#003835]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Email or Last 4+ Phone Digits *
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="you@example.com or 43210"
              className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#003835]"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60"
        >
          <Search className="w-4 h-4" />
          <span>{isLoading ? 'Checking Status...' : 'Track Shipment'}</span>
        </button>
      </form>

      {result && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <span className="text-[#6B7280] block">Order Reference</span>
              <span className="font-mono font-bold text-base text-[#003835]">#{result.order_number}</span>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-bold uppercase tracking-wider">
              {String(result.order_status).replace(/_/g, ' ')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
              <span className="text-[#6B7280] flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#003835]" />
                <span>Payment</span>
              </span>
              <strong className="capitalize block mt-1">{result.payment_status}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
              <span className="text-[#6B7280] flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-[#003835]" />
                <span>Est. Delivery</span>
              </span>
              <strong className="block mt-1">{result.estimated_delivery}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB]">
              <span className="text-[#6B7280] flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-[#003835]" />
                <span>Destination</span>
              </span>
              <strong className="block mt-1">
                {result.destination_city}, {result.destination_country}
              </strong>
            </div>
          </div>

          {result.tracking_number && (
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center space-x-1.5">
                <Truck className="w-4 h-4" />
                <span>
                  {result.courier_name || 'Courier'}: <strong className="font-mono">{result.tracking_number}</strong>
                </span>
              </span>
              {result.tracking_url && (
                <a href={result.tracking_url} target="_blank" rel="noopener noreferrer" className="underline font-bold">
                  Open Courier Link
                </a>
              )}
            </div>
          )}

          <div className="pt-2 text-center">
            <Link to="/profile" className="text-[#003835] font-semibold hover:underline">
              Sign in to My Profile for full invoice &amp; order actions →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
