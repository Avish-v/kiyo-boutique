import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  createRazorpayInstance,
  getRazorpayConfig,
  verifyRazorpaySignature,
} from '../_lib/razorpayClient';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin';
import {
  generateOrderNumber,
  validateShippingAddress,
  verifyCartAgainstDatabase,
} from '../_lib/orderHelper';
import { sendOrderConfirmationNotifications } from '../_lib/notifications';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  const razorpay = createRazorpayInstance();
  const razorpayCfg = getRazorpayConfig();

  if (!supabase || !razorpay || !razorpayCfg) {
    return res.status(503).json({
      error: 'Server payment verification is not configured.',
    });
  }

  const {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    items,
    shippingAddress,
    userId,
  } = req.body || {};

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return res.status(400).json({ error: 'Missing Razorpay verification parameters.' });
  }

  const addrError = validateShippingAddress(shippingAddress);
  if (addrError) {
    return res.status(400).json({ error: addrError });
  }

  // 1. Verify HMAC-SHA256 signature using secret key
  const signatureValid = verifyRazorpaySignature(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    razorpayCfg.keySecret
  );

  if (!signatureValid) {
    return res.status(400).json({ error: 'Invalid payment signature. Verification failed.' });
  }

  // 2. Verify authoritative cart totals & stock
  const verification = await verifyCartAgainstDatabase(supabase, items);
  if (!verification.ok) {
    return res.status(verification.status).json({ error: verification.error });
  }

  try {
    // 3. Fetch payment directly from Razorpay to verify status & amount
    const payment = await razorpay.payments.fetch(razorpayPaymentId);
    const expectedPaise = Math.round(verification.totalInr * 100);

    if (
      payment.order_id !== razorpayOrderId ||
      Number(payment.amount) !== expectedPaise ||
      (payment.status !== 'captured' && payment.status !== 'authorized')
    ) {
      return res.status(400).json({
        error: 'Payment status or amount mismatch detected during server verification.',
      });
    }

    // 4. Atomically decrement stock for each item
    for (const item of verification.verifiedItems) {
      const { data: decremented, error: stockErr } = await supabase.rpc(
        'decrement_product_stock',
        { p_product_code: item.productCode, p_qty: item.quantity }
      );
      if (stockErr || !decremented) {
        return res.status(409).json({
          error: `Stock became unavailable for ${item.productName} during confirmation.`,
        });
      }
    }

    // 5. Persist order, order_items, and payments
    const orderNumber = generateOrderNumber();
    const nowIso = new Date().toISOString();

    const { data: createdOrder, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: userId || null,
        customer_name: shippingAddress.fullName,
        customer_mobile: shippingAddress.mobile,
        customer_email: shippingAddress.email,
        shipping_address: shippingAddress,
        subtotal_inr: verification.subtotalInr,
        shipping_fee_inr: verification.shippingFeeInr,
        total_inr: verification.totalInr,
        payment_method: 'razorpay',
        payment_status: 'paid',
        order_status: 'processing',
        status_history: [
          { status: 'pending', timestamp: nowIso, note: 'Order initiated' },
          {
            status: 'processing',
            timestamp: nowIso,
            note: `Razorpay payment verified (${razorpayPaymentId})`,
          },
        ],
      })
      .select()
      .single();

    if (orderErr || !createdOrder) {
      return res.status(500).json({ error: orderErr?.message || 'Could not save order.' });
    }

    await supabase.from('order_items').insert(
      verification.verifiedItems.map((i) => ({
        order_id: createdOrder.id,
        product_id: i.productId,
        product_code: i.productCode,
        product_name: i.productName,
        product_image: i.productImage,
        fabric: i.fabric,
        selected_size: i.selectedSize,
        selected_color: i.selectedColor,
        quantity: i.quantity,
        unit_price_inr: i.unitPriceInr,
        line_total_inr: i.lineTotalInr,
      }))
    );

    await supabase.from('payments').insert({
      order_id: createdOrder.id,
      provider: 'razorpay',
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      amount_inr: verification.totalInr,
      currency: 'INR',
      status: payment.status,
      raw_payload: payment as unknown as Record<string, unknown>,
    });

    await sendOrderConfirmationNotifications({
      orderNumber,
      customerName: shippingAddress.fullName,
      customerEmail: shippingAddress.email,
      customerMobile: shippingAddress.mobile,
      totalInr: verification.totalInr,
      paymentMethod: 'razorpay',
      items: verification.verifiedItems,
    });

    return res.status(200).json({
      verified: true,
      order: {
        id: createdOrder.id,
        orderNumber,
        totalInr: verification.totalInr,
        subtotalInr: verification.subtotalInr,
        shippingFeeInr: verification.shippingFeeInr,
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        orderStatus: 'processing',
        items: verification.verifiedItems,
        shippingAddress,
        razorpayOrderId,
        razorpayPaymentId,
        createdAt: createdOrder.created_at,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment verification failed.';
    return res.status(500).json({ error: message });
  }
}
