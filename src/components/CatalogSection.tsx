import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Filter, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CATEGORY_NAMES } from '../data/catalog';
import { ProductCard } from './ProductCard';
import type { CategoryName, Product } from '../types';

interface CatalogSectionProps {
  products: Product[];
  selectedCategory: CategoryName | 'All';
  onCategoryChange: (cat: CategoryName | 'All') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
}

type SortOption = 'featured' | 'price-low' | 'price-high' | 'newest';

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchQueryChange,
}) => {
  const [sort, setSort] = useState<SortOption>('featured');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [selectedFabric, setSelectedFabric] = useState<string>('All');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlyTrending, setOnlyTrending] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set)];
  }, [activeProducts]);

  const allFabrics = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => set.add(p.fabric));
    return ['All', ...Array.from(set).sort()];
  }, [activeProducts]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => p.colors.forEach((c) => set.add(c.name)));
    return ['All', ...Array.from(set).sort()];
  }, [activeProducts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = activeProducts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedSize !== 'All' && !p.sizes.includes(selectedSize)) return false;
      if (selectedFabric !== 'All' && p.fabric !== selectedFabric) return false;
      if (
        selectedColor !== 'All' &&
        !p.colors.some((c) => c.name.toLowerCase() === selectedColor.toLowerCase())
      ) {
        return false;
      }
      if (p.price > maxPrice) return false;
      if (onlyNew && !p.isNewArrival) return false;
      if (onlyTrending && !p.isTrending) return false;
      if (q) {
        const hay = `${p.name} ${p.fabric} ${p.category} ${p.productCode} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'price-low') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sort === 'price-high') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sort === 'newest') {
      list = [...list].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    } else {
      list = [...list].sort(
        (a, b) =>
          Number(b.isTrending) + Number(b.isBestSeller) - (Number(a.isTrending) + Number(a.isBestSeller))
      );
    }

    return list;
  }, [
    activeProducts,
    maxPrice,
    onlyNew,
    onlyTrending,
    searchQuery,
    selectedCategory,
    selectedColor,
    selectedFabric,
    selectedSize,
    sort,
  ]);

  const resetFilters = () => {
    onCategoryChange('All');
    onSearchQueryChange('');
    setSelectedSize('All');
    setSelectedFabric('All');
    setSelectedColor('All');
    setMaxPrice(15000);
    setOnlyNew(false);
    setOnlyTrending(false);
    setSort('featured');
  };

  return (
    <section id="collections" className="bg-[#F9F5EF] py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
              <Sparkles size={13} /> The Complete KIYO Wardrobe
            </span>
            <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-5xl font-medium text-[#2C1E21]">
              Curated <i className="font-normal text-[#713B43]">Collections</i>
            </h2>
          </div>
          <p className="max-w-md text-xs sm:text-sm text-[#766366]">
            Explore all {activeProducts.length} boutique creations across 10 heritage and contemporary categories.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="mt-9 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-[#E9DCC8]">
          {(['All', ...CATEGORY_NAMES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-medium tracking-[0.08em] transition ${
                  active
                    ? 'bg-[#713B43] text-[#F9F5EF] shadow-sm'
                    : 'bg-[#FCF9F4] text-[#766366] border border-[#E9DCC8] hover:border-[#713B43] hover:text-[#713B43]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search + Filter Toggle + Sort Bar */}
        <div className="mt-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#713B43]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search dress name, fabric, category, or product ID (e.g. KIYO-SS-001)..."
              className="w-full rounded-full border border-[#D9C8B0] bg-[#FCF9F4] pl-11 pr-4 py-2.5 text-xs sm:text-sm text-[#2C1E21] placeholder:text-[#766366] focus:border-[#713B43] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition ${
                showFilters
                  ? 'border-[#713B43] bg-[#713B43] text-[#F9F5EF]'
                  : 'border-[#D9C8B0] bg-[#FCF9F4] text-[#713B43] hover:border-[#713B43]'
              }`}
            >
              <Filter size={14} /> Filters
            </button>

            <label className="inline-flex items-center gap-2 rounded-full border border-[#D9C8B0] bg-[#FCF9F4] px-4 py-2 text-xs text-[#713B43]">
              <SlidersHorizontal size={14} />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                aria-label="Sort products"
                className="bg-transparent text-xs font-medium text-[#2C1E21] focus:outline-none"
              >
                <option value="featured">Sort: Popular & Featured</option>
                <option value="newest">Sort: Newest Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </label>

            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#766366]">
              {filtered.length} {filtered.length === 1 ? 'Style' : 'Styles'}
            </span>
          </div>
        </div>

        {/* Expandable Filter Panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
          >
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Size
              </label>
              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3 py-2 text-xs text-[#2C1E21]"
              >
                {allSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Fabric
              </label>
              <select
                value={selectedFabric}
                onChange={(e) => setSelectedFabric(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3 py-2 text-xs text-[#2C1E21]"
              >
                {allFabrics.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Colour
              </label>
              <select
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3 py-2 text-xs text-[#2C1E21]"
              >
                {allColors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Max Price: ₹{maxPrice.toLocaleString('en-IN')}
              </label>
              <input
                type="range"
                min={1000}
                max={15000}
                step={250}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-3 w-full accent-[#713B43]"
              />
            </div>

            <div className="flex flex-col justify-between gap-2">
              <div className="flex flex-wrap gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#2C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyNew}
                    onChange={(e) => setOnlyNew(e.target.checked)}
                    className="accent-[#713B43]"
                  />
                  New Arrivals
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#2C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyTrending}
                    onChange={(e) => setOnlyTrending(e.target.checked)}
                    className="accent-[#713B43]"
                  />
                  Trending
                </label>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9C8B0] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
              >
                <RotateCcw size={12} /> Reset Filters
              </button>
            </div>
          </motion.div>
        )}

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] py-16 px-6 text-center">
            <p className="font-['Playfair_Display'] text-2xl text-[#2C1E21]">
              No matching garments found
            </p>
            <p className="mt-2 text-xs sm:text-sm text-[#766366]">
              Try clearing a filter or searching by fabric name, category, or KIYO product code.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-[#713B43] px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
            >
              Show All {activeProducts.length} Styles
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
