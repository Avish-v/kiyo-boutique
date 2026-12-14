import type { ShippingAddress } from '../types';

export function validateShippingForm(addr: ShippingAddress): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!addr.fullName.trim() || addr.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  const cleanMobile = addr.mobile.replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(cleanMobile.slice(-10)) || cleanMobile.length < 10) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!addr.houseAddress.trim()) {
    errors.houseAddress = 'Enter flat, house no., or building name.';
  }
  if (!addr.street.trim()) {
    errors.street = 'Enter street, area, or locality.';
  }
  if (!addr.city.trim()) {
    errors.city = 'Enter city or district.';
  }
  if (!addr.state.trim()) {
    errors.state = 'Select your state.';
  }
  if (!/^\d{6}$/.test(addr.pinCode.trim())) {
    errors.pinCode = 'Enter a valid 6-digit PIN code.';
  }
  return errors;
}

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return `${file.name}: Only JPG, PNG, and WebP images are supported.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name}: Image must be 5 MB or smaller.`;
  }
  return null;
}

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];
