import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MessageCircle, PackageCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatINR } from '../lib/format';
import type { OrderRecord } from '../types';

export const OrderSuccessPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { demoOrders, siteSettings } = useStore();

  const stateOrder = (location.state as { order?: OrderRecord } | null)?.order;
  const order =
    stateOrder || demoOrders.find((o) => o.orderNumber === orderNumber);

  const waMessage = order
    ? `Hello KIYO BOUTIQUE, I have placed order ${order.orderNumber} for ${formatINR(order.totalInr)} (${order.paymentMethod.toUpperCase()}). Looking forward to updates!`
    : `Hello KIYO BOUTIQUE, following up on order ${orderNumber}.`;

  return (
    <div className="bg-[#F9F5EF] py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-7 sm:p-10 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#713B43]/10 text-[#713B43]">
            <CheckCircle2 size={34} />
          </div>
          <span className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#713B43]">
            {order?.isDemoOrder ? 'Demo Preview Order Recorded' : 'Order Confirmed'}
          </span>
          <h1 className="mt-2 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
            Thank You For Wearing Your Story
          </h1>
          <p className="mt-2 text-sm text-[#766366]">
            Order Reference: <strong className="text-[#713B43]">{orderNumber}</strong>
          </p>
        </div>

        {order && (
          <div className="mt-8 space-y-6 border-t border-[#E9DCC8] pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F9F5EF] rounded-2xl p-4 border border-[#E9DCC8]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#766366]">Delivering To</p>
                <p className="mt-1 font-semibold text-[#2C1E21]">{order.customerName}</p>
                <p className="text-[#57474A] mt-0.5">
                  {order.shippingAddress.houseAddress}, {order.shippingAddress.street},{' '}
                  {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
                  {order.shippingAddress.pinCode}
                </p>
                <p className="text-[#57474A] mt-0.5">Mobile: {order.customerMobile}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#766366]">Payment & Status</p>
                <p className="mt-1 font-semibold text-[#713B43] uppercase">
                  {order.paymentMethod === 'razorpay' ? 'Razorpay Online' : 'Cash on Delivery'} ·{' '}
                  {order.paymentStatus}
                </p>
                <p className="text-[#57474A] mt-0.5 capitalize">
                  Order Status: <strong>{order.orderStatus}</strong>
                </p>
                {order.razorpayPaymentId && (
                  <p className="text-[#766366] mt-0.5">Payment ID: {order.razorpayPaymentId}</p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productCode}-${idx}`}
                  className="flex items-center justify-between gap-3 border-b border-[#E9DCC8]/70 pb-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    {item.productImage && (
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="h-14 w-12 rounded-lg object-cover bg-[#E9DCC8]"
                      />
                    )}
                    <div>
                      <p className="font-medium text-[#2C1E21]">{item.productName}</p>
                      <p className="text-[#766366]">
                        {item.selectedSize} · {item.selectedColor} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <strong className="text-[#4C282F]">{formatINR(item.lineTotalInr)}</strong>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-base font-semibold text-[#713B43] pt-2">
              <span>Total Amount</span>
              <span>{formatINR(order.totalInr)}</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href={buildWhatsAppUrl(siteSettings.whatsappNumber, waMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#713B43] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition"
          >
            <MessageCircle size={15} /> WhatsApp Confirmation
          </a>
          <Link
            to="/account?tab=orders"
            className="inline-flex items-center gap-2 rounded-full bg-[#E9DCC8] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#4C282F] hover:bg-[#DFCCB0] transition"
          >
            <PackageCheck size={15} /> Track Orders
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition"
          >
            Continue Shopping <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
};
