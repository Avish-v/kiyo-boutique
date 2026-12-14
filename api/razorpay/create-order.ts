import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createRazorpayInstance, getRazorpayConfig } from '../_lib/razorpayClient';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin';
import { validateShippingAddress, verifyCartAgainstDatabase } from '../_lib/orderHelper';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  const razorpay = createRazorpayInstance();
  const razorpayCfg = getRazorpayConfig();

  if (!supabase || !razorpay || !razorpayCfg) {
    return res.status(503).json({
      error:
        'Online payment gateway is not configured on the server yet. Please configure SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_ID, and RAZORPAY_KEY_SECRET.',
    });
  }

  const { items, shippingAddress } = req.body || {};

  const addrError = validateShippingAddress(shippingAddress);
  if (addrError) {
    return res.status(400).json({ error: addrError });
  }

  const verification = await verifyCartAgainstDatabase(supabase, items);
  if (!verification.ok) {
    return res.status(verification.status).json({ error: verification.error });
  }

  try {
    const amountPaise = Math.round(verification.totalInr * 100);
    const receipt = `kiyo_${Date.now()}`;

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        customerName: shippingAddress.fullName,
        customerEmail: shippingAddress.email,
        customerMobile: shippingAddress.mobile,
      },
    });

    return res.status(200).json({
      razorpayOrderId: razorpayOrder.id,
      amountPaise,
      currency: 'INR',
      keyId: razorpayCfg.keyId,
      subtotalInr: verification.subtotalInr,
      shippingFeeInr: verification.shippingFeeInr,
      totalInr: verification.totalInr,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create Razorpay order.';
    return res.status(500).json({ error: message });
  }
}
