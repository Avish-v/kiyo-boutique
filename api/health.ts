import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getRazorpayConfig } from './_lib/razorpayClient';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const supabaseConfigured = Boolean(getSupabaseAdmin());
  const razorpayConfigured = Boolean(getRazorpayConfig());

  res.status(200).json({
    ok: true,
    service: 'kiyo-boutique-api',
    supabaseConfigured,
    razorpayConfigured,
    mode: supabaseConfigured && razorpayConfigured ? 'production' : 'partial-or-demo',
  });
}
