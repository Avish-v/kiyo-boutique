import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { DEMO_TESTIMONIALS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { getSupabaseClient } from '../lib/supabase';
import { buildWhatsAppUrl } from '../lib/format';
import { ProductCard } from './ProductCard';
import { InstagramIcon, KiyoCrest } from './ui/BrandIcons';

export const EditorialSections: React.FC = () => {
  const { products, siteSettings, addToast } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const newArrivals = products.filter((p) => p.isActive && p.isNewArrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.isActive && p.isBestSeller).slice(0, 4);
  const galleryPreview = products.filter((p) => p.isActive).slice(0, 6);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      addToast({ type: 'error', title: 'Please enter a valid email address.' });
      return;
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('newsletter_subscribers')
        .upsert({ email: newsletterEmail.trim().toLowerCase() });
    }
    setSubscribed(true);
    setNewsletterEmail('');
    addToast({
      type: 'success',
      title: 'Welcome to the KIYO Circle',
      description: 'You will receive early previews of new seasonal drops.',
    });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.message.trim()) {
      addToast({ type: 'error', title: 'Please fill in your name and styling inquiry.' });
      return;
    }
    const waUrl = buildWhatsAppUrl(
      siteSettings.whatsappNumber,
      `Hello KIYO BOUTIQUE, I am ${contactForm.name} (${contactForm.email}). ${contactForm.message}`
    );
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <>
      {/* 1. NEW ARRIVALS */}
      <section id="new-arrivals" className="bg-[#FCF9F4] py-20 px-4 sm:px-6 lg:px-8 border-t border-[#E9DCC8]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
                Fresh From The Atelier
              </span>
              <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
                New <i className="font-normal text-[#713B43]">Arrivals</i>
              </h2>
            </div>
            <a
              href="#collections"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#713B43] hover:text-[#4C282F]"
            >
              View Full Wardrobe <ArrowRight size={15} />
            </a>
          </div>
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 2. BEST SELLERS */}
      <section className="bg-[#E9DCC8]/35 py-20 px-4 sm:px-6 lg:px-8 border-y border-[#E9DCC8]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
                Most Cherished Silhouettes
              </span>
              <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
                Boutique <i className="font-normal text-[#713B43]">Best Sellers</i>
              </h2>
            </div>
            <a
              href="#collections"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#713B43] hover:text-[#4C282F]"
            >
              Explore All 50 Styles <ArrowRight size={15} />
            </a>
          </div>
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED COLLECTIONS + ABOUT KIYO */}
      <section id="about" className="bg-[#713B43] text-[#F9F5EF] py-24 px-6 sm:px-10 lg:px-12">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7 }}
            className="relative mx-auto flex aspect-square w-full max-w-[360px] flex-col items-center justify-center rounded-full border border-[#E9DCC8]/35 p-10 text-center"
          >
            <div className="absolute inset-5 rounded-full border border-dashed border-[#E9DCC8]/25" />
            <KiyoCrest className="h-16 w-16 text-[#E9DCC8]" />
            <h3 className="mt-4 font-['Playfair_Display'] text-3xl leading-snug text-[#F9F5EF]">
              THE KIYO
              <br />
              <i className="text-[#E9DCC8]">ATELIER</i>
            </h3>
            <p className="mt-2 text-[10px] uppercase tracking-[0.28em] text-[#E9DCC8]/85">
              Wear Your Story
            </p>
          </motion.div>

          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E9DCC8]">
              About KIYO BOUTIQUE
            </span>
            <h2 className="mt-3 font-['Playfair_Display'] text-3xl sm:text-5xl font-medium leading-[1.08] text-[#F9F5EF]">
              Crafted for grace,
              <br />
              <i className="font-normal text-[#E9DCC8]">woven to linger.</i>
            </h2>
            <p className="mt-6 text-sm sm:text-base leading-relaxed text-[#F9F5EF]/88">
              Born from a devotion to Indian textile heritage and modern poise, KIYO BOUTIQUE brings together pure Kanjivaram and Banarasi silks, hand-embroidered Lucknowi chikankari, airy mulmul cottons, and contemporary couture silhouettes.
            </p>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F9F5EF]/80">
              Every garment is curated in limited batches—honouring master weavers while tailoring proportions for effortless movement from sunlit rituals to candlelit receptions.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#collections"
                className="inline-flex items-center gap-3 rounded-full bg-[#E9DCC8] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4C282F] hover:bg-[#F9F5EF] transition"
              >
                Explore Heritage Edit <ArrowUpRight size={16} />
              </a>
              <a
                href={siteSettings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#E9DCC8]/50 px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#E9DCC8]/10 transition"
              >
                <InstagramIcon size={16} /> @kiyo__boutique_
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE KIYO */}
      <section className="bg-[#F9F5EF] py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
              The KIYO Standard
            </span>
            <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
              Why Choose <i className="font-normal text-[#713B43]">KIYO</i>
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Award,
                title: 'Authentic Textiles',
                body: 'Pure soft silks, handloom Jamdani cottons, Chanderi weaves, and breathable mulmul.',
              },
              {
                icon: Sparkles,
                title: 'Artisanal Finishing',
                body: 'Zardosi, mirror-work, gota patti, and pearl detailing inspected piece by piece.',
              },
              {
                icon: Truck,
                title: 'Insured Pan-India Delivery',
                body: 'Complimentary insured shipping above ₹2,999 with protective muslin wrap.',
              },
              {
                icon: ShieldCheck,
                title: 'Trusted Payments',
                body: 'Server-verified Razorpay UPI, cards & netbanking alongside Cash on Delivery.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#713B43]/10 text-[#713B43]">
                  <item.icon size={20} />
                </div>
                <h3 className="mt-4 font-['Playfair_Display'] text-lg font-medium text-[#2C1E21]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#766366]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS (Illustrative Demo Stories) */}
      <section className="bg-[#FCF9F4] py-20 px-4 sm:px-6 lg:px-8 border-y border-[#E9DCC8]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
                Client Reflections · Illustrative Showcase
              </span>
              <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
                Worn With <i className="font-normal text-[#713B43]">Warmth</i>
              </h2>
            </div>
            <span className="text-[10px] uppercase tracking-[0.16em] text-[#766366]">
              Demo editorial stories for preview
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E9DCC8] bg-[#F9F5EF] p-6"
              >
                <p className="font-['Cormorant_Garamond'] italic text-lg leading-relaxed text-[#2C1E21]">
                  “{t.quote}”
                </p>
                <footer className="mt-5 border-t border-[#E9DCC8] pt-4">
                  <p className="text-xs font-semibold text-[#713B43]">
                    {t.name} · {t.city}
                  </p>
                  <p className="text-[11px] text-[#766366] mt-0.5">{t.garment}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. INSTAGRAM GALLERY (@kiyo__boutique_) */}
      <section className="bg-[#F9F5EF] py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
                <InstagramIcon size={14} /> @kiyo__boutique_
              </span>
              <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
                On <i className="font-normal text-[#713B43]">Instagram</i>
              </h2>
            </div>
            <a
              href={siteSettings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition w-fit"
            >
              <InstagramIcon size={15} /> Follow @kiyo__boutique_ <ArrowUpRight size={14} />
            </a>
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {galleryPreview.map((item) => (
              <Link
                key={item.id}
                to={`/product/${item.id}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#E9DCC8] bg-[#E9DCC8]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-[#4C282F]/0 group-hover:bg-[#4C282F]/35 transition flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 rounded-full bg-[#F9F5EF] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#713B43] transition">
                    Shop Look
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. NEWSLETTER + CONTACT SECTION */}
      <section
        id="contact"
        className="bg-[#E9DCC8]/55 py-20 px-4 sm:px-6 lg:px-8 border-t border-[#D9C8B0]"
      >
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Newsletter + Contact Details */}
          <div className="flex flex-col justify-between space-y-8">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
                Private Previews & Atelier Concierge
              </span>
              <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
                Join The <i className="font-normal text-[#713B43]">KIYO Circle</i>
              </h2>
              <p className="mt-3 max-w-md text-sm text-[#57474A]">
                Receive invitations to festive couture drops, heirloom weave releases, and private trunk shows.
              </p>

              <form onSubmit={handleNewsletter} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 rounded-full border border-[#D9C8B0] bg-[#FCF9F4] px-5 py-3 text-xs sm:text-sm text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#713B43] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition"
                >
                  {subscribed ? (
                    <>
                      <Check size={14} /> Joined
                    </>
                  ) : (
                    'Subscribe'
                  )}
                </button>
              </form>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-[#2C1E21] border-t border-[#D9C8B0] pt-6">
              <p className="flex items-center gap-3">
                <MapPin size={16} className="text-[#713B43] shrink-0" />
                <span>{siteSettings.boutiqueAddress}</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail size={16} className="text-[#713B43] shrink-0" />
                <a href={`mailto:${siteSettings.contactEmail}`} className="hover:text-[#713B43]">
                  {siteSettings.contactEmail}
                </a>
              </p>
              <p className="flex items-center gap-3">
                <Phone size={16} className="text-[#713B43] shrink-0" />
                <span>{siteSettings.contactPhone}</span>
              </p>
            </div>
          </div>

          {/* Direct Styling / Contact Form */}
          <form
            onSubmit={handleContactSubmit}
            className="rounded-3xl border border-[#D9C8B0] bg-[#FCF9F4] p-6 sm:p-8 shadow-sm space-y-4"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#713B43]">
              Personal Styling Inquiry
            </span>
            <h3 className="font-['Playfair_Display'] text-2xl font-medium text-[#2C1E21]">
              Speak With Our Stylists
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Your Full Name"
                value={contactForm.name}
                onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-3 text-xs text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={contactForm.email}
                onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-3 text-xs text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Ask about saree draping, custom sizing, bridal trousseaus, or order assistance..."
              value={contactForm.message}
              onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
              className="w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-3 text-xs text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition"
            >
              <MessageCircle size={15} /> Connect via WhatsApp Concierge
            </button>
          </form>
        </div>
      </section>
    </>
  );
};
