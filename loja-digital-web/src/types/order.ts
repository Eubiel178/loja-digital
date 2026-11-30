export type OrderStatus = 'pending' | 'paid';
export type PaymentStatus = 'created' | 'paid' | 'expired';
export type Order = {
  id: number;
  productId: number;
  productName: string;
  priceCents: number;
  status: OrderStatus;
  createdAt: string;
  payment?: { status: PaymentStatus; checkoutUrl: string | null };
};
