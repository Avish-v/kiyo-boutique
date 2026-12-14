export interface ConfirmationPayload {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  totalInr: number;
  paymentMethod: 'razorpay' | 'cod';
  items: Array<{
    productName: string;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
    lineTotalInr: number;
  }>;
}

export async function sendOrderConfirmationNotifications(
  payload: ConfirmationPayload
): Promise<{ emailSent: boolean; webhookSent: boolean }> {
  let emailSent = false;
  let webhookSent = false;

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'KIYO BOUTIQUE <orders@kiyoboutique.in>';

  if (resendKey && payload.customerEmail) {
    try {
      const itemsHtml = payload.items
        .map(
          (i) =>
            `<li>${i.productName} (${i.selectedSize}, ${i.selectedColor}) × ${i.quantity} — ₹${i.lineTotalInr.toLocaleString('en-IN')}</li>`
        )
        .join('');

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [payload.customerEmail],
          subject: `KIYO BOUTIQUE — Order Confirmed (${payload.orderNumber})`,
          html: `
            <div style="font-family: Georgia, serif; background:#F9F5EF; color:#30282A; padding:32px;">
              <h1 style="color:#713B43; margin-bottom:4px;">KIYO BOUTIQUE</h1>
              <p style="font-size:12px; letter-spacing:2px; color:#713B43;">WEAR YOUR STORY.</p>
              <hr style="border:none; border-top:1px solid #E9DCC8; margin:20px 0;" />
              <p>Dear ${payload.customerName},</p>
              <p>Thank you for your order <strong>${payload.orderNumber}</strong>.</p>
              <ul>${itemsHtml}</ul>
              <p><strong>Total:</strong> ₹${payload.totalInr.toLocaleString('en-IN')} (${payload.paymentMethod === 'razorpay' ? 'Paid Online' : 'Cash on Delivery'})</p>
              <p style="color:#713B43;">With warmth,<br/>KIYO Atelier</p>
            </div>
          `,
        }),
      });
      emailSent = res.ok;
    } catch {
      emailSent = false;
    }
  }

  const webhookUrl = process.env.ORDER_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      webhookSent = res.ok;
    } catch {
      webhookSent = false;
    }
  }

  return { emailSent, webhookSent };
}
