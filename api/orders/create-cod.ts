import type { VercelRequest, VercelResponse } from '@vercel/node';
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
  if (!supabase) {
    return res.status(503).json({
      error:
        'Database backend is not configured on the server yet. Configure SUPABASE_SERVICE_ROLE_KEY in environment variables.',
    });
  }

  const { items, shippingAddress, userId } = req.body || {};

  const addrError = validateShippingAddress(shippingAddress);
  if (addrError) {
    return res.status(400).json({ error: addrError });
  }

  const verification = await verifyCartAgainstDatabase(supabase, items);
  if (!verification.ok) {
    return res.status(verification.status).json({ error: verification.error });
  }

  try {
    for (const item of verification.verifiedItems) {
      const { data: decremented, error: stockErr } = await supabase.rpc(
        'decrement_product_stock',
        { p_product_code: item.productCode, p_qty: item.quantity }
      );
      if (stockErr || !decremented) {
        return res.status(409).json({
          error: `Insufficient stock for ${item.productName}.`,
        });
      }
    }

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
        payment_method: 'cod',
        payment_status: 'pending',
        order_status: 'pending',
        status_history: [
          {
            status: 'pending',
            timestamp: nowIso,
            note: 'Cash on Delivery order confirmed',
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
      provider: 'cod',
      amount_inr: verification.totalInr,
      currency: 'INR',
      status: 'pending',
      raw_payload: { method: 'cash_on_delivery' },
    });

    await sendOrderConfirmationNotifications({
      orderNumber,
      customerName: shippingAddress.fullName,
      customerEmail: shippingAddress.email,
      customerMobile: shippingAddress.mobile,
      totalInr: verification.totalInr,
      paymentMethod: 'cod',
      items: verification.verifiedItems,
    });

    return res.status(200).json({
      order: {
        id: createdOrder.id,
        orderNumber,
        totalInr: verification.totalInr,
        subtotalInr: verification.subtotalInr,
        shippingFeeInr: verification.shippingFeeInr,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        orderStatus: 'pending',
        items: verification.verifiedItems,
        shippingAddress,
        createdAt: createdOrder.created_at,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to place COD order.';
    return res.status(500).json({ error: message });
  }
}
