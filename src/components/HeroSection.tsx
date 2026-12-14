import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { HeroSilkCanvas } from './three/HeroSilkCanvas';

gsap.registerPlugin(ScrollTrigger);

export const HeroSection: React.FC = () => {
  const { siteSettings } = useStore();
  const sectionRef = useRef<HTMLElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) return;

    const ctx = gsap.context(() => {
      if (videoWrapRef.current && sectionRef.current) {
        gsap.to(videoWrapRef.current, {
          yPercent: 14,
          scale: 1.07,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (contentRef.current && sectionRef.current) {
        gsap.fromTo(
          contentRef.current.children,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.1,
            duration: 0.9,
            ease: 'power3.out',
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative min-h-[640px] h-[88vh] max-h-[860px] w-full overflow-hidden bg-[#4C282F] text-[#F9F5EF]"
    >
      {/* Parallax Video + Elegant CSS Silk Fallback */}
      <div ref={videoWrapRef} className="absolute inset-0 will-change-transform">
        {/* CSS Animated Luxury Silk Fallback (visible immediately or if video fails) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, #4C282F 0%, #713B43 48%, #B69A70 100%)',
          }}
        >
          <div
            className="kiyo-silk-fallback-a absolute -top-28 right-[4%] h-[68vw] w-[46vw] rounded-[48%] opacity-45 blur-[2px]"
            style={{
              background:
                'linear-gradient(115deg, #E9DCC8 0%, #713B43 45%, #E9DCC8 72%, #4C282F 100%)',
            }}
          />
          <div
            className="kiyo-silk-fallback-b absolute top-[14%] right-[24%] h-[52vw] w-[30vw] rounded-[48%] opacity-25 blur-[1px]"
            style={{
              background:
                'linear-gradient(140deg, #F9F5EF 0%, #713B43 60%, #4C282F 100%)',
            }}
          />
        </div>

        {/* Google Flow Generated Silk Video */}
        {!videoFailed && (
          <video
            key={siteSettings.heroVideoUrl}
            className="relative z-[1] h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
          >
            <source src={siteSettings.heroVideoUrl || '/videos/hero.mp4'} type="video/mp4" />
          </video>
        )}
      </div>

      {/* Three.js Floating Silk Ribbons & Subtle Champagne Particles */}
      <HeroSilkCanvas reducedMotion={reducedMotion} />

      {/* Burgundy Editorial Overlay for High Contrast Readability */}
      <div
        className="absolute inset-0 z-[3] pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(44,24,28,0.84) 0%, rgba(76,40,47,0.56) 48%, rgba(76,40,47,0.18) 100%), linear-gradient(0deg, rgba(44,24,28,0.52) 0%, transparent 40%)',
        }}
      />

      {/* Editorial Hero Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-6 sm:px-10 lg:px-12">
        <div ref={contentRef} className="max-w-xl">
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#E9DCC8]">
            <Sparkles size={13} />
            {siteSettings.heroEyebrow}
          </span>

          <h1 className="mt-5 font-['Playfair_Display'] text-[clamp(2.9rem,6.5vw,5.4rem)] font-medium leading-[0.98] tracking-[0.02em] text-[#F9F5EF]">
            {siteSettings.heroTitle}
            <span className="mt-2 block font-['Cormorant_Garamond'] italic font-normal text-[clamp(2rem,4.5vw,3.6rem)] text-[#E9DCC8]">
              {siteSettings.heroTagline}
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm sm:text-base leading-relaxed text-[#F9F5EF]/88">
            {siteSettings.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => scrollToSection('collections')}
              className="inline-flex items-center gap-3 rounded-full bg-[#E9DCC8] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4C282F] hover:bg-[#F9F5EF] transition shadow-lg"
            >
              Explore Collection <ArrowUpRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('trending')}
              className="inline-flex items-center gap-3 rounded-full border border-[#E9DCC8]/60 bg-[#4C282F]/35 px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] backdrop-blur-sm hover:bg-[#E9DCC8]/15 transition"
            >
              Shop Trending
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Vertical Season Tag */}
      <div className="hidden lg:block absolute right-7 top-1/2 -translate-y-1/2 z-10 [writing-mode:vertical-rl] text-[9px] uppercase tracking-[0.28em] text-[#E9DCC8]/80">
        NEW SEASON · COUTURE 2026
      </div>

      {/* Hero Footer Bar */}
      <div className="absolute bottom-6 left-0 right-0 z-10 mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-12 text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#E9DCC8]/85">
        <span>HANDCRAFTED IN INDIA</span>
        <button
          type="button"
          onClick={() => scrollToSection('trending')}
          className="inline-flex items-center gap-2 hover:text-[#F9F5EF] transition"
        >
          Scroll to Discover <ArrowDown size={13} />
        </button>
        <span className="hidden sm:inline">50 CURATED PIECES</span>
      </div>
    </section>
  );
};
