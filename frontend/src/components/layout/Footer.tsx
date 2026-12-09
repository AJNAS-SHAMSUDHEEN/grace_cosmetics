import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ArrowRight,
  ShieldCheck,
  Tag,
  Truck,
  Headphones,
  Phone,
  Mail,
} from 'lucide-react';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer id="footer" className="mt-12 text-white">
      {/* 1. TRUST VALUE STRIP (#003B3A) */}
      <div className="bg-[#003B3A] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-8">
            <div className="space-y-2 text-center sm:text-left bg-white/5 sm:bg-transparent p-3.5 sm:p-0 rounded-2xl sm:rounded-none border border-white/10 sm:border-none">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-emerald-300 mx-auto sm:mx-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                Authentic Quality
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed">
                100% original sourced formulations directly from Seoul &amp; verified clinical laboratories.
              </p>
            </div>

            <div className="space-y-2 text-center sm:text-left bg-white/5 sm:bg-transparent p-3.5 sm:p-0 rounded-2xl sm:rounded-none border border-white/10 sm:border-none">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-emerald-300 mx-auto sm:mx-0">
                <Tag className="w-4 h-4" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                Exclusive Offers
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Unlock VIP beauty savings, seasonal routine sets, and member-only promo drops.
              </p>
            </div>

            <div className="space-y-2 text-center sm:text-left bg-white/5 sm:bg-transparent p-3.5 sm:p-0 rounded-2xl sm:rounded-none border border-white/10 sm:border-none">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-emerald-300 mx-auto sm:mx-0">
                <Truck className="w-4 h-4" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                Fast Shipping
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Same-day express dispatch with real-time order tracking straight to your doorstep.
              </p>
            </div>

            <div className="space-y-2 text-center sm:text-left bg-white/5 sm:bg-transparent p-3.5 sm:p-0 rounded-2xl sm:rounded-none border border-white/10 sm:border-none">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-emerald-300 mx-auto sm:mx-0">
                <Headphones className="w-4 h-4" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                Customer Support
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Dedicated skin concierge &amp; routine guidance via Instagram, WhatsApp &amp; live support.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN DARK EMERALD FOOTER (#014745) */}
      <div className="bg-[#014745] py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-8">
            {/* Brand Column */}
            <div className="col-span-2 lg:col-span-4 space-y-4 flex flex-col items-center text-center md:items-start md:text-left pb-4 border-b border-white/10 md:border-none md:pb-0">
              <Link to="/" className="flex items-center space-x-2.5 group">
                <img
                  src="/logo/grace_logo.PNG"
                  alt="Grace Beauty Store"
                  className="h-9 w-9 rounded-full object-cover border border-white/30"
                />
                <span className="text-xl font-extrabold tracking-tight text-white">
                  Grace Beauty
                </span>
              </Link>

              <p className="text-xs text-white/75 leading-relaxed max-w-xs">
                Authentic K-Beauty, clinical skincare, serums &amp; beauty essentials. 100% genuine guaranteed with fast doorstep delivery.
              </p>

              <div className="space-y-1.5 text-xs text-white/80">
                <div className="flex items-center justify-center md:justify-start space-x-2">
                  <Phone className="w-3.5 h-3.5 text-emerald-300" />
                  <span>+91 98765 43210</span>
                </div>
                <div className="flex items-center justify-center md:justify-start space-x-2">
                  <Mail className="w-3.5 h-3.5 text-emerald-300" />
                  <span>concierge@gracecosmetics.com</span>
                </div>
              </div>

              {/* Social Circles */}
              <div className="flex items-center justify-center md:justify-start space-x-2.5 pt-1">
                <a
                  href="https://instagram.com/gracecosmetics._"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-white/25 hover:bg-white hover:text-[#003835] flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/contact"
                  className="px-3 h-8 rounded-full border border-white/25 hover:bg-white hover:text-[#003835] flex items-center justify-center text-[11px] font-semibold transition-colors"
                >
                  @gracecosmetics._
                </Link>
              </div>
            </div>

            {/* SHOP Column */}
            <div className="col-span-1 lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                SHOP
              </h4>
              <ul className="space-y-2 text-xs text-white/75">
                <li>
                  <Link to="/catalog" className="hover:text-white transition-colors">
                    All Products
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?category=Skincare" className="hover:text-white transition-colors">
                    Skincare
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?category=Serums" className="hover:text-white transition-colors">
                    Serums & Ampoules
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?category=Moisturizers" className="hover:text-white transition-colors">
                    Moisturizers
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?category=Cleansers" className="hover:text-white transition-colors">
                    Cleansers
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?category=Sunscreen" className="hover:text-white transition-colors">
                    Sunscreen
                  </Link>
                </li>
              </ul>
            </div>

            {/* SUPPORT Column */}
            <div className="col-span-1 lg:col-span-3 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                SUPPORT
              </h4>
              <ul className="space-y-2 text-xs text-white/75">
                <li>
                  <Link to="/profile" className="hover:text-white transition-colors">
                    My Profile & Orders
                  </Link>
                </li>
                <li>
                  <Link to="/track-order" className="hover:text-white transition-colors">
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link to="/solutions" className="hover:text-white transition-colors">
                    Targeted Skin Solutions
                  </Link>
                </li>
                <li>
                  <Link to="/rituals" className="hover:text-white transition-colors">
                    Skincare Rituals Guide
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    About Grace Beauty
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Skin Concierge & Contact
                  </Link>
                </li>
                <li>
                  <Link to="/refund-policy" className="hover:text-white transition-colors">
                    Returns &amp; Refunds
                  </Link>
                </li>
              </ul>
            </div>

            {/* NEWSLETTER Column */}
            <div className="col-span-2 lg:col-span-3 space-y-3 bg-white/5 md:bg-transparent p-4 md:p-0 rounded-2xl border border-white/10 md:border-none">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                FIND YOUR GLOW
              </h4>
              <p className="text-xs text-white/75 leading-relaxed">
                Subscribe to get exclusive skincare launches, VIP coupon codes, and ritual guides.
              </p>
              <form onSubmit={handleSubscribe} className="flex items-center space-x-2">
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 h-9 bg-white/10 border border-white/20 rounded-lg px-3 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-white"
                />
                <button
                  type="submit"
                  className="h-9 w-9 rounded-lg bg-white text-[#003835] hover:bg-emerald-100 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
              {subscribed && (
                <p className="text-[11px] text-emerald-300 flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Subscribed! Use code GRACE10 for 10% off.</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM SUB-FOOTER BAR */}
      <div className="bg-[#003331] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/70">
          <p>© {new Date().getFullYear()} Grace Beauty Store (G.B.S). All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <Link to="/about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/shipping-policy" className="hover:text-white transition-colors">
              Shipping Policy
            </Link>
            <Link to="/refund-policy" className="hover:text-white transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
