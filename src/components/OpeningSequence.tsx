import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { OpeningSilkCanvas } from './three/OpeningSilkCanvas';

interface OpeningSequenceProps {
  onEnter: () => void;
}

export const OpeningSequence: React.FC<OpeningSequenceProps> = ({ onEnter }) => {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#713B43] text-[#F9F5EF]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 42%, #8A4F58 0%, #713B43 46%, #4C282F 100%)',
      }}
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        y: -28,
        transition: { duration: 0.75, ease: [0.76, 0, 0.24, 1] },
      }}
    >
      {/* 3D Silk Fabric & Floating Champagne Particles */}
      <OpeningSilkCanvas reducedMotion={reducedMotion} />

      {/* Subtle architectural orbital rings */}
      <div
        className="pointer-events-none absolute h-[min(78vw,620px)] w-[min(78vw,620px)] rounded-full border border-[#E9DCC8]/20 animate-[spin_34s_linear_infinite]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute h-[min(94vw,800px)] w-[min(94vw,800px)] rounded-full border border-dashed border-[#E9DCC8]/15 animate-[spin_46s_linear_infinite_reverse]"
        aria-hidden="true"
      />

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={onEnter}
        className="absolute right-6 top-6 z-20 rounded-full border border-[#E9DCC8]/35 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E9DCC8] hover:bg-[#E9DCC8]/10 transition"
      >
        Skip Intro
      </button>

      {/* Center Logo + Tagline + CTA */}
      <motion.div
        className="relative z-10 px-6 text-center max-w-2xl"
        initial={reducedMotion ? false : { opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.span
          className="block text-[10px] font-semibold uppercase tracking-[0.32em] text-[#E9DCC8]"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.7 }}
        >
          Luxury Indian Couture Atelier
        </motion.span>

        <motion.h1
          className="mt-5 font-['Playfair_Display'] text-[clamp(3.2rem,11vw,7.4rem)] font-semibold leading-[0.92] tracking-[0.06em] text-[#F9F5EF]"
          initial={reducedMotion ? false : { opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          KIYO<span className="text-[#E9DCC8]">.</span>
          <span className="mt-2 block text-[clamp(1rem,2.4vw,1.6rem)] font-medium tracking-[0.4em] text-[#E9DCC8]">
            BOUTIQUE
          </span>
        </motion.h1>

        <motion.p
          className="mt-5 font-['Cormorant_Garamond'] italic text-xl sm:text-2xl tracking-[0.06em] text-[#F9F5EF]/90"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.7 }}
        >
          Wear Your Story.
        </motion.p>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, duration: 0.7 }}
          className="mt-9"
        >
          <motion.button
            type="button"
            onClick={onEnter}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-4 rounded-full border border-[#E9DCC8] bg-[#E9DCC8]/10 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F9F5EF] backdrop-blur-sm hover:bg-[#E9DCC8] hover:text-[#4C282F] transition-colors"
          >
            Enter Collection <ArrowUpRight size={16} />
          </motion.button>
        </motion.div>
      </motion.div>

      <span className="absolute bottom-6 z-10 text-[9px] uppercase tracking-[0.28em] text-[#E9DCC8]/80">
        Silk · Craftsmanship · Heritage
      </span>
    </motion.div>
  );
};
