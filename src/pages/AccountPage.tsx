import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { getSupabaseClient } from '../lib/supabase';
import { formatDateTime, formatINR } from '../lib/format';
import { INDIAN_STATES, validateShippingForm } from '../lib/validation';
import type { OrderRecord, OrderStatus, ShippingAddress } from '../types';

type TabKey = 'profile' | 'orders' | 'wishlist' | 'addresses';
type AuthMode = 'login' | 'register' | 'forgot';

const TRACK_STEPS: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered'];

export const AccountPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'profile';
  const [tab, setTab] = useState<TabKey>(initialTab);

  const {
    user,
    loading,
    savedAddresses,
    signIn,
    signUp,
    signOut,
    sendPasswordReset,
    updateProfile,
    addAddress,
    removeAddress,
  } = useAuth();

  const { products, demoOrders, isDemoMode, addToast } = useStore();
  const { wishlistIds, toggleWishlist } = useWishlist();
  const { addToCart, openCart } = useCart();

  // Auth forms
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authForm, setAuthForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [authBusy, setAuthBusy] = useState(false);

  // Profile edit
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  // Orders
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // New Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState<ShippingAddress>({
    label: 'Home',
    fullName: '',
    mobile: '',
    email: '',
    houseAddress: '',
    street: '',
    city: '',
    state: 'Karnataka',
    pinCode: '',
  });

  useEffect(() => {
    const qTab = searchParams.get('tab') as TabKey | null;
    if (qTab && ['profile', 'orders', 'wishlist', 'addresses'].includes(qTab)) {
      setTab(qTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName);
      setProfilePhone(user.phone);
      setNewAddr((a) => ({
        ...a,
        fullName: a.fullName || user.fullName,
        email: a.email || user.email,
        mobile: a.mobile || user.phone,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const supabase = getSupabaseClient();
    if (!supabase) {
      setOrders(demoOrders);
      return;
    }

    setOrdersLoading(true);
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) {
          setOrders(
            data.map((row: any) => ({
              id: row.id,
              orderNumber: row.order_number,
              userId: row.user_id,
              customerName: row.customer_name,
              customerMobile: row.customer_mobile,
              customerEmail: row.customer_email,
              shippingAddress: row.shipping_address,
              items: (row.order_items || []).map((i: any) => ({
                id: i.id,
                productId: i.product_id,
                productCode: i.product_code,
                productName: i.product_name,
                productImage: i.product_image,
                fabric: i.fabric,
                selectedSize: i.selected_size,
                selectedColor: i.selected_color,
                quantity: i.quantity,
                unitPriceInr: i.unit_price_inr,
                lineTotalInr: i.line_total_inr,
              })),
              subtotalInr: row.subtotal_inr,
              shippingFeeInr: row.shipping_fee_inr,
              totalInr: row.total_inr,
              paymentMethod: row.payment_method,
              paymentStatus: row.payment_status,
              orderStatus: row.order_status,
              statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
              createdAt: row.created_at,
            }))
          );
        }
        setOrdersLoading(false);
      });
  }, [demoOrders, user]);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const switchTab = (next: TabKey) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    if (authMode === 'login') {
      const { error } = await signIn(authForm.email, authForm.password);
      if (error) {
        addToast({ type: 'error', title: 'Sign In Failed', description: error });
      } else {
        addToast({ type: 'success', title: 'Welcome back to KIYO BOUTIQUE' });
      }
    } else if (authMode === 'register') {
      const { error, needsVerification } = await signUp(
        authForm.fullName,
        authForm.email,
        authForm.phone,
        authForm.password
      );
      if (error) {
        addToast({ type: 'error', title: 'Registration Failed', description: error });
      } else if (needsVerification) {
        addToast({
          type: 'info',
          title: 'Verify Your Email',
          description: 'Check your inbox for the confirmation link.',
        });
      } else {
        addToast({ type: 'success', title: 'Account Created' });
      }
    } else {
      const { error } = await sendPasswordReset(authForm.email);
      if (error) {
        addToast({ type: 'error', title: 'Reset Failed', description: error });
      } else {
        addToast({
          type: 'success',
          title: 'Reset Link Sent',
          description: 'Please check your email inbox.',
        });
        setAuthMode('login');
      }
    }
    setAuthBusy(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await updateProfile(profileName, profilePhone);
    if (error) {
      addToast({ type: 'error', title: 'Update Failed', description: error });
    } else {
      addToast({ type: 'success', title: 'Profile Updated' });
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateShippingForm(newAddr);
    if (Object.keys(errs).length > 0) {
      addToast({
        type: 'error',
        title: 'Invalid Address',
        description: Object.values(errs)[0],
      });
      return;
    }
    const { error } = await addAddress(newAddr);
    if (error) {
      addToast({ type: 'error', title: 'Could not save address', description: error });
    } else {
      addToast({ type: 'success', title: 'Address Saved' });
      setShowAddrForm(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-[#766366]">Loading your boutique account...</div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#F9F5EF] py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-md rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-7 sm:p-9 shadow-sm">
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#713B43]">
            KIYO Client Concierge
          </span>
          <h1 className="mt-2 font-['Playfair_Display'] text-3xl font-medium text-[#2C1E21]">
            {authMode === 'login'
              ? 'Customer Sign In'
              : authMode === 'register'
              ? 'Create Account'
              : 'Reset Password'}
          </h1>

          {isDemoMode && (
            <p className="mt-3 rounded-xl bg-[#E9DCC8]/55 px-3.5 py-2.5 text-[11px] text-[#4C282F]">
              Demo Preview Mode: local browser session active until Supabase Auth env vars are connected.
            </p>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authForm.fullName}
                    onChange={(e) => setAuthForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={authForm.phone}
                    onChange={(e) => setAuthForm((f) => ({ ...f, phone: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={authForm.email}
                onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
              />
            </div>

            {authMode !== 'forgot' && (
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authForm.password}
                  onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-full bg-[#713B43] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] disabled:opacity-60 transition"
            >
              {authBusy
                ? 'Please Wait...'
                : authMode === 'login'
                ? 'Sign In'
                : authMode === 'register'
                ? 'Register'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-[#E9DCC8] pt-4 text-xs text-[#713B43]">
            {authMode === 'login' ? (
              <>
                <button type="button" onClick={() => setAuthMode('register')} className="hover:underline">
                  New to KIYO? Register
                </button>
                <button type="button" onClick={() => setAuthMode('forgot')} className="hover:underline">
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAuthMode('login')} className="hover:underline">
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F9F5EF] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E9DCC8] pb-6">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#713B43]">
              My Boutique Account
            </span>
            <h1 className="mt-1 font-['Playfair_Display'] text-3xl font-medium text-[#2C1E21]">
              Welcome, {user.fullName || user.email}
            </h1>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-full border border-[#D9C8B0] bg-[#FCF9F4] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition w-fit"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>

        {/* Navigation Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'profile', label: 'Profile', icon: UserIcon },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            { id: 'addresses', label: `Addresses (${savedAddresses.length})`, icon: MapPin },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id as TabKey)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                  active
                    ? 'bg-[#713B43] text-[#F9F5EF]'
                    : 'border border-[#E9DCC8] bg-[#FCF9F4] text-[#713B43] hover:border-[#713B43]'
                }`}
              >
                <item.icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="mt-8">
          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-xl rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-['Playfair_Display'] text-2xl font-medium text-[#2C1E21]">
                Personal Details
              </h2>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Email
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="mt-1.5 w-full rounded-xl border border-[#E9DCC8] bg-[#E9DCC8]/30 px-4 py-2.5 text-xs text-[#766366]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-4 py-2.5 text-xs text-[#2C1E21]"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#713B43] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F] transition"
              >
                Save Changes
              </button>
            </form>
          )}

          {tab === 'orders' && (
            <div className="space-y-5">
              {ordersLoading ? (
                <p className="text-sm text-[#766366]">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-12 text-center">
                  <p className="font-['Playfair_Display'] text-2xl text-[#2C1E21]">No Orders Yet</p>
                  <p className="mt-2 text-xs text-[#766366]">
                    Once you place an order, you can track its artisanal finishing and delivery progress here.
                  </p>
                  <Link
                    to="/"
                    className="mt-5 inline-block rounded-full bg-[#713B43] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
                  >
                    Explore Boutique
                  </Link>
                </div>
              ) : (
                orders.map((order) => {
                  const currentStepIdx = TRACK_STEPS.indexOf(order.orderStatus);
                  return (
                    <div
                      key={order.id}
                      className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9DCC8] pb-4">
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#713B43]">
                            {order.orderNumber} {order.isDemoOrder ? '· DEMO PREVIEW' : ''}
                          </span>
                          <p className="text-xs text-[#766366] mt-0.5">
                            Placed on {formatDateTime(order.createdAt)} ·{' '}
                            {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block rounded-full bg-[#713B43]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#713B43]">
                            {order.orderStatus}
                          </span>
                          <p className="mt-1 text-sm font-semibold text-[#4C282F]">
                            {formatINR(order.totalInr)}
                          </p>
                        </div>
                      </div>

                      {/* Order Tracking Timeline */}
                      {order.orderStatus !== 'cancelled' && (
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          {TRACK_STEPS.map((step, idx) => {
                            const done = currentStepIdx >= idx;
                            return (
                              <div key={step} className="text-center">
                                <div
                                  className={`mx-auto h-2 w-full rounded-full ${
                                    done ? 'bg-[#713B43]' : 'bg-[#E9DCC8]'
                                  }`}
                                />
                                <span
                                  className={`mt-1.5 block text-[9px] font-semibold uppercase tracking-[0.14em] ${
                                    done ? 'text-[#713B43]' : 'text-[#766366]'
                                  }`}
                                >
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {order.items.map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-[#2C1E21]">
                              {item.productName} ({item.selectedSize}, {item.selectedColor}) ×{' '}
                              {item.quantity}
                            </span>
                            <strong className="text-[#4C282F]">
                              {formatINR(item.lineTotalInr)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-12 text-center">
                  <p className="font-['Playfair_Display'] text-2xl text-[#2C1E21]">
                    Your Wishlist is Empty
                  </p>
                  <p className="mt-2 text-xs text-[#766366]">
                    Tap the heart on any dress to save it for later.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] overflow-hidden flex flex-col"
                    >
                      <Link to={`/product/${p.id}`} className="aspect-[3/4] bg-[#E9DCC8] overflow-hidden">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-['Playfair_Display'] text-base text-[#2C1E21] line-clamp-1">
                            {p.name}
                          </h3>
                          <p className="text-xs font-semibold text-[#713B43] mt-1">
                            {formatINR(p.price)}
                          </p>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const ok = addToCart(
                                p,
                                p.sizes[0] || 'Free Size',
                                p.colors[0]?.name || 'Default',
                                1
                              );
                              if (ok) openCart();
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#713B43] py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F9F5EF]"
                          >
                            <ShoppingBag size={12} /> Move to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(p)}
                            className="rounded-full border border-[#D9C8B0] p-2 text-[#713B43]"
                            aria-label="Remove from wishlist"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => setShowAddrForm((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
              >
                <Plus size={15} /> Add New Address
              </button>

              {showAddrForm && (
                <form
                  onSubmit={handleCreateAddress}
                  className="max-w-2xl rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      placeholder="Label (e.g. Home, Studio)"
                      value={newAddr.label}
                      onChange={(e) => setNewAddr((a) => ({ ...a, label: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="Full Name"
                      value={newAddr.fullName}
                      onChange={(e) => setNewAddr((a) => ({ ...a, fullName: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="Mobile (10 digits)"
                      value={newAddr.mobile}
                      onChange={(e) => setNewAddr((a) => ({ ...a, mobile: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="Email"
                      value={newAddr.email}
                      onChange={(e) => setNewAddr((a) => ({ ...a, email: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="House / Flat No."
                      value={newAddr.houseAddress}
                      onChange={(e) => setNewAddr((a) => ({ ...a, houseAddress: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="Street / Locality"
                      value={newAddr.street}
                      onChange={(e) => setNewAddr((a) => ({ ...a, street: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <input
                      placeholder="City"
                      value={newAddr.city}
                      onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                    <select
                      value={newAddr.state}
                      onChange={(e) => setNewAddr((a) => ({ ...a, state: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="PIN Code (6 digits)"
                      value={newAddr.pinCode}
                      onChange={(e) => setNewAddr((a) => ({ ...a, pinCode: e.target.value }))}
                      className="rounded-xl border border-[#D9C8B0] bg-[#F9F5EF] px-3.5 py-2.5 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-[#713B43] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF]"
                  >
                    Save Address
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id || addr.houseAddress}
                    className="rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-5 flex justify-between gap-4 text-xs"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-[#E9DCC8] px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#4C282F]">
                        {addr.label || 'Saved'}
                      </span>
                      <p className="mt-2 font-semibold text-[#2C1E21]">{addr.fullName}</p>
                      <p className="mt-1 text-[#57474A]">
                        {addr.houseAddress}, {addr.street}, {addr.city}, {addr.state} - {addr.pinCode}
                      </p>
                      <p className="mt-1 text-[#766366]">Mobile: {addr.mobile}</p>
                    </div>
                    {addr.id && (
                      <button
                        type="button"
                        onClick={() => removeAddress(addr.id!)}
                        className="text-[#766366] hover:text-[#713B43] self-start"
                        aria-label="Delete address"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
