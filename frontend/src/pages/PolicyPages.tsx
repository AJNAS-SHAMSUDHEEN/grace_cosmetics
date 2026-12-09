import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Lock, Sparkles, Home, ShoppingBag, ArrowLeft } from 'lucide-react';

export type PolicyType = 'privacy' | 'terms' | 'shipping' | 'refund';

const POLICY_CONTENT: Record<
  PolicyType,
  {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    sections: { heading: string; body: string }[];
  }
> = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How Grace Beauty Store protects your personal account, address, and payment information.',
    icon: <Lock className="w-6 h-6" />,
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the contact details, delivery addresses, and order history required to fulfill your skincare orders, verify OTP/account sessions, and send courier updates.',
      },
      {
        heading: 'Payment Security',
        body: 'Raw payment card numbers and CVV codes are never stored on Grace Beauty Store servers. All online transactions use signed, tokenized payment gateway verification.',
      },
      {
        heading: 'Your Rights & Account Control',
        body: 'You can update your profile, edit or delete saved shipping addresses anytime in My Profile, or email concierge@gracecosmetics.com for account deletion requests.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Terms governing purchases, pricing, promotional coupons, and account usage at Grace Beauty Store.',
    icon: <ShieldCheck className="w-6 h-6" />,
    sections: [
      {
        heading: 'Product Authenticity & Availability',
        body: 'All formulations are sourced directly from authorized Korean and clinical skincare distributors. Stock is reserved only upon checkout completion and subject to real-time availability.',
      },
      {
        heading: 'Pricing & Multi-Currency Display',
        body: 'Customers may view prices in INR, QAR, UAE (AED), or USD. Final totals, applicable taxes, shipping charges, and promo discounts are verified authoritatively by our server prior to order confirmation.',
      },
      {
        heading: 'Order Cancellations',
        body: 'Orders may be cancelled before courier dispatch directly from your Profile Order History. Once shipped, standard return procedures apply.',
      },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    subtitle: 'Dispatch timelines, express courier delivery, and international regional fulfillment.',
    icon: <Truck className="w-6 h-6" />,
    sections: [
      {
        heading: 'Processing & Same-Day Dispatch',
        body: 'Orders placed before 3:00 PM IST on business days are packed in temperature-shielded tamper-evident packaging for express courier dispatch.',
      },
      {
        heading: 'Delivery Timelines & Free Shipping',
        body: 'Standard express delivery takes 3–5 business days across India and 5–7 business days for UAE/Qatar international orders. Orders qualifying above the store free-shipping threshold ship free.',
      },
      {
        heading: 'Live Shipment Tracking',
        body: 'Courier tracking numbers and carrier links are updated directly in your Profile Order History as soon as your parcel leaves our studio.',
      },
    ],
  },
  refund: {
    title: 'Return & Refund Policy',
    subtitle: 'Clear 7-day return eligibility, quality inspection, and refund timelines.',
    icon: <RotateCcw className="w-6 h-6" />,
    sections: [
      {
        heading: '7-Day Return Window',
        body: 'You may request a return within 7 days of delivery directly from My Profile if an item arrived damaged, leaked, expired, or incorrect, or remains unopened in original manufacturer seal.',
      },
      {
        heading: 'Pickup, Inspection & Refund Processing',
        body: 'Once your return request is approved and picked up, our team inspects the product seal and initiates a full refund back to your original payment method within 5–7 business days.',
      },
      {
        heading: 'Pre-Shipment Cancellations',
        body: 'Online paid orders cancelled prior to shipping automatically initiate a refund upon cancellation.',
      },
    ],
  },
};

export const PolicyPage: React.FC<{ type: PolicyType }> = ({ type }) => {
  const data = POLICY_CONTENT[type];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <nav className="text-xs text-[#6B7280] flex items-center space-x-2">
        <Link to="/" className="hover:text-[#003835]">Home</Link>
        <span>/</span>
        <span className="text-[#111827] font-semibold">{data.title}</span>
      </nav>

      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-10 shadow-xs space-y-8">
        <div className="flex items-start space-x-4 pb-6 border-b border-[#F3F4F6]">
          <div className="w-12 h-12 rounded-2xl bg-[#E6F4F1] text-[#003835] flex items-center justify-center shrink-0">
            {data.icon}
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827]">{data.title}</h1>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">{data.subtitle}</p>
          </div>
        </div>

        <div className="space-y-6">
          {data.sections.map((sec) => (
            <div key={sec.heading} className="space-y-1.5">
              <h2 className="font-serif text-lg font-semibold text-[#111827]">{sec.heading}</h2>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-[#F3F4F6] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#6B7280]">Questions? Contact concierge@gracecosmetics.com</span>
          <Link
            to="/contact"
            className="px-5 py-2 rounded-full bg-[#003835] text-white font-semibold hover:bg-[#002C2A]"
          >
            Contact Skin Concierge
          </Link>
        </div>
      </div>
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
    <nav className="text-xs text-[#6B7280] flex items-center space-x-2">
      <Link to="/" className="hover:text-[#003835]">Home</Link>
      <span>/</span>
      <span className="text-[#111827] font-semibold">About Grace Beauty Store</span>
    </nav>

    <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-12 shadow-xs space-y-6">
      <div className="flex items-center space-x-3">
        <span className="w-10 h-10 rounded-full bg-[#E6F4F1] text-[#003835] flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </span>
        <span className="text-xs font-bold uppercase tracking-widest text-[#003835]">
          100% Original Formulations • Grace Beauty Store (G.B.S)
        </span>
      </div>

      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111827]">
        Authentic K-Beauty &amp; Clinical Skincare, Verified at Every Step
      </h1>

      <p className="text-sm text-[#4B5563] leading-relaxed">
        Grace Beauty Store curates dermatologist-trusted Korean skincare and clinical treatments from Abib, Anua, COSRX, Beauty of Joseon, Medicube, Bioderma, CeraVe, La Roche-Posay, and The Ordinary. Every batch is sourced strictly through authorized supply chains with temperature-controlled handling across India, Qatar, and the UAE.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
          <h3 className="font-serif font-bold text-[#111827] text-base">Direct Seoul Sourcing</h3>
          <p className="text-xs text-[#6B7280]">Original manufacturer seals and batch verification on every bottle.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
          <h3 className="font-serif font-bold text-[#111827] text-base">Personalized Guidance</h3>
          <p className="text-xs text-[#6B7280]">Concern-matched rituals for acne, barrier repair, dark spots, and glow.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
          <h3 className="font-serif font-bold text-[#111827] text-base">Regional Checkout</h3>
          <p className="text-xs text-[#6B7280]">Shop seamlessly in INR, QAR, UAE (AED), or USD with express dispatch.</p>
        </div>
      </div>

      <div className="pt-4">
        <Link
          to="/catalog"
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Explore Full Catalog</span>
        </Link>
      </div>
    </div>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
    <span className="inline-block px-4 py-1 rounded-full bg-[#E6F4F1] text-[#003835] font-mono text-xs font-bold">
      404 • PAGE NOT FOUND
    </span>
    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111827]">
      We Couldn&apos;t Find That Page
    </h1>
    <p className="text-sm text-[#6B7280]">
      The link may have moved or expired. Explore our authentic K-Beauty catalog or return to the storefront.
    </p>
    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
      <Link
        to="/"
        className="px-6 py-2.5 rounded-full bg-[#003835] hover:bg-[#002C2A] text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Back to Home</span>
      </Link>
      <Link
        to="/catalog"
        className="px-6 py-2.5 rounded-full border border-[#E5E7EB] hover:border-[#003835] text-xs font-semibold text-[#111827] flex items-center space-x-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Browse Catalog</span>
      </Link>
    </div>
  </div>
);
