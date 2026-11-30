import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Order } from '../orders/order.entity';

export type PaymentStatus = 'created' | 'paid' | 'expired';

@Entity('payments')
@Check(`"amount_cents" > 0`)
export class Payment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id', type: 'int' })
  orderId: number;

  @Column({ type: 'varchar' })
  provider: string;

  @Column({ name: 'external_id', type: 'varchar' })
  externalId: string;

  @Column({ name: 'amount_cents', type: 'int' })
  amountCents: number;

  @Column({ type: 'varchar', default: 'created' })
  status: PaymentStatus;

  @Column({ name: 'checkout_url', type: 'varchar', nullable: true })
  checkoutUrl: string | null;

  @Column({ name: 'raw_response', type: 'jsonb', nullable: true })
  rawResponse: unknown;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;
}
