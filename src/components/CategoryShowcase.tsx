import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import type { CategoryName } from '../types';

interface CategoryShowcaseProps {
  onSelectCategory: (category: CategoryName) => void;
}

export const CategoryShowcase: React.FC<CategoryShowcaseProps> = ({ onSelectCategory }) => {
  const handlePick = (cat: CategoryName) => {
    onSelectCategory(cat);
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="bg-[#FCF9F4] py-20 px-4 sm:px-6 lg:px-8 border-y border-[#E9DCC8]">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
              Ten Curated Worlds
            </span>
            <h2 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
              Shop by <i className="font-normal text-[#713B43]">Category</i>
            </h2>
          </div>
          <p className="max-w-md text-xs sm:text-sm text-[#766366]">
            Five distinct studio creations across each of our ten signature categories — from heirloom silk drapes to sculpted modern co-ords.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          {CATEGORIES.map((cat, idx) => (
            <motion.button
              key={cat.slug}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.28) }}
              onClick={() => handlePick(cat.name)}
              className="group relative overflow-hidden rounded-2xl border border-[#E9DCC8] bg-[#F9F5EF] text-left shadow-sm hover:border-[#713B43] transition"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#E9DCC8]">
                <img
                  src={cat.coverImage}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2C1E21]/80 via-[#2C1E21]/15 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#F9F5EF]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-['Playfair_Display'] text-sm sm:text-base font-medium leading-tight">
                    {cat.name}
                  </h3>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-[#E9DCC8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  />
                </div>
                <p className="mt-0.5 text-[10px] text-[#E9DCC8]/90 line-clamp-1">{cat.tagline}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
};
