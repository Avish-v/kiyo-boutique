import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_PRODUCTS } from '../data/catalog';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { OrderRecord, Product, SiteSettings, ToastMessage } from '../types';

const DEFAULT_SETTINGS: SiteSettings = {
  heroEyebrow: 'COUTURE HERITAGE ATELIER · EST. IN STYLE',
  heroTitle: 'KIYO BOUTIQUE',
  heroTagline: 'Wear Your Story.',
  heroSubtitle: 'Discover timeless fashion, beautiful fabrics and elegant styles.',
  heroVideoUrl: '/videos/hero.mp4',
  announcementText:
    'COMPLIMENTARY PAN-INDIA SHIPPING ABOVE ₹2,999 · HANDPICKED LUXURY INDIAN COUTURE',
  whatsappNumber: (import.meta.env.VITE_BOUTIQUE_WHATSAPP as string) || '919876543210',
  contactEmail: (import.meta.env.VITE_BOUTIQUE_EMAIL as string) || 'atelier@kiyoboutique.in',
  contactPhone: '+91 98765 43210',
  boutiqueAddress: 'KIYO Atelier, 14 Heritage Lane, Indiranagar, Bengaluru 560038',
  instagramUrl: 'https://www.instagram.com/kiyo__boutique_/',
  shippingFeeInr: 149,
  freeShippingThresholdInr: 2999,
};

interface StoreContextValue {
  products: Product[];
  loadingProducts: boolean;
  siteSettings: SiteSettings;
  isDemoMode: boolean;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  refreshCatalog: () => Promise<void>;
  upsertLocalProduct: (product: Product) => void;
  deleteLocalProduct: (productId: string) => void;
  updateSiteSettings: (next: Partial<SiteSettings>) => Promise<void>;
  demoOrders: OrderRecord[];
  saveDemoOrder: (order: OrderRecord) => void;
  updateDemoOrderStatus: (orderId: string, status: OrderRecord['orderStatus']) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const SETTINGS_STORAGE_KEY = 'kiyo_site_settings_v1';
const DEMO_PRODUCTS_KEY = 'kiyo_demo_products_v1';
const DEMO_ORDERS_KEY = 'kiyo_demo_orders_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(isSupabaseConfigured);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage failure
    }
    return DEFAULT_SETTINGS;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [demoOrders, setDemoOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(DEMO_ORDERS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      try {
        const localSaved = localStorage.getItem(DEMO_PRODUCTS_KEY);
        if (localSaved) {
          const parsed = JSON.parse(localSaved) as Product[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
            return;
          }
        }
      } catch {
        // fallback to DEMO_PRODUCTS
      }
      setProducts(DEMO_PRODUCTS);
      setLoadingProducts(false);
      return;
    }

    setLoadingProducts(true);
    try {
      const [{ data: dbProducts, error: prodErr }, { data: dbSettings }] = await Promise.all([
        supabase
          .from('products')
          .select('*, inventory(stock_quantity, low_stock_threshold), product_images(image_url, display_order)')
          .order('created_at', { ascending: true }),
        supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
      ]);

      if (!prodErr && dbProducts && dbProducts.length > 0) {
        const mapped: Product[] = dbProducts.map((row: any) => {
          const inv = Array.isArray(row.inventory) ? row.inventory[0] : row.inventory;
          const gallery = Array.isArray(row.product_images)
            ? [...row.product_images]
                .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
                .map((img: any) => img.image_url)
            : [];
          const primary = row.primary_image || gallery[0] || '/images/products/kiyo-ss-001.jpg';
          const allImages = gallery.includes(primary) ? gallery : [primary, ...gallery];

          return {
            id: row.id,
            productCode: row.product_code,
            name: row.name,
            slug: row.slug,
            category: row.category_name,
            fabric: row.fabric,
            price: Number(row.price_inr),
            sizes: Array.isArray(row.sizes) ? row.sizes : ['Free Size'],
            colors: Array.isArray(row.colors)
              ? row.colors
              : [{ name: 'Burgundy', hex: '#713B43' }],
            description: row.description || '',
            image: primary,
            images: allImages,
            stock: inv?.stock_quantity ?? 0,
            lowStockThreshold: inv?.low_stock_threshold ?? 5,
            isTrending: Boolean(row.is_trending),
            isNewArrival: Boolean(row.is_new_arrival),
            isBestSeller: Boolean(row.is_best_seller),
            isActive: Boolean(row.is_active),
            createdAt: row.created_at,
          };
        });
        setProducts(mapped);
      } else {
        setProducts(DEMO_PRODUCTS);
      }

      if (dbSettings) {
        setSiteSettings((prev) => ({
          ...prev,
          heroEyebrow: dbSettings.hero_eyebrow ?? prev.heroEyebrow,
          heroTitle: dbSettings.hero_title ?? prev.heroTitle,
          heroTagline: dbSettings.hero_tagline ?? prev.heroTagline,
          heroSubtitle: dbSettings.hero_subtitle ?? prev.heroSubtitle,
          heroVideoUrl: dbSettings.hero_video_url ?? prev.heroVideoUrl,
          announcementText: dbSettings.announcement_text ?? prev.announcementText,
          whatsappNumber: dbSettings.whatsapp_number ?? prev.whatsappNumber,
          contactEmail: dbSettings.contact_email ?? prev.contactEmail,
          contactPhone: dbSettings.contact_phone ?? prev.contactPhone,
          boutiqueAddress: dbSettings.boutique_address ?? prev.boutiqueAddress,
          instagramUrl: dbSettings.instagram_url ?? prev.instagramUrl,
          shippingFeeInr: dbSettings.shipping_fee_inr ?? prev.shippingFeeInr,
          freeShippingThresholdInr:
            dbSettings.free_shipping_threshold_inr ?? prev.freeShippingThresholdInr,
        }));
      }
    } catch {
      setProducts(DEMO_PRODUCTS);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const upsertLocalProduct = useCallback((product: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id || p.productCode === product.productCode);
      const next = exists
        ? prev.map((p) => (p.id === product.id || p.productCode === product.productCode ? product : p))
        : [product, ...prev];
      try {
        localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const deleteLocalProduct = useCallback((productId: string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== productId);
      try {
        localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateSiteSettings = useCallback(
    async (next: Partial<SiteSettings>) => {
      const merged = { ...siteSettings, ...next };
      setSiteSettings(merged);
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.from('site_settings').upsert({
          id: 'main',
          hero_eyebrow: merged.heroEyebrow,
          hero_title: merged.heroTitle,
          hero_tagline: merged.heroTagline,
          hero_subtitle: merged.heroSubtitle,
          hero_video_url: merged.heroVideoUrl,
          announcement_text: merged.announcementText,
          whatsapp_number: merged.whatsappNumber,
          contact_email: merged.contactEmail,
          contact_phone: merged.contactPhone,
          boutique_address: merged.boutiqueAddress,
          instagram_url: merged.instagramUrl,
          shipping_fee_inr: merged.shippingFeeInr,
          free_shipping_threshold_inr: merged.freeShippingThresholdInr,
        });
      }
    },
    [siteSettings]
  );

  const saveDemoOrder = useCallback((order: OrderRecord) => {
    setDemoOrders((prev) => {
      const next = [order, ...prev];
      try {
        localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    // Decrement local demo stock so overselling protection can be verified immediately
    setProducts((prev) => {
      const next = prev.map((prod) => {
        const orderedQty = order.items
          .filter((i) => i.productCode === prod.productCode)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (orderedQty > 0) {
          return { ...prod, stock: Math.max(0, prod.stock - orderedQty) };
        }
        return prod;
      });
      try {
        localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateDemoOrderStatus = useCallback((orderId: string, status: OrderRecord['orderStatus']) => {
    setDemoOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              orderStatus: status,
              statusHistory: [
                ...o.statusHistory,
                { status, timestamp: new Date().toISOString(), note: `Updated to ${status}` },
              ],
            }
          : o
      );
      try {
        localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <StoreContext.Provider
      value={{
        products,
        loadingProducts,
        siteSettings,
        isDemoMode: !isSupabaseConfigured,
        toasts,
        addToast,
        dismissToast,
        refreshCatalog,
        upsertLocalProduct,
        deleteLocalProduct,
        updateSiteSettings,
        demoOrders,
        saveDemoOrder,
        updateDemoOrderStatus,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
