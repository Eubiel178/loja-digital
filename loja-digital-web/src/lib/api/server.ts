import { cookies } from 'next/headers';
import type { Order, Product, User } from '@/types';
import { API_URL } from './env';

// Server-only (uses next/headers). Returns null on any failure (API offline, 401, 404).
async function get<T>(path: string, auth = false): Promise<T | null> {
  try {
    const init: RequestInit & { next?: { revalidate: number } } = auth
      ? { headers: { cookie: (await cookies()).toString() }, cache: 'no-store' }
      : { next: { revalidate: 60 } };
    const res = await fetch(`${API_URL}/api${path}`, init);
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const getProducts = () => get<Product[]>('/products');
export const getProduct = (id: string) => get<Product>(`/products/${encodeURIComponent(id)}`);
export const getOrders = () => get<Order[]>('/orders', true);
export const getCurrentUser = () => get<User>('/auth/me', true);
export const getOrderPayment = (id: string) =>
  get<{ status: string; checkoutUrl: string | null }>(`/orders/${encodeURIComponent(id)}/payment`, true);
