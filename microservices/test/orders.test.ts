import { afterEach, beforeEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "../src/db/schema";
import { cancelOrder, createOrder } from "../src/orders";

let sqlite: Database;
let db: ReturnType<typeof makeDb>;

function makeDb(client: Database) {
  return drizzle(client, { schema });
}

beforeEach(() => {
  sqlite = new Database(":memory:");
  sqlite.run("PRAGMA foreign_keys = ON;");
  db = makeDb(sqlite);
  migrate(db, { migrationsFolder: "./drizzle" });
  db.insert(schema.products)
    .values({ id: "pen-01", code: "PEN-01", name: "ปากกา", priceSatang: 12900, createdAt: new Date() })
    .run();
});

afterEach(() => sqlite.close());

const allOrders = () => db.select().from(schema.orders).all();
const allItems = () => db.select().from(schema.orderItems).all();

function newOrder(quantity = 2) {
  const outcome = createOrder(db, "actor-a", { productId: "pen-01", quantity });
  if (outcome.result !== "created") throw new Error(outcome.result);
  return outcome.orderId;
}

function setStatus(orderId: string, status: "confirmed" | "cancelled") {
  db.update(schema.orders).set({ status }).where(eq(schema.orders.id, orderId)).run();
}

test("1: สร้างสำเร็จ และราคาเดิมไม่เปลี่ยน", () => {
  newOrder(2);
  db.update(schema.products)
    .set({ name: "ปากกาใหม่", priceSatang: 14900 })
    .where(eq(schema.products.id, "pen-01"))
    .run();

  expect(allOrders()[0]).toMatchObject({ ownerId: "actor-a", status: "pending" });
  const item = allItems()[0]!;
  expect(item).toMatchObject({ productNameSnapshot: "ปากกา", unitPriceCents: 12900, quantity: 2 });
  expect(item.unitPriceCents * item.quantity).toBe(25800);
});

test.each([1, 5])("3: จำนวน %p สร้างได้", (quantity) => {
  newOrder(quantity);
  expect(allOrders().length).toBe(1);
  expect(allItems().length).toBe(1);
});

test.each([0, 6, -1, 1.5])("2,4: จำนวน %p ถูกปฏิเสธ", (quantity) => {
  const outcome = createOrder(db, "actor-a", { productId: "pen-01", quantity });
  expect(outcome.result).toBe("invalid_input");
  expect(allOrders().length).toBe(0);
  expect(allItems().length).toBe(0);
});

test("5: ไม่พบสินค้า", () => {
  const outcome = createOrder(db, "actor-a", { productId: "pen-99", quantity: 1 });
  expect(outcome.result).toBe("product_not_found");
  expect(allOrders().length).toBe(0);
  expect(allItems().length).toBe(0);
});

test("6: ไม่ใช้ราคาที่ client ส่งมา", () => {
  const input = { productId: "pen-01", quantity: 1, priceCents: 1 };
  expect(createOrder(db, "actor-a", input).result).toBe("created");
  expect(allItems()[0]?.unitPriceCents).toBe(12900);
});

test("7: เจ้าของยกเลิก pending ได้", () => {
  const orderId = newOrder();
  const itemsBefore = allItems();
  expect(cancelOrder(db, "actor-a", orderId).result).toBe("cancelled");
  expect(allOrders()[0]).toMatchObject({ ownerId: "actor-a", status: "cancelled" });
  expect(allItems()).toEqual(itemsBefore);
});

test("8: คนอื่นยกเลิกไม่ได้", () => {
  const orderId = newOrder();
  expect(cancelOrder(db, "actor-b", orderId).result).toBe("order_not_found");
  expect(allOrders()[0]?.status).toBe("pending");
});

test.each(["confirmed", "cancelled"] as const)("9,10: สถานะ %s ยกเลิกไม่ได้", (status) => {
  const orderId = newOrder();
  setStatus(orderId, status);
  expect(cancelOrder(db, "actor-a", orderId).result).toBe("invalid_transition");
  expect(allOrders()[0]?.status).toBe(status);
});

test("11: บันทึกรายการไม่สำเร็จ ต้อง rollback", () => {
  sqlite.run(`CREATE TRIGGER fail_item BEFORE INSERT ON order_items
    BEGIN SELECT RAISE(ABORT, 'forced item failure'); END;`);

  expect(() => createOrder(db, "actor-a", { productId: "pen-01", quantity: 1 }))
    .toThrow(/forced item failure/);
  expect(allOrders().length).toBe(0);
  expect(allItems().length).toBe(0);
});
