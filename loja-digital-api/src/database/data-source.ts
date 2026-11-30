import { DataSource } from 'typeorm';
import { Order } from '../orders/order.entity';
import { Payment } from '../payments/payment.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { InitialSchema1700000000000 } from './migrations/1700000000000-InitialSchema';
import { CreatePayments1710000000000 } from './migrations/1710000000000-CreatePayments';

export const dataSourceOptions = {
  type: 'postgres' as const,
  entities: [User, Product, Order, Payment],
  migrations: [InitialSchema1700000000000, CreatePayments1710000000000],
  synchronize: false,
};

export default new DataSource({
  ...dataSourceOptions,
  url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/loja',
});
