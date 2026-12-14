import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { formatINR } from '../lib/format';
import type { Product } from '../types';

interface TrendingOrbit3DProps {
  products: Product[];
}

export const TrendingOrbit3D: React.FC<TrendingOrbit3DProps> = ({ products }) => {
  const navigate = useNavigate();
  const featured = useMemo(() => {
    const trending = products.filter((p) => p.isActive && p.isTrending);
    return (trending.length >= 8 ? trending : products.filter((p) => p.isActive)).slice(0, 10);
  }, [products]);

  const [angleDeg, setAngleDeg] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  const dragStartRef = useRef<{ x: number; startAngle: number; moved: boolean } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; startAngle: number; isHorizontal: boolean | null } | null>(
    null
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Gentle auto-rotation respecting prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches || isPaused || isDragging || featured.length === 0) return;

    const timer = window.setInterval(() => {
      setAngleDeg((prev) => prev + 0.25);
    }, 32);

    return () => window.clearInterval(timer);
  }, [featured.length, isPaused, isDragging]);

  const stepDeg = 360 / Math.max(featured.length, 1);

  // Find which card is closest to front (0 deg in cosine)
  const activeIndex = useMemo(() => {
    if (featured.length === 0) return 0;
    let bestIdx = 0;
    let bestZ = -Infinity;
    featured.forEach((_, idx) => {
      const rad = ((idx * stepDeg + angleDeg) * Math.PI) / 180;
      const z = Math.cos(rad);
      if (z > bestZ) {
        bestZ = z;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [angleDeg, featured, stepDeg]);

  const activeProduct = featured[activeIndex];

  const radiusX = viewportWidth < 640 ? 132 : viewportWidth < 1024 ? 235 : 320;
  const radiusZ = viewportWidth < 640 ? 95 : viewportWidth < 1024 ? 150 : 190;

  const rotateBy = (delta: number) => setAngleDeg((prev) => prev + delta);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return; // Touch handled cleanly with pan-y isolation
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, startAngle: angleDeg, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 5) dragStartRef.current.moved = true;
    setAngleDeg(dragStartRef.current.startAngle + dx * 0.32);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setTimeout(() => {
      dragStartRef.current = null;
    }, 40);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    setIsPaused(true);
    touchStartRef.current = {
      x: t.clientX,
      y: t.clientY,
      startAngle: angleDeg,
      isHorizontal: null,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;

    if (touchStartRef.current.isHorizontal === null) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        touchStartRef.current.isHorizontal = Math.abs(dx) > Math.abs(dy);
      }
    }

    if (touchStartRef.current.isHorizontal) {
      setAngleDeg(touchStartRef.current.startAngle + dx * 0.45);
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
    setIsPaused(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    // Only capture intentional horizontal trackpad swipes or shift+wheel so normal page scroll is NEVER hijacked
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      rotateBy(-delta * 0.25);
    }
  };

  return (
    <section
      id="trending"
      className="relative overflow-hidden bg-[#F9F5EF] py-20 sm:py-28 px-4 sm:px-6"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
            <Sparkles size={13} /> 3D Circular Couture Edit
          </span>
          <h2 className="mt-3 font-['Playfair_Display'] text-3xl sm:text-5xl font-medium tracking-tight text-[#2C1E21]">
            TRENDING <i className="font-normal text-[#713B43]">NOW</i>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#766366]">
            Discover the styles everyone loves.
          </p>
        </div>

        {/* 3D Orbit Stage */}
        <div
          className="relative mx-auto mt-10 h-[370px] sm:h-[460px] max-w-5xl select-none cursor-grab active:cursor-grabbing"
          style={{ perspective: '1200px', touchAction: 'pan-y' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            setIsPaused(false);
            handlePointerUp();
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
        >
          {/* Decorative Burgundy & Champagne Orbital Ellipses */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#713B43]/20"
            style={{
              width: radiusX * 2.1,
              height: radiusZ * 1.15,
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#B69A70]/35"
            style={{
              width: radiusX * 2.32,
              height: radiusZ * 1.32,
            }}
            aria-hidden="true"
          />

          {/* Central Brand Emblem */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full bg-[#713B43] text-[#E9DCC8] shadow-xl border border-[#E9DCC8]/40 z-[5]">
            <span className="font-['Playfair_Display'] text-xl sm:text-2xl font-semibold tracking-[0.14em]">
              KIYO
            </span>
            <span className="text-[7px] uppercase tracking-[0.26em] text-[#E9DCC8]/85 mt-0.5">
              3D ORBIT
            </span>
          </div>

          {/* 3D Orbiting Product Cards */}
          {featured.map((product, idx) => {
            const rad = ((idx * stepDeg + angleDeg) * Math.PI) / 180;
            const x = Math.sin(rad) * radiusX;
            const z = Math.cos(rad) * radiusZ;
            const depthNorm = (Math.cos(rad) + 1) / 2; // 0 (back) -> 1 (front)
            const scale = 0.56 + depthNorm * 0.54;
            const y = -Math.cos(rad) * 18 + (1 - depthNorm) * 12;
            const opacity = 0.42 + depthNorm * 0.58;
            const zIndex = Math.round(depthNorm * 40);
            const isFront = idx === activeIndex;

            return (
              <motion.button
                key={product.id}
                type="button"
                animate={{
                  x,
                  y,
                  scale,
                  opacity,
                }}
                transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.8 }}
                style={{
                  zIndex,
                  left: '50%',
                  top: '50%',
                  marginLeft: viewportWidth < 640 ? '-58px' : '-84px',
                  marginTop: viewportWidth < 640 ? '-88px' : '-122px',
                }}
                onClick={() => {
                  if (dragStartRef.current?.moved) return;
                  if (isFront) {
                    navigate(`/product/${product.id}`);
                  } else {
                    setAngleDeg(-(idx * stepDeg));
                  }
                }}
                className={`group absolute w-[116px] sm:w-[168px] overflow-hidden rounded-2xl bg-[#FCF9F4] text-left transition-shadow ${
                  isFront
                    ? 'ring-2 ring-[#713B43] shadow-[0_24px_50px_rgba(76,40,47,0.28)]'
                    : 'border border-[#E9DCC8] shadow-md'
                }`}
                aria-label={`${product.name} — ${formatINR(product.price)}`}
              >
                <div className="relative h-[146px] sm:h-[205px] w-full overflow-hidden bg-[#E9DCC8]">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {isFront && (
                    <span className="absolute top-2 left-2 rounded-full bg-[#713B43] px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.15em] text-[#F9F5EF]">
                      Selected
                    </span>
                  )}
                </div>
                <div className="p-2.5 sm:p-3 bg-[#FCF9F4]">
                  <p className="truncate text-[10px] sm:text-xs font-['Playfair_Display'] font-medium text-[#2C1E21]">
                    {product.name}
                  </p>
                  <p className="mt-0.5 text-[10px] sm:text-xs font-semibold text-[#713B43]">
                    {formatINR(product.price)}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Highlighted Active Product Bar + Controls */}
        <div className="mt-6 flex flex-col items-center gap-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => rotateBy(stepDeg)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D9C8B0] bg-[#FCF9F4] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition"
              aria-label="Previous trending style"
            >
              <ArrowLeft size={16} />
            </button>
            <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#766366]">
              Drag · Swipe · Click to Inspect
            </span>
            <button
              type="button"
              onClick={() => rotateBy(-stepDeg)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D9C8B0] bg-[#FCF9F4] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition"
              aria-label="Next trending style"
            >
              <ArrowRight size={16} />
            </button>
          </div>

          {activeProduct && (
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] px-6 py-4 shadow-sm max-w-2xl w-full justify-between">
              <div className="text-center sm:text-left">
                <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#713B43]">
                  {activeProduct.category} · {activeProduct.fabric}
                </span>
                <h3 className="font-['Playfair_Display'] text-lg sm:text-xl font-medium text-[#2C1E21] mt-0.5">
                  {activeProduct.name}
                </h3>
                <p className="text-sm font-semibold text-[#713B43] mt-0.5">
                  {formatINR(activeProduct.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/product/${activeProduct.id}`)}
                className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition shrink-0"
              >
                View Dress <ArrowUpRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
