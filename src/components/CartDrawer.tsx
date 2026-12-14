import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export const CartDrawer: React.FC = () => {
  const {
    items,
    subtotal,
    shippingFee,
    total,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateQuantity,
  } = useCart();
  const { siteSettings } = useStore();
  const navigate = useNavigate();

  const freeThreshold = siteSettings.freeShippingThresholdInr;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="absolute inset-0 bg-[#2C1E21]/55 backdrop-blur-sm"
            onClick={closeCart}
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            aria-label="Shopping Bag"
            className="relative z-10 flex h-full w-[min(94vw,440px)] flex-col bg-[#F9F5EF] shadow-2xl border-l border-[#E9DCC8]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E9DCC8] px-6 py-5 bg-[#FCF9F4]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag size={19} className="text-[#713B43]" />
                <h2 className="font-['Playfair_Display'] text-xl font-medium text-[#2C1E21]">
                  Your Boutique Bag
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/50 transition"
                aria-label="Close shopping bag"
              >
                <X size={20} />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {items.length > 0 && (
              <div className="bg-[#E9DCC8]/45 px-6 py-3 text-center text-[11px] text-[#4C282F]">
                {remainingForFree === 0 ? (
                  <span className="font-semibold">
                    Complimentary insured pan-India shipping unlocked.
                  </span>
                ) : (
                  <span>
                    Add <strong>{formatINR(remainingForFree)}</strong> more for complimentary
                    pan-India shipping.
                  </span>
                )}
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9DCC8]/60 text-[#713B43]">
                    <ShoppingBag size={26} />
                  </div>
                  <p className="mt-4 font-['Playfair_Display'] text-xl text-[#2C1E21]">
                    Your bag is empty
                  </p>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#766366]">
                    Explore our 50 curated pieces across silk sarees, anarkalis, lehengas, and designer blouses.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="mt-6 rounded-full bg-[#713B43] px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] transition"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-3.5"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-24 w-20 rounded-xl object-cover bg-[#E9DCC8] shrink-0"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-['Playfair_Display'] text-sm font-medium text-[#2C1E21]">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-[#766366] truncate">{item.fabric}</p>
                          <p className="mt-0.5 text-[10px] font-medium text-[#713B43]">
                            Size: {item.selectedSize} · {item.selectedColor}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="text-[#766366] hover:text-[#713B43] p-1"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#D9C8B0] bg-[#F9F5EF]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                            className="p-1.5 text-[#713B43] hover:bg-[#E9DCC8]/50 rounded-l-full"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-[#2C1E21]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            className="p-1.5 text-[#713B43] hover:bg-[#E9DCC8]/50 rounded-r-full disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <strong className="text-sm font-semibold text-[#4C282F]">
                          {formatINR(item.price * item.quantity)}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals */}
            {items.length > 0 && (
              <div className="border-t border-[#E9DCC8] bg-[#FCF9F4] px-6 py-5 space-y-3">
                <div className="flex justify-between text-xs text-[#766366]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#2C1E21]">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#766366]">
                  <span>Insured Shipping</span>
                  <span className="font-medium text-[#2C1E21]">
                    {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E9DCC8] pt-3 text-base font-semibold text-[#713B43]">
                  <span>Total</span>
                  <span>{formatINR(total)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#713B43] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] transition shadow-md"
                >
                  Proceed to Checkout <ArrowUpRight size={15} />
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
