import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('products')
@Check('"price_cents" > 0')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column({ name: 'price_cents', type: 'int' })
  priceCents: number;
}
