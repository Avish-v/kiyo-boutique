import type { SupabaseClient } from '@supabase/supabase-js';

export interface IncomingCartItem {
  productCode: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface IncomingShippingAddress {
  fullName: string;
  mobile: string;
  email: string;
  houseAddress: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface VerifiedOrderLine {
  productId: string;
  productCode: string;
  productName: string;
  productImage: string;
  fabric: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export function validateShippingAddress(addr: IncomingShippingAddress): string | null {
  if (!addr || typeof addr !== 'object') return 'Shipping address is required.';
  if (!addr.fullName?.trim() || addr.fullName.trim().length < 2) return 'Full name is required.';
  if (!/^[6-9]\d{9}$/.test((addr.mobile || '').replace(/\D/g, '').slice(-10))) {
    return 'Please enter a valid 10-digit Indian mobile number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr.email || '')) {
    return 'Please enter a valid email address.';
  }
  if (!addr.houseAddress?.trim()) return 'House / Flat / Building address is required.';
  if (!addr.street?.trim()) return 'Street / Locality is required.';
  if (!addr.city?.trim()) return 'City is required.';
  if (!addr.state?.trim()) return 'State is required.';
  if (!/^\d{6}$/.test((addr.pinCode || '').trim())) return 'PIN code must be 6 digits.';
  return null;
}

export async function verifyCartAgainstDatabase(
  supabase: SupabaseClient,
  items: IncomingCartItem[]
): Promise<{
  ok: true;
  verifiedItems: VerifiedOrderLine[];
  subtotalInr: number;
  shippingFeeInr: number;
  totalInr: number;
} | { ok: false; error: string; status: number }> {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: 'Your shopping bag is empty.', status: 400 };
  }

  const codes = [...new Set(items.map((i) => i.productCode))];
  const { data: dbProducts, error: prodErr } = await supabase
    .from('products')
    .select('id, product_code, name, fabric, price_inr, primary_image, is_active, inventory(stock_quantity)')
    .in('product_code', codes);

  if (prodErr) {
    return { ok: false, error: `Failed to verify catalogue: ${prodErr.message}`, status: 500 };
  }

  const { data: settings } = await supabase
    .from('site_settings')
    .select('shipping_fee_inr, free_shipping_threshold_inr')
    .eq('id', 'main')
    .maybeSingle();

  const defaultFee = settings?.shipping_fee_inr ?? 149;
  const freeThreshold = settings?.free_shipping_threshold_inr ?? 2999;

  const productMap = new Map((dbProducts || []).map((p) => [p.product_code, p]));
  const verifiedItems: VerifiedOrderLine[] = [];

  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!qty || qty <= 0) {
      return { ok: false, error: 'Invalid item quantity.', status: 400 };
    }
    const dbProd = productMap.get(item.productCode);
    if (!dbProd || !dbProd.is_active) {
      return {
        ok: false,
        error: `Product ${item.productCode} is no longer available.`,
        status: 400,
      };
    }

    const invRecord = Array.isArray(dbProd.inventory) ? dbProd.inventory[0] : dbProd.inventory;
    const stock = invRecord?.stock_quantity ?? 0;
    if (qty > stock) {
      return {
        ok: false,
        error: `Insufficient stock for ${dbProd.name}. Available: ${stock}.`,
        status: 409,
      };
    }

    const unitPrice = Number(dbProd.price_inr);
    verifiedItems.push({
      productId: dbProd.id,
      productCode: dbProd.product_code,
      productName: dbProd.name,
      productImage: dbProd.primary_image || '',
      fabric: dbProd.fabric,
      selectedSize: item.selectedSize || 'Free Size',
      selectedColor: item.selectedColor || 'Default',
      quantity: qty,
      unitPriceInr: unitPrice,
      lineTotalInr: unitPrice * qty,
    });
  }

  const subtotalInr = verifiedItems.reduce((sum, item) => sum + item.lineTotalInr, 0);
  const shippingFeeInr = subtotalInr >= freeThreshold ? 0 : defaultFee;
  const totalInr = subtotalInr + shippingFeeInr;

  return { ok: true, verifiedItems, subtotalInr, shippingFeeInr, totalInr };
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `KIYO-ORD-${y}${m}${d}-${rand}`;
}
