import { eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import * as schema from "./db/schema";

type Db = BunSQLiteDatabase<typeof schema>;

export function createOrder(
  db: Db,
  actorId: string,
  input: { productId: string; quantity: number },
) {
  const { productId, quantity } = input;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
    return { result: "invalid_input" as const };
  }

  return db.transaction((tx) => {
    const product = tx
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, productId))
      .get();

    if (!product) {
      return { result: "product_not_found" as const };
    }

    const orderId = crypto.randomUUID();
    tx.insert(schema.orders)
      .values({ id: orderId, ownerId: actorId, status: "pending", createdAt: new Date() })
      .run();

    tx.insert(schema.orderItems)
      .values({
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceSatang,
        quantity,
      })
      .run();

    return { result: "created" as const, orderId };
  });
}

export function cancelOrder(db: Db, actorId: string, orderId: string) {
  return db.transaction((tx) => {
    const order = tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();

    if (!order || order.ownerId !== actorId) {
      return { result: "order_not_found" as const };
    }
    if (order.status !== "pending") {
      return { result: "invalid_transition" as const };
    }

    tx.update(schema.orders)
      .set({ status: "cancelled" })
      .where(eq(schema.orders.id, orderId))
      .run();
    return { result: "cancelled" as const };
  });
}
