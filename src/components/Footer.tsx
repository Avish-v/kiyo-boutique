import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../lib/format';
import { InstagramIcon } from './ui/BrandIcons';
import { PolicyModal, type PolicyKey } from './ui/PolicyModal';

export const Footer: React.FC = () => {
  const { siteSettings } = useStore();
  const [policy, setPolicy] = useState<PolicyKey>(null);

  return (
    <>
      <footer className="bg-[#4C282F] text-[#E9DCC8] pt-16 pb-8 px-4 sm:px-6 lg:px-8 border-t border-[#713B43]">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-[#E9DCC8]/15">
            <div className="md:col-span-2">
              <div className="font-['Playfair_Display'] text-3xl font-semibold tracking-[0.1em] text-[#F9F5EF]">
                KIYO<span className="text-[#E9DCC8]">.</span>
                <span className="block text-[9px] font-['DM_Sans'] font-semibold tracking-[0.34em] text-[#E9DCC8]/85 mt-1">
                  BOUTIQUE
                </span>
              </div>
              <p className="mt-4 font-['Cormorant_Garamond'] italic text-xl text-[#E9DCC8]">
                Wear Your Story.
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#E9DCC8]/80">
                Luxury Indian fashion crafted in timeless burgundy, champagne beige, and warm ivory palettes alongside vibrant heirloom weaves.
              </p>
              <div className="mt-5 flex items-center gap-3">
                <a
                  href={siteSettings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E9DCC8]/30 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#E9DCC8] hover:text-[#4C282F] transition"
                >
                  <InstagramIcon size={14} /> Instagram
                </a>
                <a
                  href={buildWhatsAppUrl(
                    siteSettings.whatsappNumber,
                    'Hello KIYO BOUTIQUE, I would like styling assistance.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E9DCC8]/30 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#E9DCC8] hover:text-[#4C282F] transition"
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
              </div>
            </div>

            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F9F5EF]">
                Boutique
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-[#E9DCC8]/85">
                <li>
                  <a href="/#collections" className="hover:text-[#F9F5EF]">
                    All 50 Creations
                  </a>
                </li>
                <li>
                  <a href="/#trending" className="hover:text-[#F9F5EF]">
                    Trending 3D Orbit
                  </a>
                </li>
                <li>
                  <a href="/#new-arrivals" className="hover:text-[#F9F5EF]">
                    New Arrivals
                  </a>
                </li>
                <li>
                  <Link to="/account" className="hover:text-[#F9F5EF]">
                    Customer Account
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="hover:text-[#F9F5EF]">
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F9F5EF]">
                Policies & Care
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-[#E9DCC8]/85">
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('shipping')}
                    className="hover:text-[#F9F5EF] text-left"
                  >
                    Shipping & Dispatch
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('returns')}
                    className="hover:text-[#F9F5EF] text-left"
                  >
                    Returns & Exchanges
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('privacy')}
                    className="hover:text-[#F9F5EF] text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('terms')}
                    className="hover:text-[#F9F5EF] text-left"
                  >
                    Terms & Conditions
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] uppercase tracking-[0.18em] text-[#E9DCC8]/70">
            <span>© 2026 KIYO BOUTIQUE. ALL RIGHTS RESERVED.</span>
            <span>INR (₹) · SECURED BY RAZORPAY & SUPABASE</span>
          </div>
        </div>
      </footer>

      <PolicyModal policy={policy} onClose={() => setPolicy(null)} />
    </>
  );
};
