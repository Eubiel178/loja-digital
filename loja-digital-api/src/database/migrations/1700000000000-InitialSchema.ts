import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE "users" (
      "id" SERIAL PRIMARY KEY,
      "email" varchar NOT NULL UNIQUE,
      "password_hash" varchar NOT NULL,
      "created_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await q.query(`CREATE TABLE "products" (
      "id" SERIAL PRIMARY KEY,
      "name" varchar NOT NULL,
      "description" varchar NOT NULL,
      "price_cents" integer NOT NULL CHECK ("price_cents" > 0)
    )`);
    await q.query(`CREATE TABLE "orders" (
      "id" SERIAL PRIMARY KEY,
      "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "product_id" integer NOT NULL REFERENCES "products"("id"),
      "status" varchar NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'paid')),
      "created_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await q.query(`CREATE INDEX "idx_orders_user_id" ON "orders"("user_id")`);
    await q.query(`INSERT INTO "products" ("name", "description", "price_cents") VALUES
      ('E-book Node.js', 'Guia prático de Node.js do zero à produção.', 4990),
      ('Curso Docker', 'Curso em vídeo de Docker e Docker Compose.', 9990),
      ('Template EJS', 'Template de loja em EJS pronto para usar.', 2990)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "orders"`);
    await q.query(`DROP TABLE "products"`);
    await q.query(`DROP TABLE "users"`);
  }
}
