import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Heart, ShoppingBag } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/format';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart, openCart } = useCart();
  const wishlisted = isWishlisted(product.id);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = addToCart(
      product,
      product.sizes[0] || 'Free Size',
      product.colors[0]?.name || 'Default',
      1
    );
    if (ok) openCart();
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <motion.article
      layout
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.25 }}
      className="group flex flex-col rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] overflow-hidden shadow-[0_8px_28px_rgba(76,40,47,0.05)] hover:shadow-[0_16px_40px_rgba(76,40,47,0.12)] transition-shadow"
    >
      <Link to={`/product/${product.id}`} className="relative block aspect-[3/4] overflow-hidden bg-[#E9DCC8]">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isTrending && (
            <span className="rounded-full bg-[#713B43] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#F9F5EF]">
              Trending
            </span>
          )}
          {product.isNewArrival && (
            <span className="rounded-full bg-[#F9F5EF]/95 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#713B43] border border-[#E9DCC8]">
              New Arrival
            </span>
          )}
          {product.stock <= 0 && (
            <span className="rounded-full bg-[#2C1E21]/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#F9F5EF]">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition ${
            wishlisted
              ? 'bg-[#713B43] text-[#F9F5EF]'
              : 'bg-[#F9F5EF]/90 text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF]'
          }`}
        >
          <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Quick Actions Bar */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleQuickAdd}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#713B43]/95 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F9F5EF] hover:bg-[#4C282F] disabled:opacity-50 transition"
          >
            <ShoppingBag size={13} />
            {product.stock > 0 ? 'Quick Add' : 'Sold Out'}
          </button>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F9F5EF]/95 text-[#713B43]">
            <ArrowUpRight size={15} />
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
              {product.category}
            </span>
            <span className="text-[9px] font-medium text-[#766366]">{product.productCode}</span>
          </div>
          <Link to={`/product/${product.id}`}>
            <h3 className="mt-1.5 font-['Playfair_Display'] text-base font-medium leading-snug text-[#2C1E21] group-hover:text-[#713B43] transition line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <p className="mt-0.5 text-xs text-[#766366] truncate">{product.fabric}</p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#E9DCC8]/70 pt-3">
          <strong className="text-sm font-semibold text-[#4C282F]">
            {formatINR(product.price)}
          </strong>
          <div className="flex items-center gap-1">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-3 w-3 rounded-full border border-[#2C1E21]/20"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
