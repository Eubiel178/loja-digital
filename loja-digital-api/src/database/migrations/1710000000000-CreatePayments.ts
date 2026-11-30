import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePayments1710000000000 implements MigrationInterface {
  name = 'CreatePayments1710000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE "payments" (
      "id" SERIAL PRIMARY KEY,
      "order_id" integer NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
      "provider" varchar NOT NULL,
      "external_id" varchar NOT NULL,
      "amount_cents" integer NOT NULL CHECK ("amount_cents" > 0),
      "status" varchar NOT NULL DEFAULT 'created',
      "checkout_url" varchar,
      "raw_response" jsonb,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "paid_at" timestamptz
    )`);
    await q.query(`CREATE UNIQUE INDEX "idx_payments_external_id" ON "payments"("external_id")`);
    await q.query(`CREATE INDEX "idx_payments_order_id" ON "payments"("order_id")`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "payments"`);
  }
}
