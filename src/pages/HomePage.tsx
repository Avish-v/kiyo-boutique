import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { HeroSection } from '../components/HeroSection';
import { TrendingOrbit3D } from '../components/TrendingOrbit3D';
import { CategoryShowcase } from '../components/CategoryShowcase';
import { CatalogSection } from '../components/CatalogSection';
import { EditorialSections } from '../components/EditorialSections';
import type { CategoryName } from '../types';

interface HomePageProps {
  externalSearchQuery?: string;
}

export const HomePage: React.FC<HomePageProps> = ({ externalSearchQuery = '' }) => {
  const { products } = useStore();
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || externalSearchQuery);

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== '') {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  return (
    <div>
      <HeroSection />

      {/* Brand Philosophy Strip */}
      <section className="bg-[#E9DCC8] py-12 sm:py-16 px-6 text-center text-[#4C282F]">
        <span className="text-[10px] font-semibold uppercase tracking-[0.26em]">
          Made For Your Moments
        </span>
        <p className="mx-auto mt-4 max-w-3xl font-['Playfair_Display'] text-2xl sm:text-4xl font-medium leading-snug">
          From everyday grace to unforgettable celebrations — find the silhouette that feels like{' '}
          <i className="font-normal text-[#713B43]">you.</i>
        </p>
      </section>

      <TrendingOrbit3D products={products} />
      <CategoryShowcase onSelectCategory={setSelectedCategory} />
      <CatalogSection
        products={products}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
      />
      <EditorialSections />
    </div>
  );
};
