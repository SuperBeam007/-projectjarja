import { Elysia, t } from "elysia";
import { asc, eq } from "drizzle-orm";
import { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { products as productsTable } from "./db/schema";

export type AppDb = BunSQLiteDatabase<Record<string, unknown>>;

function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current instanceof Error) {
    if (current.message.includes("UNIQUE constraint failed")) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

const priceSatang = t.Integer({ minimum: 0 });

const createBody = t.Object(
  { code: t.String(), name: t.String(), priceSatang },
  { additionalProperties: false },
);

const replaceBody = t.Object(
  { code: t.String(), name: t.String(), priceSatang, isActive: t.Boolean() },
  { additionalProperties: false },
);

const idParams = t.Object({ id: t.String() });

export const productsRoutes = (db: AppDb) =>
  new Elysia({ prefix: "/products" })
    .onError(({ code, set }) => {
      if (code === "VALIDATION") {
        set.status = 422;
        return errorBody("VALIDATION_ERROR", "ข้อมูลที่ส่งมาไม่ถูกต้อง");
      }
    })

    // Create
    .post("/", ({ body, set }) => {
        const code = body.code.trim();
        const name = body.name.trim();
        if (!code || !name) {
          set.status = 422;
          return errorBody("VALIDATION_ERROR", "code และ name ต้องไม่ว่าง");
        }

        try {
          const created = db
            .insert(productsTable)
            .values({
              id: crypto.randomUUID(),
              code,
              name,
              priceSatang: body.priceSatang,
              isActive: true,
              createdAt: new Date(),
            })
            .returning()
            .get();
          set.status = 201;
          return created;
        } catch (error) {
          if (isUniqueViolation(error)) {
            set.status = 409;
            return errorBody("DUPLICATE_CODE", "code นี้ถูกใช้แล้ว");
          }
          throw error;
        }
      },
      { body: createBody },
    )

    // Read — รายการทั้งหมด เรียงตาม code (ไม่มีข้อมูลจะได้ [])
    .get("/", () =>
      db.select().from(productsTable).orderBy(asc(productsTable.code)).all(),
    )

    // Read — ตาม id
    .get("/:id", ({ params, set }) => {
        const found = db
          .select()
          .from(productsTable)
          .where(eq(productsTable.id, params.id))
          .get();
        if (!found) {
          set.status = 404;
          return errorBody("PRODUCT_NOT_FOUND", "ไม่พบสินค้า");
        }
        return found;
      },
      { params: idParams },
    )

    // Update — แทนค่า code, name, priceSatang, isActive ทั้งสี่ field
    .put("/:id", ({ params, body, set }) => {
        const code = body.code.trim();
        const name = body.name.trim();
        if (!code || !name) {
          set.status = 422;
          return errorBody("VALIDATION_ERROR", "code และ name ต้องไม่ว่าง");
        }

        try {
          const updated = db
            .update(productsTable)
            .set({
              code,
              name,
              priceSatang: body.priceSatang,
              isActive: body.isActive,
            })
            .where(eq(productsTable.id, params.id))
            .returning()
            .get();
          if (!updated) {
            set.status = 404;
            return errorBody("PRODUCT_NOT_FOUND", "ไม่พบสินค้า");
          }
          return updated;
        } catch (error) {
          if (isUniqueViolation(error)) {
            set.status = 409;
            return errorBody("DUPLICATE_CODE", "code นี้ถูกใช้แล้ว");
          }
          throw error;
        }
      },
      { params: idParams, body: replaceBody },
    )


    // Delete — ลบแถวจริง ตอบ { id, deleted: true }
    .delete("/:code", ({ params, set }) => {
    const removed = db
      .delete(productsTable)
      .where(eq(productsTable.code, params.code))
      .returning({
        id: productsTable.id,
        code: productsTable.code,
      })
      .get();

    if (!removed) {
      set.status = 404;
      return errorBody("PRODUCT_NOT_FOUND", "ไม่พบสินค้า");
    }

    return { id: removed.id, code: removed.code, deleted: true, };
  },
  {
    params: t.Object({ code: t.String() }),
  },
);