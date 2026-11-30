export type OrderStatus = 'pending' | 'paid';
export type Order = {
  id: number;
  productId: number;
  productName: string;
  priceCents: number;
  status: OrderStatus;
  createdAt: string;
};
