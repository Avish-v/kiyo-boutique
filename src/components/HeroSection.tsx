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
  const videoElRef = useRef<HTMLVideoElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const vid = videoElRef.current;
    if (vid) {
      vid.muted = true;
      vid.defaultMuted = true;
      vid.play().catch(() => {
        // Autoplay fallback handled gracefully
      });
    }
  }, [siteSettings.heroVideoUrl]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) return;

    const ctx = gsap.context(() => {
      if (videoWrapRef.current && sectionRef.current) {
        gsap.to(videoWrapRef.current, {
          yPercent: 6,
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
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.09,
            duration: 0.8,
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
      className="relative w-full overflow-hidden bg-[#1B0B0F] text-[#F9F5EF]"
    >
      {/* Full-width 16:9 uncropped 3D video stage so 100% of the saree & silk video is visible */}
      <div className="relative w-full md:aspect-video md:max-h-[88vh] md:min-h-[520px] flex flex-col justify-end">
        {/* Video Layer */}
        <div
          ref={videoWrapRef}
          className="relative w-full aspect-video md:absolute md:inset-0 md:aspect-auto will-change-transform bg-[#1B0B0F]"
        >
          {/* CSS Animated Luxury Silk Fallback (rendered only when video is unavailable) */}
          {videoFailed && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(125deg, #2C1519 0%, #713B43 52%, #B69A70 100%)',
              }}
            >
              <div
                className="kiyo-silk-fallback-a absolute -top-24 right-[6%] h-[62vw] w-[42vw] rounded-[48%] opacity-40 blur-[2px]"
                style={{
                  background:
                    'linear-gradient(115deg, #E9DCC8 0%, #713B43 45%, #E9DCC8 72%, #4C282F 100%)',
                }}
              />
            </div>
          )}

          {!videoFailed && (
            <video
              ref={videoElRef}
              key={siteSettings.heroVideoUrl}
              className="relative z-[1] h-full w-full object-contain"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onError={() => setVideoFailed(true)}
            >
              <source src={siteSettings.heroVideoUrl || '/videos/hero.mp4'} type="video/mp4" />
            </video>
          )}

          {/* Subtle Burgundy Vignette (light on center/right so 3D silk video remains vivid & fully visible) */}
          <div
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{
              background:
                'linear-gradient(90deg, rgba(36,17,21,0.55) 0%, rgba(36,17,21,0.18) 38%, rgba(36,17,21,0.0) 65%), linear-gradient(0deg, rgba(36,17,21,0.72) 0%, rgba(36,17,21,0.15) 32%, transparent 55%)',
            }}
          />
        </div>

        {/* Three.js Subtle Champagne Dust & Silk Thread Overlay */}
        <HeroSilkCanvas reducedMotion={reducedMotion} />

        {/* Editorial Hero Copy — Positioned cleanly in bottom-left on desktop, stacked below video on mobile */}
        <div className="relative z-10 w-full bg-gradient-to-t from-[#241115] via-[#241115]/95 to-[#241115]/80 md:bg-none px-6 py-8 sm:px-10 md:pb-16 md:pt-12 lg:px-12">
          <div className="mx-auto max-w-7xl flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div ref={contentRef} className="max-w-lg">
              <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E9DCC8]">
                <Sparkles size={13} />
                {siteSettings.heroEyebrow}
              </span>

              <h1 className="mt-3 font-['Playfair_Display'] text-[clamp(2.2rem,4.5vw,3.9rem)] font-medium leading-[1.02] tracking-[0.02em] text-[#F9F5EF]">
                {siteSettings.heroTitle}
                <span className="mt-1 block font-['Cormorant_Garamond'] italic font-normal text-[clamp(1.6rem,3vw,2.5rem)] text-[#E9DCC8]">
                  {siteSettings.heroTagline}
                </span>
              </h1>

              <p className="mt-3 max-w-md text-xs sm:text-sm leading-relaxed text-[#F9F5EF]/90">
                {siteSettings.heroSubtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('collections')}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#E9DCC8] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4C282F] hover:bg-[#F9F5EF] transition shadow-lg"
                >
                  Explore Collection <ArrowUpRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('trending')}
                  className="inline-flex items-center gap-2.5 rounded-full border border-[#E9DCC8]/65 bg-[#4C282F]/55 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] backdrop-blur-sm hover:bg-[#E9DCC8]/20 transition"
                >
                  Shop Trending
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('trending')}
              className="hidden md:inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E9DCC8] hover:text-[#F9F5EF] transition pb-1"
            >
              Scroll to Discover <ArrowDown size={13} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
