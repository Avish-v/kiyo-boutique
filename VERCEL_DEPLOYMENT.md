# Vercel Deployment Guide — KIYO BOUTIQUE

## 1. Connect GitHub Repository
1. Push this codebase to GitHub (`https://github.com/Avish-v/kiyo-boutique`).
2. In [Vercel](https://vercel.com), import `Avish-v/kiyo-boutique`.
3. Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Serverless Functions: Automatically detected in `/api/*` (`vercel.json` handles SPA + API routing).

## 2. Configure Environment Variables in Vercel
In **Project Settings → Environment Variables**, add:

| Variable | Scope | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Public / Client | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Public / Client | Supabase Public Anon Key |
| `VITE_RAZORPAY_KEY_ID` | Public / Client | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `VITE_BOUTIQUE_WHATSAPP` | Public / Client | Boutique WhatsApp digits (e.g. `919876543210`) |
| `VITE_BOUTIQUE_EMAIL` | Public / Client | Boutique contact email |
| `VITE_SITE_URL` | Public / Client | `https://kiyo-boutique.vercel.app` |
| `SUPABASE_URL` | Server-only | Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase Service Role Secret |
| `RAZORPAY_KEY_ID` | Server-only | Razorpay Key ID |
| `RAZORPAY_KEY_SECRET` | Server-only | Razorpay Secret Key |
| `RESEND_API_KEY` | Server-only (Optional) | Resend API key for HTML order emails |
| `ORDER_WEBHOOK_URL` | Server-only (Optional) | Webhook for WhatsApp Business alerts |

## 3. Deploy
Trigger a deployment from Vercel Dashboard or run:
```bash
npx vercel --prod
```
Verify `/api/health` returns `200 OK` and confirm `supabaseConfigured` and `razorpayConfigured` are `true`.
