import { cookies } from 'next/headers';
import type { Order, Product, User } from '@/types';
import { API_URL } from './env';

type FetchResult<T> = { ok: true; data: T } | { ok: false };

// Server-only (uses next/headers). Distinguishes a failed request (network error or
// non-2xx) from one that succeeded, so a caller can show feedback instead of silently
// treating "couldn't check" the same as "nothing to show".
async function fetchResult<T>(path: string, auth = false): Promise<FetchResult<T>> {
  try {
    const init: RequestInit & { next?: { revalidate: number } } = auth
      ? { headers: { cookie: (await cookies()).toString() }, cache: 'no-store' }
      : { next: { revalidate: 60 } };
    const res = await fetch(`${API_URL}/api${path}`, init);
    return res.ok ? { ok: true, data: (await res.json()) as T } : { ok: false };
  } catch {
    return { ok: false };
  }
}

// Returns null on any failure (API offline, 401, 404).
async function get<T>(path: string, auth = false): Promise<T | null> {
  const result = await fetchResult<T>(path, auth);
  return result.ok ? result.data : null;
}

export const getProducts = () => get<Product[]>('/products');
export const getProduct = (id: string) => get<Product>(`/products/${encodeURIComponent(id)}`);
export const getOrders = () => get<Order[]>('/orders', true);
export const getCurrentUser = () => get<User>('/auth/me', true);
export const getOrderPayment = (id: string) =>
  get<{ status: string; checkoutUrl: string | null }>(`/orders/${encodeURIComponent(id)}/payment`, true);
export const getOrderPaymentResult = (id: string) =>
  fetchResult<{ status: string; checkoutUrl: string | null }>(`/orders/${encodeURIComponent(id)}/payment`, true);
