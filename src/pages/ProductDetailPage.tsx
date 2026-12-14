import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { buildWhatsAppUrl, formatINR } from '../lib/format';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, siteSettings } = useStore();
  const { addToCart, openCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const product = useMemo(
    () => products.find((p) => p.id === id || p.productCode === id || p.slug === id),
    [id, products]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (product) {
      setActiveImageIdx(0);
      setSelectedSize(product.sizes[0] || 'Free Size');
      setSelectedColor(product.colors[0]?.name || 'Default');
      setQuantity(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-24 text-center">
        <h1 className="font-['Playfair_Display'] text-3xl text-[#2C1E21]">Garment Not Found</h1>
        <p className="mt-3 text-sm text-[#766366]">
          The requested piece may have been archived or moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#713B43] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
        >
          <ArrowLeft size={15} /> Back to Boutique
        </Link>
      </div>
    );
  }

  const gallery = product.images.length > 0 ? product.images : [product.image];
  const currentImage = gallery[activeImageIdx] || product.image;
  const wishlisted = isWishlisted(product.id);

  const related = products
    .filter((p) => p.isActive && p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleAdd = () => {
    const ok = addToCart(product, selectedSize, selectedColor, quantity);
    if (ok) openCart();
  };

  const handleBuyNow = () => {
    const ok = addToCart(product, selectedSize, selectedColor, quantity);
    if (ok) navigate('/checkout');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || gallery.length <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 40) {
      setActiveImageIdx((prev) =>
        dx < 0 ? (prev + 1) % gallery.length : (prev - 1 + gallery.length) % gallery.length
      );
    }
    touchStartX.current = null;
  };

  const waLink = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    `Hi KIYO BOUTIQUE, I would like styling & sizing assistance for ${product.name} (${product.productCode}, ${formatINR(product.price)}).`
  );

  return (
    <div className="bg-[#F9F5EF] py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#766366] mb-8">
          <Link to="/" className="hover:text-[#713B43] inline-flex items-center gap-1.5">
            <ArrowLeft size={14} /> Boutique
          </Link>
          <span>/</span>
          <span>{product.category}</span>
          <span>/</span>
          <span className="text-[#713B43] font-medium truncate">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Interactive Zoomable & Swipeable Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setZoomPos(null)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onClick={() => setLightboxOpen(true)}
              className="group relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[#E9DCC8] bg-[#E9DCC8] cursor-zoom-in shadow-md"
            >
              <motion.img
                key={currentImage}
                src={currentImage}
                alt={product.name}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="h-full w-full object-cover transition-transform duration-200"
                style={
                  zoomPos
                    ? {
                        transform: 'scale(1.75)',
                        transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                      }
                    : undefined
                }
              />
              <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-[#F9F5EF]/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#713B43] backdrop-blur-sm">
                <ZoomIn size={13} /> Zoom
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                      idx === activeImageIdx
                        ? 'border-[#713B43] shadow-sm'
                        : 'border-[#E9DCC8] opacity-75 hover:opacity-100'
                    }`}
                    aria-label={`View gallery photo ${idx + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Editorial Details & Purchase Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#713B43]">
                  {product.category}
                </span>
                <span className="text-[#D9C8B0]">•</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#766366]">
                  ID: {product.productCode}
                </span>
                {product.isTrending && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#713B43]/10 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#713B43]">
                    <Sparkles size={11} /> Trending
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium leading-tight text-[#2C1E21]">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-4">
                <span className="text-2xl sm:text-3xl font-semibold text-[#713B43]">
                  {formatINR(product.price)}
                </span>
                <span className="text-xs text-[#766366]">Inclusive of boutique finishing</span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#57474A] border-y border-[#E9DCC8] py-5">
              {product.description}
            </p>

            {/* Fabric & Stock */}
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-4 text-xs">
              <div>
                <span className="block text-[9px] uppercase tracking-[0.18em] text-[#766366]">
                  Fabric
                </span>
                <strong className="mt-1 block text-sm font-medium text-[#2C1E21]">
                  {product.fabric}
                </strong>
              </div>
              <div>
                <span className="block text-[9px] uppercase tracking-[0.18em] text-[#766366]">
                  Availability
                </span>
                <strong
                  className={`mt-1 block text-sm font-medium ${
                    product.stock === 0
                      ? 'text-[#713B43]'
                      : product.stock <= product.lowStockThreshold
                      ? 'text-[#713B43]'
                      : 'text-[#2C1E21]'
                  }`}
                >
                  {product.stock === 0
                    ? 'Temporarily Sold Out'
                    : product.stock <= product.lowStockThreshold
                    ? `Only ${product.stock} left in studio`
                    : `In Stock (${product.stock} available)`}
                </strong>
              </div>
            </div>

            {/* Colour Options */}
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#713B43]">
                Colour: <span className="text-[#2C1E21]">{selectedColor}</span>
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition ${
                        active
                          ? 'border-[#713B43] bg-[#FCF9F4] font-semibold text-[#713B43] shadow-sm'
                          : 'border-[#D9C8B0] bg-transparent text-[#57474A] hover:border-[#713B43]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-[#2C1E21]/20"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection */}
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#713B43]">
                Select Size
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[56px] rounded-xl border px-4 py-2.5 text-xs font-medium transition ${
                        active
                          ? 'border-[#713B43] bg-[#713B43] text-[#F9F5EF] shadow-sm'
                          : 'border-[#D9C8B0] bg-[#FCF9F4] text-[#2C1E21] hover:border-[#713B43]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Primary Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-[#D9C8B0] bg-[#FCF9F4] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 rounded-full"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-[#2C1E21]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 rounded-full disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleAdd}
                  className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-full bg-[#713B43] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] disabled:opacity-50 transition shadow-md"
                >
                  <ShoppingBag size={16} />
                  {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
                    wishlisted
                      ? 'border-[#713B43] bg-[#713B43] text-[#F9F5EF]'
                      : 'border-[#D9C8B0] bg-[#FCF9F4] text-[#713B43] hover:border-[#713B43]'
                  }`}
                >
                  <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleBuyNow}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#713B43] bg-[#E9DCC8] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#4C282F] hover:bg-[#DFCCB0] disabled:opacity-50 transition"
                >
                  <Check size={15} /> Buy Now
                </button>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D9C8B0] bg-[#FCF9F4] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#713B43] hover:border-[#713B43] transition"
                >
                  <MessageCircle size={15} /> Ask Stylist on WhatsApp
                </a>
              </div>
            </div>

            {/* Trust Notes */}
            <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] text-[#57474A]">
              <div className="flex items-center gap-2">
                <Truck size={15} className="text-[#713B43] shrink-0" />
                <span>Free insured shipping over ₹2,999</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#713B43] shrink-0" />
                <span>7-day atelier exchange support</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Creations */}
        {related.length > 0 && (
          <div className="mt-20 border-t border-[#E9DCC8] pt-14">
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#713B43]">
              Complete The Look
            </span>
            <h2 className="mt-2 font-['Playfair_Display'] text-2xl sm:text-3xl font-medium text-[#2C1E21]">
              More in <i className="font-normal text-[#713B43]">{product.category}</i>
            </h2>
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Fullscreen Image Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E21]/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <img
            src={currentImage}
            alt={product.name}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
