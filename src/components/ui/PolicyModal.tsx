import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export type PolicyKey = 'shipping' | 'returns' | 'privacy' | 'terms' | null;

const POLICY_CONTENT: Record<
  Exclude<PolicyKey, null>,
  { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }
> = {
  shipping: {
    title: 'Shipping & Dispatch Policy',
    subtitle: 'Insured Pan-India & Atelier Delivery',
    sections: [
      {
        heading: 'Processing & Quality Check',
        body: 'Every KIYO BOUTIQUE garment undergoes steam-finishing, zari inspection, and protective muslin wrapping before dispatch. Ready-to-ship styles dispatch within 24–48 business hours.',
      },
      {
        heading: 'Pan-India Shipping Rates',
        body: 'Enjoy complimentary insured shipping across India on orders of ₹2,999 and above. Orders below ₹2,999 carry a flat ₹149 insured courier fee.',
      },
      {
        heading: 'Delivery Timelines',
        body: 'Metro cities typically receive parcels within 3–5 business days; non-metro pin codes within 5–8 business days. Tracking links are shared via email and WhatsApp once dispatched.',
      },
    ],
  },
  returns: {
    title: 'Returns & Exchange Policy',
    subtitle: '7-Day Atelier Care Guarantee',
    sections: [
      {
        heading: 'Size & Style Exchanges',
        body: 'Unworn, unwashed garments with original KIYO tags and packaging intact are eligible for size exchange or boutique credit within 7 days of delivery.',
      },
      {
        heading: 'Craft & Customised Pieces',
        body: 'Hand-painted organzas, custom-fitted blouses, and made-to-measure bridal lehengas are eligible for alteration support or replacement in the rare event of transit damage.',
      },
      {
        heading: 'Initiating a Request',
        body: 'Reach out to our styling concierge via email or WhatsApp with your KIYO Order ID and unboxing note within 48 hours for damaged or incorrect deliveries.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Respecting Your Personal Details',
    sections: [
      {
        heading: 'Data Collection & Usage',
        body: 'We collect only the contact, shipping, and account details required to fulfill your orders, save your wishlist, and provide order tracking.',
      },
      {
        heading: 'Payment Security',
        body: 'Online payments are processed directly via Razorpay’s PCI-DSS compliant checkout. KIYO BOUTIQUE never stores card numbers, CVVs, or UPI PINs on our servers.',
      },
      {
        heading: 'Database Protection',
        body: 'Customer profiles, saved addresses, and order records are safeguarded by PostgreSQL Row Level Security so only you and authorized boutique administrators can view your order records.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'KIYO BOUTIQUE Storefront Guidelines',
    sections: [
      {
        heading: 'Handloom & Artisanal Craft',
        body: 'Subtle variations in handloom weaves, natural dyes, and hand embroidery are hallmarks of authentic Indian craftsmanship rather than defects.',
      },
      {
        heading: 'Pricing & Currency',
        body: 'All prices are listed in Indian Rupees (INR ₹) inclusive of applicable boutique handling. Final shipping fees are displayed transparently before checkout confirmation.',
      },
      {
        heading: 'Order Confirmation',
        body: 'Online orders are confirmed only after server-side Razorpay signature verification. Cash on Delivery orders remain subject to phone/PIN serviceability confirmation.',
      },
    ],
  },
};

export const PolicyModal: React.FC<{ policy: PolicyKey; onClose: () => void }> = ({
  policy,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (policy && !dialog.open) {
      dialog.showModal();
    } else if (!policy && dialog.open) {
      dialog.close();
    }
  }, [policy]);

  const content = policy ? POLICY_CONTENT[policy] : null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onClose}
      aria-labelledby="policy-modal-title"
      className="m-auto w-[min(92vw,620px)] max-h-[85vh] rounded-2xl border border-[#E9DCC8] bg-[#F9F5EF] p-0 text-[#2C1E21] shadow-2xl overflow-y-auto"
    >
      {content && (
        <div className="p-6 sm:p-9">
          <div className="flex items-start justify-between gap-4 border-b border-[#E9DCC8] pb-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#713B43]">
                {content.subtitle}
              </p>
              <h1
                id="policy-modal-title"
                className="font-['Playfair_Display'] text-2xl sm:text-3xl font-medium text-[#2C1E21] mt-1.5"
              >
                {content.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Close policy dialog"
              className="rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]/60 transition"
            >
              <X size={20} />
            </button>
          </div>
          <div className="mt-6 space-y-5">
            {content.sections.map((s) => (
              <div key={s.heading}>
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#713B43]">
                  {s.heading}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57474A]">{s.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 pt-5 border-t border-[#E9DCC8] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#713B43] px-6 py-2.5 text-xs font-medium tracking-[0.16em] uppercase text-[#F9F5EF] hover:bg-[#4C282F] transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
};
