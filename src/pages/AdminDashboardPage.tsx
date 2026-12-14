import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { CATEGORY_NAMES } from '../data/catalog';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { getSupabaseClient } from '../lib/supabase';
import { formatDateTime, formatINR } from '../lib/format';
import { validateImageFile } from '../lib/validation';
import type { CategoryName, OrderRecord, OrderStatus, Product, SiteSettings } from '../types';

type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'inventory' | 'website';

interface AdminCustomerRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
}

const EMPTY_PRODUCT_FORM = {
  id: '',
  productCode: '',
  name: '',
  category: 'Silk Sarees' as CategoryName,
  fabric: '',
  price: 2499,
  sizesText: 'Free Size',
  colorsText: 'Burgundy:#713B43, Antique Gold:#B69A70',
  description: '',
  stock: 10,
  lowStockThreshold: 5,
  isTrending: false,
  isNewArrival: true,
  isBestSeller: false,
  isActive: true,
};

export const AdminDashboardPage: React.FC = () => {
  const { user, isAdmin, loading: authLoading, signIn, signOut } = useAuth();
  const {
    products,
    siteSettings,
    isDemoMode,
    demoOrders,
    refreshCatalog,
    upsertLocalProduct,
    deleteLocalProduct,
    updateSiteSettings,
    updateDemoOrderStatus,
    addToast,
  } = useStore();

  const [demoPreviewUnlocked, setDemoPreviewUnlocked] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerRow | null>(null);

  // Product modal / editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingForm, setEditingForm] = useState(EMPTY_PRODUCT_FORM);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<Array<{ file: File; previewUrl: string }>>([]);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  // Website settings editor
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(siteSettings);

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  const authorized = isDemoMode ? demoPreviewUnlocked : isAdmin;

  const loadAdminData = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setOrders(demoOrders);
      setCustomers([]);
      return;
    }

    const [{ data: orderRows }, { data: profileRows }] = await Promise.all([
      supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    ]);

    if (orderRows) {
      setOrders(
        orderRows.map((row: any) => ({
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

    if (profileRows) {
      setCustomers(
        profileRows.map((p: any) => ({
          id: p.id,
          fullName: p.full_name || 'Guest',
          email: p.email,
          phone: p.phone || '—',
          role: p.role,
          createdAt: p.created_at,
        }))
      );
    }
  }, [demoOrders]);

  useEffect(() => {
    if (authorized) {
      loadAdminData();
    }
  }, [authorized, loadAdminData]);

  // KPIs
  const metrics = useMemo(() => {
    const pendingOrders = orders.filter(
      (o) => o.orderStatus === 'pending' || o.orderStatus === 'processing' || o.orderStatus === 'shipped'
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'delivered').length;
    const cancelledOrders = orders.filter((o) => o.orderStatus === 'cancelled').length;
    const totalSales = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.totalInr, 0);
    const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

    return {
      totalProducts: products.length,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalSales,
      lowStockProducts,
    };
  }, [orders, products]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    const { error } = await signIn(loginEmail, loginPassword);
    setLoginBusy(false);
    if (error) {
      addToast({ type: 'error', title: 'Authentication Failed', description: error });
    }
  };

  // Open editor for new or existing dress
  const openCreateEditor = () => {
    setEditingForm({
      ...EMPTY_PRODUCT_FORM,
      productCode: `KIYO-NEW-${String(products.length + 1).padStart(3, '0')}`,
    });
    setGalleryUrls([]);
    setPendingFiles([]);
    setEditorOpen(true);
  };

  const openEditEditor = (product: Product) => {
    setEditingForm({
      id: product.id,
      productCode: product.productCode,
      name: product.name,
      category: product.category,
      fabric: product.fabric,
      price: product.price,
      sizesText: product.sizes.join(', '),
      colorsText: product.colors.map((c) => `${c.name}:${c.hex}`).join(', '),
      description: product.description,
      stock: product.stock,
      lowStockThreshold: product.lowStockThreshold,
      isTrending: product.isTrending,
      isNewArrival: product.isNewArrival,
      isBestSeller: product.isBestSeller,
      isActive: product.isActive,
    });
    setGalleryUrls(product.images.length > 0 ? product.images : [product.image]);
    setPendingFiles([]);
    setEditorOpen(true);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid: Array<{ file: File; previewUrl: string }> = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        addToast({ type: 'error', title: 'Invalid Image File', description: err });
        continue;
      }
      valid.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setPendingFiles((prev) => [...prev, ...valid]);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm.name.trim() || !editingForm.productCode.trim() || !editingForm.fabric.trim()) {
      addToast({ type: 'error', title: 'Name, Product ID, and Fabric are required.' });
      return;
    }

    setSavingProduct(true);
    const supabase = getSupabaseClient();

    try {
      const uploadedUrls: string[] = [...galleryUrls];

      if (pendingFiles.length > 0) {
        if (supabase) {
          for (const item of pendingFiles) {
            const ext = item.file.name.split('.').pop() || 'jpg';
            const path = `${editingForm.productCode.toLowerCase()}/${Date.now()}_${Math.random()
              .toString(36)
              .slice(2, 7)}.${ext}`;
            const { error: upErr } = await supabase.storage
              .from('product-images')
              .upload(path, item.file, { cacheControl: '3600', upsert: true });
            if (upErr) throw upErr;
            const { data: pub } = supabase.storage.from('product-images').getPublicUrl(path);
            uploadedUrls.push(pub.publicUrl);
          }
        } else {
          // Local demo preview DataURL
          for (const item of pendingFiles) {
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.readAsDataURL(item.file);
            });
            uploadedUrls.push(dataUrl);
          }
        }
      }

      const finalImages =
        uploadedUrls.length > 0 ? uploadedUrls : ['/images/products/kiyo-ss-001.jpg'];

      const parsedSizes = editingForm.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const parsedColors = editingForm.colorsText
        .split(',')
        .map((pair) => {
          const [name, hex] = pair.split(':').map((s) => s.trim());
          return { name: name || 'Burgundy', hex: hex || '#713B43' };
        })
        .filter((c) => c.name);

      const slug = editingForm.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (supabase) {
        const isUpdate = Boolean(editingForm.id);
        let savedId = editingForm.id;

        if (isUpdate) {
          const { error } = await supabase
            .from('products')
            .update({
              product_code: editingForm.productCode.trim(),
              name: editingForm.name.trim(),
              slug,
              category_name: editingForm.category,
              fabric: editingForm.fabric.trim(),
              price_inr: Number(editingForm.price),
              sizes: parsedSizes.length ? parsedSizes : ['Free Size'],
              colors: parsedColors.length
                ? parsedColors
                : [{ name: 'Burgundy', hex: '#713B43' }],
              description: editingForm.description.trim(),
              primary_image: finalImages[0],
              is_trending: editingForm.isTrending,
              is_new_arrival: editingForm.isNewArrival,
              is_best_seller: editingForm.isBestSeller,
              is_active: editingForm.isActive,
              updated_at: new Date().toISOString(),
            })
            .eq('id', editingForm.id);
          if (error) throw error;
        } else {
          const { data: inserted, error } = await supabase
            .from('products')
            .insert({
              product_code: editingForm.productCode.trim(),
              name: editingForm.name.trim(),
              slug: `${slug}-${Date.now().toString().slice(-4)}`,
              category_name: editingForm.category,
              fabric: editingForm.fabric.trim(),
              price_inr: Number(editingForm.price),
              sizes: parsedSizes.length ? parsedSizes : ['Free Size'],
              colors: parsedColors.length
                ? parsedColors
                : [{ name: 'Burgundy', hex: '#713B43' }],
              description: editingForm.description.trim(),
              primary_image: finalImages[0],
              is_trending: editingForm.isTrending,
              is_new_arrival: editingForm.isNewArrival,
              is_best_seller: editingForm.isBestSeller,
              is_active: editingForm.isActive,
            })
            .select()
            .single();
          if (error) throw error;
          savedId = inserted.id;
        }

        // Update inventory & product_images
        await supabase.from('inventory').upsert(
          {
            product_id: savedId,
            stock_quantity: Number(editingForm.stock),
            low_stock_threshold: Number(editingForm.lowStockThreshold),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'product_id' }
        );

        await supabase.from('product_images').delete().eq('product_id', savedId);
        await supabase.from('product_images').insert(
          finalImages.map((url, idx) => ({
            product_id: savedId,
            image_url: url,
            alt_text: editingForm.name.trim(),
            display_order: idx,
          }))
        );

        await refreshCatalog();
      } else {
        const productObj: Product = {
          id: editingForm.id || `demo_prod_${Date.now()}`,
          productCode: editingForm.productCode.trim(),
          name: editingForm.name.trim(),
          slug,
          category: editingForm.category,
          fabric: editingForm.fabric.trim(),
          price: Number(editingForm.price),
          sizes: parsedSizes.length ? parsedSizes : ['Free Size'],
          colors: parsedColors.length
            ? parsedColors
            : [{ name: 'Burgundy', hex: '#713B43' }],
          description: editingForm.description.trim(),
          image: finalImages[0],
          images: finalImages,
          stock: Number(editingForm.stock),
          lowStockThreshold: Number(editingForm.lowStockThreshold),
          isTrending: editingForm.isTrending,
          isNewArrival: editingForm.isNewArrival,
          isBestSeller: editingForm.isBestSeller,
          isActive: editingForm.isActive,
        };
        upsertLocalProduct(productObj);
      }

      addToast({ type: 'success', title: 'Product Saved', description: editingForm.name });
      setEditorOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save product.';
      addToast({ type: 'error', title: 'Save Failed', description: msg });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('products').delete().eq('id', prod.id);
      if (error) {
        addToast({ type: 'error', title: 'Delete Failed', description: error.message });
        return;
      }
      await refreshCatalog();
    } else {
      deleteLocalProduct(prod.id);
    }
    setConfirmDelete(null);
    addToast({ type: 'info', title: 'Product Deleted', description: prod.name });
  };

  const handleToggleProductField = async (
    prod: Product,
    field: 'isActive' | 'isTrending' | 'isNewArrival'
  ) => {
    const nextVal = !prod[field];
    const supabase = getSupabaseClient();
    if (supabase) {
      const colMap = {
        isActive: 'is_active',
        isTrending: 'is_trending',
        isNewArrival: 'is_new_arrival',
      };
      await supabase
        .from('products')
        .update({ [colMap[field]]: nextVal })
        .eq('id', prod.id);
      await refreshCatalog();
    } else {
      upsertLocalProduct({ ...prod, [field]: nextVal });
    }
  };

  const handleStockUpdate = async (prod: Product, nextStock: number) => {
    const safeStock = Math.max(0, Math.floor(nextStock));
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('inventory')
        .upsert(
          { product_id: prod.id, stock_quantity: safeStock, updated_at: new Date().toISOString() },
          { onConflict: 'product_id' }
        );
      await refreshCatalog();
    } else {
      upsertLocalProduct({ ...prod, stock: safeStock });
    }
    addToast({ type: 'success', title: 'Inventory Updated', description: `${prod.name}: ${safeStock}` });
  };

  const handleOrderStatusChange = async (order: OrderRecord, status: OrderStatus) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const nextHistory = [
        ...order.statusHistory,
        { status, timestamp: new Date().toISOString(), note: `Updated by admin to ${status}` },
      ];
      const { error } = await supabase
        .from('orders')
        .update({
          order_status: status,
          status_history: nextHistory,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);

      if (error) {
        addToast({ type: 'error', title: 'Status Update Failed', description: error.message });
        return;
      }
      await loadAdminData();
    } else {
      updateDemoOrderStatus(order.id, status);
    }
    addToast({ type: 'success', title: `Order ${order.orderNumber} -> ${status}` });
  };

  const handleSaveWebsiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteSettings(settingsForm);
    addToast({ type: 'success', title: 'Boutique Storefront Settings Saved' });
  };

  // =========================================================================
  // AUTH / ACCESS GATE
  // =========================================================================
  if (authLoading) {
    return <div className="py-24 text-center text-sm text-[#766366]">Verifying credentials...</div>;
  }

  if (!authorized) {
    return (
      <div className="min-h-[75vh] bg-[#713B43] py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#E9DCC8]/30 bg-[#F9F5EF] p-7 sm:p-9 shadow-2xl">
          <div className="flex items-center gap-2 text-[#713B43]">
            <ShieldCheck size={20} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em]">
              Restricted Atelier Portal
            </span>
          </div>
          <h1 className="mt-2 font-['Playfair_Display'] text-3xl font-medium text-[#2C1E21]">
            Administrator Login
          </h1>
          <p className="mt-2 text-xs text-[#766366]">
            Authorized KIYO BOUTIQUE administrators only. Public registration is disabled.
          </p>

          {user && !isAdmin && !isDemoMode && (
            <div className="mt-4 rounded-xl border border-[#713B43] bg-[#713B43]/10 p-3 text-xs text-[#4C282F]">
              Signed in as <strong>{user.email}</strong>, which has role <code>{user.role}</code>. Administrator role required.
              <button
                type="button"
                onClick={signOut}
                className="block mt-2 font-semibold underline text-[#713B43]"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#FCF9F4] px-4 py-2.5 text-xs text-[#2C1E21]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#FCF9F4] px-4 py-2.5 text-xs text-[#2C1E21]"
              />
            </div>
            <button
              type="submit"
              disabled={loginBusy || isDemoMode}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#713B43] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F9F5EF] hover:bg-[#4C282F] disabled:opacity-50 transition"
            >
              <Lock size={14} /> {loginBusy ? 'Authenticating...' : 'Sign In to Admin'}
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 border-t border-[#E9DCC8] pt-5 space-y-3">
              <div className="flex items-start gap-2 rounded-xl bg-[#E9DCC8]/60 p-3 text-[11px] text-[#4C282F]">
                <AlertCircle size={16} className="shrink-0 text-[#713B43] mt-0.5" />
                <span>
                  <strong>Supabase Auth Not Connected:</strong> Configure <code>VITE_SUPABASE_URL</code> & <code>VITE_SUPABASE_ANON_KEY</code> and set <code>role = &apos;admin&apos;</code> in <code>profiles</code> (see <code>ADMIN_SETUP.md</code>) for live auth.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDemoPreviewUnlocked(true)}
                className="w-full rounded-full border border-[#713B43] py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF] transition"
              >
                Open Admin UI Preview (Demo Only)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(orderSearch.toLowerCase())
  );

  const filteredCustomers = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(customerSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F9F5EF] text-[#2C1E21]">
      {/* Top Executive Burgundy Bar */}
      <div className="bg-[#713B43] text-[#F9F5EF] px-4 sm:px-8 py-5 border-b border-[#E9DCC8]/20">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E9DCC8]">
              KIYO BOUTIQUE · EXECUTIVE ATELIER CONTROL
            </span>
            <h1 className="font-['Playfair_Display'] text-2xl sm:text-3xl font-medium mt-0.5">
              Admin Dashboard {isDemoMode ? '(Demo Preview Mode)' : ''}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#E9DCC8] hidden sm:inline">
              {user?.email || 'Demo Preview Admin'}
            </span>
            <button
              type="button"
              onClick={() => {
                setDemoPreviewUnlocked(false);
                if (!isDemoMode) signOut();
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#E9DCC8]/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#E9DCC8] hover:text-[#4C282F] transition"
            >
              <LogOut size={13} /> Exit Admin
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-[#E9DCC8] bg-[#FCF9F4] px-4 sm:px-8">
        <div className="mx-auto max-w-7xl flex gap-2 overflow-x-auto py-3 no-scrollbar">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'customers', label: 'Customers', icon: Users },
            { id: 'inventory', label: 'Inventory', icon: Warehouse },
            { id: 'website', label: 'Website Settings', icon: Globe },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                  active
                    ? 'bg-[#713B43] text-[#F9F5EF]'
                    : 'text-[#766366] hover:bg-[#E9DCC8]/50 hover:text-[#713B43]'
                }`}
              >
                <t.icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-8">
        {/* ================================================================ */}
        {/* 1. OVERVIEW TAB                                                  */}
        {/* ================================================================ */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <KpiCard label="Total Products" value={String(metrics.totalProducts)} />
              <KpiCard label="Total Orders" value={String(metrics.totalOrders)} />
              <KpiCard label="Pending / Active" value={String(metrics.pendingOrders)} />
              <KpiCard label="Completed" value={String(metrics.completedOrders)} />
              <KpiCard label="Cancelled" value={String(metrics.cancelledOrders)} />
              <KpiCard label="Total Sales" value={formatINR(metrics.totalSales)} accent />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Low Stock Alert */}
              <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6">
                <h2 className="font-['Playfair_Display'] text-xl font-medium text-[#713B43]">
                  Low-Stock Attention ({metrics.lowStockProducts.length})
                </h2>
                <div className="mt-4 space-y-3 max-h-80 overflow-y-auto">
                  {metrics.lowStockProducts.length === 0 ? (
                    <p className="text-xs text-[#766366]">All products are well stocked.</p>
                  ) : (
                    metrics.lowStockProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E9DCC8] bg-[#F9F5EF] p-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-11 w-9 rounded-lg object-cover bg-[#E9DCC8]"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{p.name}</p>
                            <p className="text-[11px] text-[#766366]">{p.productCode}</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-[#713B43] px-3 py-1 text-[10px] font-semibold text-[#F9F5EF] shrink-0">
                          {p.stock} left
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6">
                <h2 className="font-['Playfair_Display'] text-xl font-medium text-[#713B43]">
                  Recent Orders
                </h2>
                <div className="mt-4 space-y-3 max-h-80 overflow-y-auto">
                  {orders.length === 0 ? (
                    <p className="text-xs text-[#766366]">
                      No orders recorded yet. Orders placed via Razorpay or COD appear here automatically.
                    </p>
                  ) : (
                    orders.slice(0, 8).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E9DCC8] bg-[#F9F5EF] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#713B43]">{o.orderNumber}</p>
                          <p className="text-[#766366]">
                            {o.customerName} · {o.paymentMethod.toUpperCase()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{formatINR(o.totalInr)}</p>
                          <span className="text-[10px] uppercase tracking-[0.14em] text-[#713B43]">
                            {o.orderStatus}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 2. PRODUCT MANAGEMENT TAB                                        */}
        {/* ================================================================ */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-['Playfair_Display'] text-2xl font-medium">
                Boutique Catalogue ({products.length})
              </h2>
              <button
                type="button"
                onClick={openCreateEditor}
                className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F]"
              >
                <Plus size={15} /> Add New Dress
              </button>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4]">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-[#E9DCC8] bg-[#E9DCC8]/40 text-[10px] uppercase tracking-[0.16em] text-[#713B43]">
                  <tr>
                    <th className="p-4 min-w-[230px]">Garment</th>
                    <th className="p-4 min-w-[140px]">ID / Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Flags</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9DCC8]">
                  {products.map((p) => (
                    <tr key={p.id} className={!p.isActive ? 'opacity-55' : ''}>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-14 w-11 rounded-lg object-cover bg-[#E9DCC8]"
                          />
                          <div>
                            <p className="font-medium text-[#2C1E21]">{p.name}</p>
                            <p className="text-[#766366]">{p.fabric}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-[#713B43]">{p.productCode}</p>
                        <p className="text-[#766366]">{p.category}</p>
                      </td>
                      <td className="p-4 font-semibold">{formatINR(p.price)}</td>
                      <td className="p-4">{p.stock}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleProductField(p, 'isTrending')}
                            className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold uppercase ${
                              p.isTrending
                                ? 'bg-[#713B43] text-[#F9F5EF]'
                                : 'bg-[#E9DCC8] text-[#4C282F]'
                            }`}
                          >
                            Trending
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProductField(p, 'isNewArrival')}
                            className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold uppercase ${
                              p.isNewArrival
                                ? 'bg-[#713B43] text-[#F9F5EF]'
                                : 'bg-[#E9DCC8] text-[#4C282F]'
                            }`}
                          >
                            New
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleProductField(p, 'isActive')}
                            title={p.isActive ? 'Disable product' : 'Enable product'}
                            className="rounded-lg border border-[#D9C8B0] p-1.5 text-[#713B43] hover:bg-[#E9DCC8]/50"
                          >
                            {p.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditEditor(p)}
                            className="rounded-lg border border-[#D9C8B0] p-1.5 text-[#713B43] hover:bg-[#E9DCC8]/50"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(p)}
                            className="rounded-lg border border-[#D9C8B0] p-1.5 text-[#713B43] hover:bg-[#713B43] hover:text-[#F9F5EF]"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 3. ORDER MANAGEMENT TAB                                          */}
        {/* ================================================================ */}
        {tab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-['Playfair_Display'] text-2xl font-medium">Order Management</h2>
              <div className="relative w-full sm:w-80">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#713B43]" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order ID or customer..."
                  className="w-full rounded-full border border-[#D9C8B0] bg-[#FCF9F4] pl-10 pr-4 py-2 text-xs"
                />
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-12 text-center text-xs text-[#766366]">
                No orders matching your search.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#713B43]">{order.orderNumber}</p>
                        <p className="text-xs text-[#766366]">
                          {order.customerName} · {order.customerMobile} · {order.customerEmail}
                        </p>
                        <p className="text-[11px] text-[#766366] mt-0.5">
                          {formatDateTime(order.createdAt)} · Payment:{' '}
                          <strong className="uppercase">{order.paymentMethod}</strong> (
                          {order.paymentStatus})
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <strong className="text-base text-[#4C282F]">
                          {formatINR(order.totalInr)}
                        </strong>
                        <select
                          value={order.orderStatus}
                          onChange={(e) =>
                            handleOrderStatusChange(order, e.target.value as OrderStatus)
                          }
                          className="rounded-full border border-[#713B43] bg-[#F9F5EF] px-3.5 py-1.5 text-xs font-semibold text-[#713B43]"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                          }
                          className="rounded-full border border-[#D9C8B0] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#713B43]"
                        >
                          {selectedOrder?.id === order.id ? 'Hide Details' : 'Details'}
                        </button>
                      </div>
                    </div>

                    {selectedOrder?.id === order.id && (
                      <div className="border-t border-[#E9DCC8] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold uppercase tracking-[0.14em] text-[#713B43] mb-2">
                            Ordered Dresses
                          </p>
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between py-1">
                              <span>
                                {item.productName} ({item.selectedSize}, {item.selectedColor}) ×{' '}
                                {item.quantity}
                              </span>
                              <strong>{formatINR(item.lineTotalInr)}</strong>
                            </div>
                          ))}
                        </div>
                        <div>
                          <p className="font-semibold uppercase tracking-[0.14em] text-[#713B43] mb-2">
                            Shipping & History
                          </p>
                          <p className="text-[#57474A]">
                            {order.shippingAddress.houseAddress}, {order.shippingAddress.street},{' '}
                            {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
                            {order.shippingAddress.pinCode}
                          </p>
                          <div className="mt-2 space-y-1 text-[11px] text-[#766366]">
                            {order.statusHistory.map((h, idx) => (
                              <p key={idx}>
                                • <strong className="uppercase">{h.status}</strong> —{' '}
                                {formatDateTime(h.timestamp)} {h.note ? `(${h.note})` : ''}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* 4. CUSTOMERS TAB                                                 */}
        {/* ================================================================ */}
        {tab === 'customers' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-['Playfair_Display'] text-2xl font-medium">
                Registered Customers ({customers.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#713B43]" />
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customer name or email..."
                  className="w-full rounded-full border border-[#D9C8B0] bg-[#FCF9F4] pl-10 pr-4 py-2 text-xs"
                />
              </div>
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-10 text-center text-xs text-[#766366]">
                {isDemoMode
                  ? 'Customer records load from Supabase profiles table once connected.'
                  : 'No registered customer profiles matched your search.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCustomers.map((c) => {
                  const custOrders = orders.filter((o) => o.userId === c.id || o.customerEmail === c.email);
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#E9DCC8] bg-[#FCF9F4] p-5 text-xs space-y-2"
                    >
                      <div className="flex justify-between">
                        <strong className="text-sm text-[#2C1E21]">{c.fullName}</strong>
                        <span className="rounded-full bg-[#E9DCC8] px-2.5 py-0.5 text-[9px] font-semibold uppercase text-[#4C282F]">
                          {c.role}
                        </span>
                      </div>
                      <p className="text-[#766366]">{c.email} · {c.phone}</p>
                      <div className="flex justify-between pt-2 border-t border-[#E9DCC8]">
                        <span>{custOrders.length} order(s)</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCustomer(selectedCustomer?.id === c.id ? null : c)
                          }
                          className="text-[#713B43] font-semibold hover:underline"
                        >
                          {selectedCustomer?.id === c.id ? 'Hide History' : 'View Orders'}
                        </button>
                      </div>
                      {selectedCustomer?.id === c.id && (
                        <div className="pt-2 space-y-1 text-[11px] text-[#57474A]">
                          {custOrders.length === 0
                            ? 'No orders yet.'
                            : custOrders.map((co) => (
                                <p key={co.id}>
                                  {co.orderNumber} — {formatINR(co.totalInr)} ({co.orderStatus})
                                </p>
                              ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* 5. INVENTORY TAB                                                 */}
        {/* ================================================================ */}
        {tab === 'inventory' && (
          <div className="space-y-4">
            <h2 className="font-['Playfair_Display'] text-2xl font-medium">
              Inventory & Stock Control
            </h2>
            <div className="overflow-x-auto rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E9DCC8] bg-[#E9DCC8]/40 text-[10px] uppercase tracking-[0.16em] text-[#713B43]">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Code</th>
                    <th className="p-4">Current Stock</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9DCC8]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-4 font-medium">{p.name}</td>
                      <td className="p-4 text-[#713B43]">{p.productCode}</td>
                      <td className="p-4 font-semibold">{p.stock}</td>
                      <td className="p-4">
                        {p.stock === 0 ? (
                          <span className="rounded-full bg-[#4C282F] px-2.5 py-0.5 text-[10px] text-[#F9F5EF]">
                            Out of Stock
                          </span>
                        ) : p.stock <= p.lowStockThreshold ? (
                          <span className="rounded-full bg-[#713B43] px-2.5 py-0.5 text-[10px] text-[#F9F5EF]">
                            Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#E9DCC8] px-2.5 py-0.5 text-[10px] text-[#4C282F]">
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStockUpdate(p, p.stock - 1)}
                            className="rounded-lg border border-[#D9C8B0] px-2.5 py-1 hover:bg-[#E9DCC8]"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStockUpdate(p, p.stock + 5)}
                            className="rounded-lg border border-[#D9C8B0] px-2.5 py-1 hover:bg-[#E9DCC8]"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 6. WEBSITE MANAGEMENT TAB                                        */}
        {/* ================================================================ */}
        {tab === 'website' && (
          <form
            onSubmit={handleSaveWebsiteSettings}
            className="max-w-3xl rounded-3xl border border-[#E9DCC8] bg-[#FCF9F4] p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-['Playfair_Display'] text-2xl font-medium">
              Storefront & Shipping Management
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminInput
                label="Hero Eyebrow"
                value={settingsForm.heroEyebrow}
                onChange={(v) => setSettingsForm((s) => ({ ...s, heroEyebrow: v }))}
              />
              <AdminInput
                label="Hero Title"
                value={settingsForm.heroTitle}
                onChange={(v) => setSettingsForm((s) => ({ ...s, heroTitle: v }))}
              />
              <AdminInput
                label="Hero Tagline"
                value={settingsForm.heroTagline}
                onChange={(v) => setSettingsForm((s) => ({ ...s, heroTagline: v }))}
              />
              <AdminInput
                label="Hero Video URL"
                value={settingsForm.heroVideoUrl}
                onChange={(v) => setSettingsForm((s) => ({ ...s, heroVideoUrl: v }))}
              />
            </div>

            <AdminInput
              label="Hero Subtitle"
              value={settingsForm.heroSubtitle}
              onChange={(v) => setSettingsForm((s) => ({ ...s, heroSubtitle: v }))}
            />
            <AdminInput
              label="Top Announcement Banner"
              value={settingsForm.announcementText}
              onChange={(v) => setSettingsForm((s) => ({ ...s, announcementText: v }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminInput
                label="WhatsApp Number (digits)"
                value={settingsForm.whatsappNumber}
                onChange={(v) => setSettingsForm((s) => ({ ...s, whatsappNumber: v }))}
              />
              <AdminInput
                label="Contact Email"
                value={settingsForm.contactEmail}
                onChange={(v) => setSettingsForm((s) => ({ ...s, contactEmail: v }))}
              />
              <AdminInput
                label="Contact Phone"
                value={settingsForm.contactPhone}
                onChange={(v) => setSettingsForm((s) => ({ ...s, contactPhone: v }))}
              />
              <AdminInput
                label="Instagram URL"
                value={settingsForm.instagramUrl}
                onChange={(v) => setSettingsForm((s) => ({ ...s, instagramUrl: v }))}
              />
              <AdminInput
                label="Standard Shipping Fee (₹)"
                type="number"
                value={String(settingsForm.shippingFeeInr)}
                onChange={(v) => setSettingsForm((s) => ({ ...s, shippingFeeInr: Number(v) }))}
              />
              <AdminInput
                label="Free Shipping Threshold (₹)"
                type="number"
                value={String(settingsForm.freeShippingThresholdInr)}
                onChange={(v) =>
                  setSettingsForm((s) => ({ ...s, freeShippingThresholdInr: Number(v) }))
                }
              />
            </div>

            <AdminInput
              label="Boutique Address"
              value={settingsForm.boutiqueAddress}
              onChange={(v) => setSettingsForm((s) => ({ ...s, boutiqueAddress: v }))}
            />

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#713B43] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F9F5EF] hover:bg-[#4C282F]"
            >
              <Check size={15} /> Save Storefront Settings
            </button>
          </form>
        )}
      </div>

      {/* ================================================================== */}
      {/* ADD / EDIT PRODUCT MODAL                                           */}
      {/* ================================================================== */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E21]/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E9DCC8] bg-[#F9F5EF] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E9DCC8] pb-4">
              <h3 className="font-['Playfair_Display'] text-2xl font-medium">
                {editingForm.id ? 'Edit Dress Details' : 'Add New Boutique Dress'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-full p-2 text-[#713B43] hover:bg-[#E9DCC8]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminInput
                  label="Dress Name *"
                  value={editingForm.name}
                  onChange={(v) => setEditingForm((f) => ({ ...f, name: v }))}
                />
                <AdminInput
                  label="Product ID *"
                  value={editingForm.productCode}
                  onChange={(v) => setEditingForm((f) => ({ ...f, productCode: v }))}
                />
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                    Category *
                  </label>
                  <select
                    value={editingForm.category}
                    onChange={(e) =>
                      setEditingForm((f) => ({ ...f, category: e.target.value as CategoryName }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#FCF9F4] px-3.5 py-2.5 text-xs"
                  >
                    {CATEGORY_NAMES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <AdminInput
                  label="Fabric Name *"
                  value={editingForm.fabric}
                  onChange={(v) => setEditingForm((f) => ({ ...f, fabric: v }))}
                />
                <AdminInput
                  label="Selling Price (INR ₹) *"
                  type="number"
                  value={String(editingForm.price)}
                  onChange={(v) => setEditingForm((f) => ({ ...f, price: Number(v) }))}
                />
                <AdminInput
                  label="Stock Quantity *"
                  type="number"
                  value={String(editingForm.stock)}
                  onChange={(v) => setEditingForm((f) => ({ ...f, stock: Number(v) }))}
                />
                <AdminInput
                  label="Available Sizes (comma separated)"
                  value={editingForm.sizesText}
                  onChange={(v) => setEditingForm((f) => ({ ...f, sizesText: v }))}
                />
                <AdminInput
                  label="Colours (Name:#HEX, comma separated)"
                  value={editingForm.colorsText}
                  onChange={(v) => setEditingForm((f) => ({ ...f, colorsText: v }))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingForm.description}
                  onChange={(e) => setEditingForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#FCF9F4] px-3.5 py-2.5 text-xs"
                />
              </div>

              {/* Image Upload & Existing Previews */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
                  Product Photographs (JPG, PNG, WebP · Max 5 MB)
                </label>
                <div className="mt-2 flex flex-wrap gap-3">
                  {galleryUrls.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative h-24 w-20 rounded-xl overflow-hidden border border-[#D9C8B0]">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 rounded-full bg-[#2C1E21]/80 p-1 text-white"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  {pendingFiles.map((item, idx) => (
                    <div key={item.previewUrl} className="relative h-24 w-20 rounded-xl overflow-hidden border-2 border-[#713B43]">
                      <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 rounded-full bg-[#2C1E21]/80 p-1 text-white"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#713B43] bg-[#FCF9F4] text-[10px] text-[#713B43] hover:bg-[#E9DCC8]/40">
                    <ImagePlus size={18} />
                    <span className="mt-1">Upload</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.isTrending}
                    onChange={(e) => setEditingForm((f) => ({ ...f, isTrending: e.target.checked }))}
                    className="accent-[#713B43]"
                  />
                  Mark as Trending
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.isNewArrival}
                    onChange={(e) =>
                      setEditingForm((f) => ({ ...f, isNewArrival: e.target.checked }))
                    }
                    className="accent-[#713B43]"
                  />
                  Mark as New Arrival
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.isActive}
                    onChange={(e) => setEditingForm((f) => ({ ...f, isActive: e.target.checked }))}
                    className="accent-[#713B43]"
                  />
                  Enabled on Storefront
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E9DCC8]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-full border border-[#D9C8B0] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#713B43]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-full bg-[#713B43] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#F9F5EF] disabled:opacity-60"
                >
                  {savingProduct ? 'Saving...' : 'Save Dress'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E21]/60 p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#E9DCC8] bg-[#F9F5EF] p-6 shadow-2xl">
            <h3 className="font-['Playfair_Display'] text-2xl text-[#2C1E21]">
              Delete {confirmDelete.name}?
            </h3>
            <p className="mt-2 text-xs text-[#766366]">
              This will permanently remove {confirmDelete.productCode} from the boutique catalogue.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-full border border-[#D9C8B0] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteProduct(confirmDelete)}
                className="rounded-full bg-[#713B43] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F9F5EF]"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: string; accent?: boolean }> = ({
  label,
  value,
  accent,
}) => (
  <div
    className={`rounded-2xl border p-4 ${
      accent
        ? 'border-[#713B43] bg-[#713B43] text-[#F9F5EF]'
        : 'border-[#E9DCC8] bg-[#FCF9F4] text-[#2C1E21]'
    }`}
  >
    <p
      className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${
        accent ? 'text-[#E9DCC8]' : 'text-[#766366]'
      }`}
    >
      {label}
    </p>
    <p className="mt-2 font-['Playfair_Display'] text-2xl font-semibold">{value}</p>
  </div>
);

const AdminInput: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
}> = ({ label, value, onChange, type = 'text' }) => (
  <div>
    <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#713B43]">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1.5 w-full rounded-xl border border-[#D9C8B0] bg-[#FCF9F4] px-3.5 py-2.5 text-xs text-[#2C1E21] focus:border-[#713B43] focus:outline-none"
    />
  </div>
);
