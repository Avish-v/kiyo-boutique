# KIYO BOUTIQUE — Complete 3D Luxury Fashion E-Commerce Platform

**Tagline:** *Wear Your Story.*  
**Brand Palette:** Burgundy (`#713B43`), Champagne Beige (`#E9DCC8`), Warm Ivory (`#F9F5EF`)

A full-stack, production-oriented Indian luxury fashion boutique application built with **React, TypeScript, Vite, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, GSAP ScrollTrigger, Lenis, Supabase (PostgreSQL, Auth, Storage, RLS), and Razorpay (Server-verified UPI/Cards + Cash on Delivery)**.

---

## Key Features

- **Cinematic Opening Sequence:** Burgundy atelier entrance with 3D Three.js flowing silk & champagne particles, scale/fade typography, and Skip Intro support.
- **3D Animated Video Hero:** Preserves `public/videos/hero.mp4` with burgundy editorial overlay, GSAP scroll-parallax, CSS silk fallback, and Three.js floating silk ribbons.
- **3D Interactive Trending Orbit:** Circular 3D perspective carousel featuring trending dresses with slow auto-rotation, desktop mouse drag, mobile swipe (`touch-action: pan-y` so vertical page scrolling is never blocked), and click-to-inspect.
- **50-Product Curated Catalogue (10 Categories × 5 Styles):** Silk Sarees, Cotton Sarees, Designer Sarees, Kurtis, Anarkali Dresses, Lehengas, Party Wear Gowns, Salwar Suits, Co-ord Sets, and Designer Blouses—each with unique `KIYO-...` product code, fabric, INR (`₹`) price, sizes, colour swatches, stock quantity, and distinct local photography.
- **Full Search, Filtering & Sorting:** Search by dress name, fabric, category, or product ID; filter by category, size, fabric, colour, price range, new arrivals, and trending; sort by featured, newest, or price.
- **Product Details (`/product/:id`):** Multi-image swipeable & zoomable gallery, colour & size selection, stock availability protection, quantity selector, Add to Cart, Buy Now, Wishlist, and WhatsApp stylist enquiry.
- **Persistent Shopping Cart & Stock Guard:** Slide-over bag with add/remove/quantity controls, free-shipping progress bar, INR subtotal/shipping/total, and stock limit protection.
- **Checkout & Server-Verified Payments (`/checkout`):** Indian shipping form validation, saved addresses, Cash on Delivery (`/api/orders/create-cod`), and Razorpay Checkout (`/api/razorpay/create-order` + `/api/razorpay/verify-payment` with HMAC-SHA256 signature & Razorpay API verification).
- **Customer Account (`/account`):** Registration, Login, Forgot Password, Profile editing, Saved Addresses, Wishlist, and Order History with status tracking timeline.
- **Protected Admin Dashboard (`/admin`):** Role-gated (`profiles.role = 'admin'`), no public admin registration. Includes KPIs, full Product CRUD with multi-image Supabase Storage upload, Order management, Customer directory, Inventory control, and Website/Shipping settings.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase & Razorpay Test Mode credentials:
   ```bash
   cp .env.example .env.local
   ```
   > **Demo Preview Mode:** If `.env.local` is omitted, the storefront runs in clearly labelled Demo Preview Mode using the 50 illustrative demo catalogue records in `src/data/catalog.ts` and local browser storage. Live Razorpay payments and production database persistence require configuring Supabase & Razorpay keys.
3. **Start development server:**
   ```bash
   npm run dev
   ```
4. **Typecheck & production build:**
   ```bash
   npx tsc --noEmit
   npm run build
   ```

---

## Documentation Guides

- [Supabase Database & Storage Setup](./SUPABASE_SETUP.md)
- [Administrator Account Setup](./ADMIN_SETUP.md)
- [Razorpay & COD Payment Integration](./PAYMENT_SETUP.md)
- [Vercel Deployment Guide](./VERCEL_DEPLOYMENT.md)

---

## Demo Data Notice

Initial products, stock quantities, and editorial showcase testimonials are illustrative demo starter data. Replace demo inventory, prices, studio photographs, and contact details via the Admin Dashboard or database seed before accepting live customer orders.
