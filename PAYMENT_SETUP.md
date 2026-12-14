# Payment Integration Guide — KIYO BOUTIQUE (Razorpay + COD)

## Security Architecture
- **Frontend never verifies payments or holds `RAZORPAY_KEY_SECRET`.**
- Order totals are always recalculated on the server (`api/_lib/orderHelper.ts`) from PostgreSQL `products.price_inr` and `site_settings` shipping rules.
- Online Razorpay payments follow a strict 3-step server-verified flow:
  1. `POST /api/razorpay/create-order` validates address + stock and creates a Razorpay Order (`amount` in paise).
  2. Customer completes UPI / Card / Netbanking / Wallet payment in Razorpay Checkout modal.
  3. `POST /api/razorpay/verify-payment` verifies the HMAC-SHA256 `razorpay_signature`, fetches the payment directly from Razorpay's API to verify `status` (`captured` or `authorized`) and `amount`, decrements PostgreSQL stock atomically via `decrement_product_stock()`, saves `orders`, `order_items`, and `payments`, and triggers confirmation notifications.

## Test Mode Setup
1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com/) and switch to **Test Mode**.
2. Go to **Account & Settings → API Keys → Generate Test Key**.
3. Add to `.env.local` and Vercel Environment Variables:
   - `VITE_RAZORPAY_KEY_ID=rzp_test_...`
   - `RAZORPAY_KEY_ID=rzp_test_...`
   - `RAZORPAY_KEY_SECRET=...` (server-only!)
4. Enable UPI, Cards, Netbanking, and Wallets in Razorpay Payment Methods settings.

## Automated Order Confirmation (Email / WhatsApp)
- **Email:** Add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in server environment variables (`api/_lib/notifications.ts`).
- **WhatsApp / Webhook:** Set `ORDER_WEBHOOK_URL` to forward confirmed order JSON payloads to your WhatsApp Business Cloud API / Zapier / n8n endpoint.
- Customers can also tap **WhatsApp Confirmation** directly on the `/order-success/:orderNumber` page.
