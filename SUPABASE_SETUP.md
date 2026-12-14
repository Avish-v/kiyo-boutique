# Supabase Setup Guide — KIYO BOUTIQUE

## 1. Create Supabase Project
1. Sign in to [Supabase](https://supabase.com) and create a new project in your preferred region (e.g., `ap-south-1` Mumbai for lowest Indian latency).
2. From **Project Settings → API**, copy:
   - `Project URL` → `VITE_SUPABASE_URL` & `SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**server-only, never expose in `VITE_*`**)

## 2. Run Database Schema & RLS Policies
1. Open **SQL Editor** in your Supabase Dashboard.
2. Paste and execute the full contents of `supabase/migrations/001_initial_schema.sql`.
   This creates:
   - Tables: `profiles`, `categories`, `products`, `product_images`, `inventory`, `addresses`, `wishlists`, `orders`, `order_items`, `payments`, `site_settings`, `newsletter_subscribers`
   - Security helpers: `public.is_admin()`, `public.handle_new_user()`, `public.prevent_role_escalation()`, `public.decrement_product_stock()`
   - Row Level Security (RLS) policies on every table
   - Storage buckets: `product-images` (5 MB limit, JPG/PNG/WebP) and `site-media` (50 MB limit)

## 3. Seed the 10 Categories & 50 Demo Products
1. Open a new SQL query in **SQL Editor**.
2. Paste and run `supabase/seed_50_products.sql`.
3. Verify in **Table Editor** that `categories` has 10 rows, `products` has 50 rows, and `inventory` has 50 rows.

## 4. Auth Redirect URLs
In **Authentication → URL Configuration**:
- Set **Site URL** to `https://kiyo-boutique.vercel.app` (or `http://localhost:5173` during local dev).
- Add Redirect URLs:
  - `http://localhost:5173/**`
  - `https://kiyo-boutique.vercel.app/**`
