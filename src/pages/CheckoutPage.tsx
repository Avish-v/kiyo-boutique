import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { createLocalOrderNumber, formatINR } from '../lib/format';
import { INDIAN_STATES, validateShippingForm } from '../lib/validation';
import type { OrderRecord, PaymentMethod, ShippingAddress } from '../types';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC = () => {
  const { items, subtotal, shippingFee, total, clearCart } = useCart();
  const { user, savedAddresses } = useAuth();
  const { isDemoMode, saveDemoOrder, addToast } = useStore();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<ShippingAddress>({
    fullName: user?.fullName || '',
    mobile: user?.phone || '',
    email: user?.email || '',
    houseAddress: '',
    street: '',
    city: '',
    state: 'Karnataka',
    pinCode: '',
  });

  useEffect(() => {
    if (user && !form.email) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName,
        email: prev.email || user.email,
        mobile: prev.mobile || user.phone,
      }));
    }
  }, [form.email, user]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-['Playfair_Display'] text-3xl text-[#2C1E21]">
          Your Shopping Bag is Empty
        </h1>
        <p className="mt-3 text-sm text-[#766366]">
          Select your favourite sarees, anarkalis, or co-ord sets before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#713B43] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
        >
          <ArrowLeft size={15} /> Return to Collections
        </Link>
      </div>
    );
  }

  const applySavedAddress = (addr: ShippingAddress) => {
    setForm({
      fullName: addr.fullName,
      mobile: addr.mobile,
      email: addr.email,
      houseAddress: addr.houseAddress,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
    });
    setErrors({});
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const validationErrors = validateShippingForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      addToast({ type: 'error', title: 'Please check highlighted shipping fields.' });
      return;
    }
    setErrors({});

    // Ensure no item exceeds stock
    const overStock = items.find((i) => i.quantity > i.maxStock || i.maxStock <= 0);
    if (overStock) {
      setServerError(`${overStock.name} has insufficient stock (${overStock.maxStock} left).`);
      return;
    }

    setSubmitting(true);

    const payloadItems = items.map((i) => ({
      productCode: i.productCode,
      selectedSize: i.selectedSize,
      selectedColor: i.selectedColor,
      quantity: i.quantity,
    }));

    try {
      if (paymentMethod === 'cod') {
        // Try real server endpoint first
        try {
          const res = await fetch('/api/orders/create-cod', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: payloadItems,
              shippingAddress: form,
              userId: user?.id || null,
            }),
          });

          if (res.ok) {
            const data = await res.json();
            clearCart();
            navigate(`/order-success/${data.order.orderNumber}`, {
              state: { order: data.order },
            });
            return;
          }

          // If running locally in Demo Mode without backend secrets, provide clearly-labelled demo preview order
          if (res.status === 503 || res.status === 404) {
            if (isDemoMode) {
              const orderNumber = createLocalOrderNumber();
              const nowIso = new Date().toISOString();
              const demoOrder: OrderRecord = {
                id: `demo_${Date.now()}`,
                orderNumber,
                userId: user?.id || null,
                customerName: form.fullName,
                customerMobile: form.mobile,
                customerEmail: form.email,
                shippingAddress: form,
                items: items.map((i) => ({
                  productId: i.productId,
                  productCode: i.productCode,
                  productName: i.name,
                  productImage: i.image,
                  fabric: i.fabric,
                  selectedSize: i.selectedSize,
                  selectedColor: i.selectedColor,
                  quantity: i.quantity,
                  unitPriceInr: i.price,
                  lineTotalInr: i.price * i.quantity,
                })),
                subtotalInr: subtotal,
                shippingFeeInr: shippingFee,
                totalInr: total,
                paymentMethod: 'cod',
                paymentStatus: 'pending',
                orderStatus: 'pending',
                statusHistory: [
                  {
                    status: 'pending',
                    timestamp: nowIso,
                    note: 'Demo Preview COD order created locally (connect Supabase for production DB).',
                  },
                ],
                isDemoOrder: true,
                createdAt: nowIso,
              };
              saveDemoOrder(demoOrder);
              clearCart();
              navigate(`/order-success/${orderNumber}`, { state: { order: demoOrder } });
              return;
            }
          }

          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || 'Could not place COD order.');
        } catch (err) {
          throw err;
        }
      }

      // RAZORPAY ONLINE PAYMENT FLOW (Never simulated!)
      const orderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: payloadItems,
          shippingAddress: form,
        }),
      });

      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        throw new Error(
          orderData.error ||
            'Online Razorpay checkout requires server-side payment gateway configuration. Please see PAYMENT_SETUP.md.'
        );
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout script. Please check your network.');
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: 'KIYO BOUTIQUE',
        description: 'Wear Your Story — Boutique Couture Order',
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: form.fullName,
          email: form.email,
          contact: form.mobile,
        },
        theme: {
          color: '#713B43',
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                items: payloadItems,
                shippingAddress: form,
                userId: user?.id || null,
              }),
            });

            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.error || 'Server payment verification failed.');
            }

            clearCart();
            navigate(`/order-success/${verifyData.order.orderNumber}`, {
              state: { order: verifyData.order },
            });
          } catch (verifyErr) {
            const msg =
              verifyErr instanceof Error ? verifyErr.message : 'Payment verification error.';
            setServerError(msg);
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            addToast({
              type: 'info',
              title: 'Payment Cancelled',
              description: 'No amount was charged.',
            });
          },
        },
      });

      rzp.on('payment.failed', (resp: any) => {
        setServerError(resp?.error?.description || 'Payment failed. Please try another method.');
        setSubmitting(false);
      });

      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout error occurred.';
      setServerError(msg);
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F9F5EF] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#713B43] hover:underline mb-6"
        >
          <ArrowLeft size={14} /> Continue Shopping
        </Link>

        <div className="mb-8">
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#713B43]">
            Encrypted Checkout
          </span>
          <h1 className="mt-1 font-['Playfair_Display'] text-3xl sm:text-4xl font-medium text-[#2C1E21]">
            Complete Your Order
          </h1>
        </div>

        {isDemoMode && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#D9C8B0] bg-[#E9DCC8]/55 p-4 text-xs text-[#4C282F]">
            <AlertTriangle size={18} className="shrink-0 text-[#713B43] mt-0.5" />
            <div>
              <strong>Demo Preview Mode Active:</strong> Live Supabase & Razorpay keys are not yet configured in environment variables. Online Razorpay payments require server keys (never simulated), while Cash on Delivery can be previewed as a local demo order. See{' '}
              <code>PAYMENT_SETUP.md</code> to enable live Test/Production payments.
            </div>
          </div>
        )}

        {serverError && (
          <div className="mb-6 rounded-2xl border border-[#713B43] bg-[#713B43]/10 p-4 text-xs sm:text-sm text-[#4C282F]">
            <strong>Unable to Complete Payment:</strong> {serverError}
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#713B43] mb-3">
                  Saved Addresses
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id || addr.houseAddress}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="rounded-2xl border border-[#D9C8B0] bg-[#F9F5EF] p-3 text-left text-xs hover:border-[#713B43] transition"
                    >
                      <strong className="text-[#713B43]">{addr.label || 'Saved'}</strong>
                      <p className="font-medium text-[#2C1E21] mt-0.5">{addr.fullName}</p>
                      <p className="text-[#766366] truncate">
                        {addr.houseAddress}, {addr.street}, {addr.city} - {addr.pinCode}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Details */}
            <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 sm:p-8 space-y-4">
              <h2 className="font-['Playfair_Display'] text-2xl font-medium text-[#2C1E21]">
                Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Full Name *"
                  value={form.fullName}
                  error={errors.fullName}
                  onChange={(v) => setForm((f) => ({ ...f, fullName: v }))}
                  placeholder="Aarohi Sharma"
                />
                <Field
                  label="Mobile Number (10 digits) *"
                  value={form.mobile}
                  error={errors.mobile}
                  onChange={(v) => setForm((f) => ({ ...f, mobile: v }))}
                  placeholder="9876543210"
                />
              </div>

              <Field
                label="Email Address *"
                type="email"
                value={form.email}
                error={errors.email}
                onChange={(v) => setForm((f) => ({ ...f, email: v }))}
                placeholder="aarohi@example.com"
              />

              <Field
                label="House / Flat / Building *"
                value={form.houseAddress}
                error={errors.houseAddress}
                onChange={(v) => setForm((f) => ({ ...f, houseAddress: v }))}
                placeholder="Apt 402, Rosewood Residences"
              />

              <Field
                label="Street / Locality / Landmark *"
                value={form.street}
                error={errors.street}
                onChange={(v) => setForm((f) => ({ ...f, street: v }))}
                placeholder="100 Feet Road, Indiranagar"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field
                  label="City *"
                  value={form.city}
                  error={errors.city}
                  onChange={(v) => setForm((f) => ({ ...f, city: v }))}
                  placeholder="Bengaluru"
                />
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                    State *
                  </label>
                  <select
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.state && <p className="mt-1 text-[11px] text-[#713B43]">{errors.state}</p>}
                </div>
                <Field
                  label="PIN Code *"
                  value={form.pinCode}
                  error={errors.pinCode}
                  onChange={(v) => setForm((f) => ({ ...f, pinCode: v }))}
                  placeholder="560038"
                />
              </div>
            </div>

            {/* Payment Options */}
            <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 sm:p-8 space-y-4">
              <h2 className="font-['Playfair_Display'] text-2xl font-medium text-[#2C1E21]">
                Payment Method
              </h2>

              <label
                className={`flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#713B43] bg-[#713B43]/5'
                    : 'border-[#D9C8B0] bg-[#F9F5EF]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="mt-1 accent-[#713B43]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#2C1E21] flex items-center gap-2">
                      <CreditCard size={16} className="text-[#713B43]" />
                      Razorpay Online Payment (UPI · Cards · Netbanking)
                    </span>
                    <span className="rounded-full bg-[#E9DCC8] px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#4C282F]">
                      Test / Live Ready
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#766366]">
                    Verified server-side with HMAC-SHA256 signature & Razorpay API confirmation.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition ${
                  paymentMethod === 'cod'
                    ? 'border-[#713B43] bg-[#713B43]/5'
                    : 'border-[#D9C8B0] bg-[#F9F5EF]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#713B43]"
                />
                <div className="flex-1">
                  <span className="text-sm font-semibold text-[#2C1E21] flex items-center gap-2">
                    <Truck size={16} className="text-[#713B43]" />
                    Cash on Delivery (COD)
                  </span>
                  <p className="mt-1 text-xs text-[#766366]">
                    Pay by cash or UPI at your doorstep upon delivery inspection.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5 rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 sm:p-8 space-y-5 lg:sticky lg:top-28">
            <h2 className="font-['Playfair_Display'] text-2xl font-medium text-[#2C1E21]">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="flex items-center gap-3 border-b border-[#E9DCC8]/70 pb-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-14 rounded-xl object-cover bg-[#E9DCC8] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs font-medium text-[#2C1E21]">{item.name}</p>
                    <p className="text-[11px] text-[#766366]">
                      Size: {item.selectedSize} · {item.selectedColor} · Qty {item.quantity}
                    </p>
                  </div>
                  <strong className="text-xs font-semibold text-[#4C282F]">
                    {formatINR(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-[#E9DCC8] pt-4 text-xs">
              <div className="flex justify-between text-[#766366]">
                <span>Subtotal</span>
                <span className="font-medium text-[#2C1E21]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#766366]">
                <span>Shipping Fee</span>
                <span className="font-medium text-[#2C1E21]">
                  {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E9DCC8] pt-3 text-lg font-semibold text-[#713B43]">
                <span>Total Payable</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#713B43] py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] disabled:opacity-60 transition shadow-lg"
            >
              <Lock size={15} />
              {submitting
                ? 'Processing...'
                : paymentMethod === 'razorpay'
                ? `Pay ${formatINR(total)} Securely`
                : `Confirm COD Order (${formatINR(total)})`}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#766366]">
              <ShieldCheck size={14} className="text-[#713B43]" />
              <span>Zero secret keys exposed in frontend · Verified checkout</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
}> = ({ label, value, onChange, error, placeholder, type = 'text' }) => (
  <div>
    <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-xs text-[#2C1E21] bg-[#F9F5EF] focus:outline-none ${
        error ? 'border-[#713B43]' : 'border-[#D9C8B0] focus:border-[#713B43]'
      }`}
    />
    {error && <p className="mt-1 text-[11px] text-[#713B43]">{error}</p>}
  </div>
);
