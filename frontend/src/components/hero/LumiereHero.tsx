import React, { useState, useEffect } from 'react';
import { ArrowRight, ShieldCheck, Sparkles, Truck, MessageCircle, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LumiereHeroProps {
  onShopNow: () => void;
  onOpenDetail: (productId: string) => void;
}

const HERO_SLIDES = [
  {
    id: 'glow',
    eyebrow: 'Discover Your',
    headlineTop: 'GLOW WITH',
    headlineBottom: 'HEALTHY SKIN',
    subtext:
      '100% authentic Korean skincare & clinical formulations tailored for luminous, glass-skin clarity.',
    products: [
      {
        id: 'abib-glutathiosome-dark-spot-pad-vita-touch',
        name: 'Abib Dark Spot Pad',
        image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
      },
      {
        id: 'abib-glutathiosome-dark-spot-serum-vita-drop',
        name: 'Abib Vita Drop Serum',
        image: '/products/abib-glutathiosome-dark-spot-serum.jpg',
      },
      {
        id: 'abib-heartleaf-teca-capsule-serum-calming-drop-50-ml',
        name: 'Heartleaf TECA Serum',
        image: '/products/abib-flawless-glow-routine.jpg',
      },
    ],
  },
  {
    id: 'calming',
    eyebrow: 'Clinical Calm',
    headlineTop: 'SOOTHE & REPAIR',
    headlineBottom: 'YOUR BARRIER',
    subtext:
      'Dermatologist-approved Heartleaf, Snail Mucin & Peptide formulas engineered to calm redness and restore hydration.',
    products: [
      {
        id: 'abib-heartleaf-teca-capsule-serum-calming-drop-50-ml',
        name: 'Heartleaf TECA Serum',
        image: '/products/abib-heartleaf-teca-capsule-serum.jpg',
      },
      {
        id: 'medicube-one-day-exosome-shot-2000',
        name: 'One Day Exosome Shot',
        image: '/products/abib-glutathiosome-pad-exosome.jpg',
      },
      {
        id: 'abib-glutathiosome-dark-spot-pad-vita-touch',
        name: 'Abib Vita Touch Pad',
        image: '/products/abib-glutathiosome-dark-spot-pad.jpg',
      },
    ],
  },
];

export const LumiereHero: React.FC<LumiereHeroProps> = ({
  onShopNow,
  onOpenDetail,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const currentSlide = HERO_SLIDES[slideIdx];

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="hero" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-4">
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-r from-[#EDE6F7] via-[#F4EFFB] to-[#EAE3F6] border border-[#E5DCF2] shadow-xs">
        {/* Soft Decorative Pastel Orbs */}
        <div className="absolute -left-16 -top-16 w-64 h-64 rounded-full bg-[#D9CCF0]/50 blur-3xl pointer-events-none" />
        <div className="absolute -right-12 -bottom-16 w-72 h-72 rounded-full bg-[#DDD1F3]/60 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 px-5 sm:px-10 lg:px-14 py-7 sm:py-10 min-h-[270px] sm:min-h-[340px]">
          {/* LEFT: Promotional Copy + CTA */}
          <div className="md:col-span-6 space-y-3 sm:space-y-4 text-center md:text-left">
            <div>
              <span className="font-script text-xl sm:text-2xl text-[#6D4C9E] block leading-none mb-1">
                {currentSlide.eyebrow}
              </span>
              <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-[#1E1633] tracking-tight leading-[1.08] uppercase">
                {currentSlide.headlineTop}
                <br />
                <span className="text-[#4B2E83]">{currentSlide.headlineBottom}</span>
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-[#4A4360] max-w-md mx-auto md:mx-0 leading-relaxed">
              {currentSlide.subtext}
            </p>

            {/* Compact Benefit Badges */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1.5 pt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#3C3354]">
              <span className="inline-flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#003835]" />
                <span>100% Original</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Award className="w-3.5 h-3.5 text-[#003835]" />
                <span>Dermatologist Tested</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Truck className="w-3.5 h-3.5 text-[#003835]" />
                <span>Same-Day Dispatch</span>
              </span>
            </div>

            <div className="pt-2 flex items-center justify-center md:justify-start space-x-3">
              <button
                type="button"
                onClick={onShopNow}
                className="px-6 py-2.5 rounded-full bg-[#0B1324] hover:bg-[#003835] text-white text-[11px] font-bold uppercase tracking-wider shadow-sm transition-all flex items-center space-x-2 cursor-pointer"
              >
                <span>SHOP NOW</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {/* Slide Dots */}
              <div className="flex items-center space-x-1.5 pl-1">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Hero slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      slideIdx === idx ? 'w-5 bg-[#4B2E83]' : 'w-2 bg-[#4B2E83]/30'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Circular Studio Pedestal Product Lineup */}
          <div className="md:col-span-6 relative flex flex-col items-center justify-center">
            <div className="relative flex items-end justify-center gap-2 sm:gap-4 z-10 pb-3">
              {currentSlide.products.map((prod, idx) => (
                <button
                  key={prod.id + idx}
                  type="button"
                  onClick={() => onOpenDetail(prod.id)}
                  className={`group bg-white/95 rounded-2xl p-2 sm:p-2.5 shadow-md hover:shadow-xl border border-white transition-all duration-300 cursor-pointer ${
                    idx === 1
                      ? 'w-24 h-28 sm:w-36 sm:h-40 -translate-y-2 z-20'
                      : 'w-20 h-24 sm:w-28 sm:h-32 hover:-translate-y-1'
                  }`}
                  title={`View ${prod.name}`}
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                </button>
              ))}
            </div>

            {/* White Circular Pedestal Base */}
            <div className="w-64 sm:w-96 h-6 sm:h-8 rounded-[100%] bg-gradient-to-b from-white to-[#DFD5F0] shadow-inner border border-white/80 -mt-5" />
          </div>
        </div>

        {/* Floating Bottom-Right WhatsApp / Skin Concierge Button */}
        <Link
          to="/contact"
          title="Chat with Grace Skin Concierge"
          className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
        </Link>
      </div>
    </section>
  );
};
