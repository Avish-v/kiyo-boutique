import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

interface NavbarProps {
  onSearchSelect?: (query: string) => void;
}

const NAV_ITEMS = [
  { label: 'Home', hash: '#home' },
  { label: 'New Arrivals', hash: '#new-arrivals' },
  { label: 'Collections', hash: '#collections' },
  { label: 'Trending', hash: '#trending' },
  { label: 'About Us', hash: '#about' },
  { label: 'Contact', hash: '#contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ onSearchSelect }) => {
  const { itemCount, openCart } = useCart();
  const { wishlistIds } = useWishlist();
  const { user, isAdmin } = useAuth();
  const { products, siteSettings } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const quickMatches = query.trim()
    ? products
        .filter((p) => p.isActive)
        .filter((p) =>
          `${p.name} ${p.fabric} ${p.category} ${p.productCode}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        )
        .slice(0, 6)
    : [];

  const handleApplyToCatalog = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchSelect) {
      onSearchSelect(query);
    }
    setSearchOpen(false);
    if (location.pathname !== '/') {
      navigate(`/?q=${encodeURIComponent(query)}#collections`);
    } else {
      document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-[#4C282F] text-[#F9F5EF] py-2 px-4 text-center text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.2em]">
        {siteSettings.announcementText}
      </div>

      <header className="sticky top-0 z-40 border-b border-[#E9DCC8] bg-[#F9F5EF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
            aria-label="Open navigation menu"
          >
            <Menu size={21} />
          </button>

          {/* Brand Wordmark */}
          <Link
            to="/"
            onClick={() => handleNavClick('#home')}
            className="flex flex-col items-start group"
          >
            <span className="font-['Playfair_Display'] text-2xl sm:text-[28px] font-semibold tracking-[0.1em] text-[#713B43] leading-none">
              KIYO<span className="text-[#B69A70]">.</span>
            </span>
            <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.34em] text-[#766366] group-hover:text-[#713B43] transition">
              BOUTIQUE
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.hash)}
                className="text-xs font-medium uppercase tracking-[0.16em] text-[#2C1E21]/80 hover:text-[#713B43] transition relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-[#713B43] hover:after:w-full after:transition-all"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
              aria-label="Search boutique catalogue"
            >
              <Search size={19} />
            </button>

            <Link
              to="/account?tab=wishlist"
              className="relative rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
              aria-label="Wishlist"
            >
              <Heart size={19} />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#713B43] px-1 text-[9px] font-semibold text-[#F9F5EF]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              className="hidden sm:flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
              aria-label="Customer Account"
            >
              <User size={18} />
              <span className="hidden md:inline max-w-[90px] truncate">
                {user ? user.fullName || 'Account' : 'Sign In'}
              </span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1 rounded-full border border-[#713B43]/30 bg-[#713B43]/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition"
              >
                <ShieldCheck size={13} /> Admin
              </Link>
            )}

            <button
              type="button"
              onClick={openCart}
              className="relative flex items-center gap-2 rounded-full bg-[#713B43] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition shadow-sm"
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={15} />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E9DCC8] px-1 text-[9px] font-bold text-[#4C282F]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Live Search Popover Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-t border-[#E9DCC8] bg-[#FCF9F4]"
            >
              <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
                <form onSubmit={handleApplyToCatalog} className="flex items-center gap-3">
                  <Search size={18} className="text-[#713B43] shrink-0" />
                  <input
                    type="search"
                    autoFocus
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      onSearchSelect?.(e.target.value);
                    }}
                    placeholder="Search by dress name, fabric (e.g. Kanjivaram, Organza), category, or ID (KIYO-SS-001)..."
                    className="w-full bg-transparent py-1.5 text-sm text-[#2C1E21] placeholder:text-[#766366] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="submit"
                      className="rounded-full bg-[#713B43] px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] shrink-0"
                    >
                      View All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery('');
                      onSearchSelect?.('');
                    }}
                    className="p-1.5 text-[#766366] hover:text-[#713B43]"
                    aria-label="Close search"
                  >
                    <X size={18} />
                  </button>
                </form>

                {quickMatches.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-3 border-t border-[#E9DCC8]/70">
                    {quickMatches.map((item) => (
                      <Link
                        key={item.id}
                        to={`/product/${item.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 rounded-xl border border-[#E9DCC8] bg-[#F9F5EF] p-2 hover:border-[#713B43] transition"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-12 w-10 rounded-lg object-cover shrink-0 bg-[#E9DCC8]"
                        />
                        <div className="min-w-0">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#713B43]">
                            {item.productCode}
                          </p>
                          <p className="truncate text-xs font-medium text-[#2C1E21]">
                            {item.name}
                          </p>
                          <p className="text-[11px] font-semibold text-[#4C282F]">
                            {formatINR(item.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div
              className="absolute inset-0 bg-[#2C1E21]/55 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              drag="x"
              dragConstraints={{ left: -260, right: 0 }}
              dragElastic={0.1}
              onDragEnd={(_, info) => {
                if (info.offset.x < -80) setMobileOpen(false);
              }}
              className="relative flex h-full w-[min(82vw,320px)] flex-col justify-between bg-[#F9F5EF] p-6 shadow-2xl border-r border-[#E9DCC8]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#E9DCC8] pb-4">
                  <div>
                    <span className="font-['Playfair_Display'] text-2xl font-semibold tracking-[0.08em] text-[#713B43]">
                      KIYO.
                    </span>
                    <span className="block text-[8px] uppercase tracking-[0.3em] text-[#766366]">
                      Wear Your Story
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/50"
                    aria-label="Close navigation menu"
                  >
                    <X size={20} />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile navigation">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item.hash)}
                      className="flex items-center justify-between rounded-xl px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#2C1E21] hover:bg-[#E9DCC8]/50 hover:text-[#713B43] transition"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="space-y-3 border-t border-[#E9DCC8] pt-5">
                <Link
                  to="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl border border-[#E9DCC8] bg-[#FCF9F4] px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#713B43]"
                >
                  <User size={16} />
                  {user ? user.fullName || 'My Account' : 'Customer Login / Register'}
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl bg-[#713B43] px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#F9F5EF]"
                  >
                    <ShieldCheck size={16} /> Admin Dashboard
                  </Link>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
