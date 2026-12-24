# Week 8 — บันทึกผลตรวจ service คำสั่งซื้อ

ชื่อเล่น: บีม  เลขที่: 41

## สภาพแวดล้อม

- วันที่ตรวจ: 24 ธันวาคม 2026
- branch: `week8-microservice` (แตกต่อจาก `week7-microservice`)
- ระบบ: WSL, Bun 1.4.2, SQLite
- test ใช้ฐานข้อมูล in-memory และข้อมูลจำลอง (`pen-01` ราคา 12,900 สตางค์)

## คำสั่งและผลจริง

| คำสั่ง (รันใน microservices/) | ผลจริง |
|---|---|
| `bun run db:generate` | ได้ `drizzle/0003_optimal_tana_nile.sql` |
| `DATABASE_PATH=./data/week8-orders-fresh.sqlite bun run db:migrate` | `Database migrations applied.` |
| `bun test test/orders.test.ts` | 14 pass, 0 fail, 36 expect() calls |
| `bun run check` | eslint และ tsc ไม่มี error; 37 pass, 0 fail, 74 expect() calls, 6 ไฟล์ |

## กรณีตรวจ

| # | กรณี | ผลที่คาด | ผลจริง |
|---|---|---|---|
| 1 | สั่ง 2 ชิ้น แล้วร้านเปลี่ยนชื่อและราคา | `created`; order เดิมเก็บชื่อและราคา 12,900 | ผ่าน |
| 2 | จำนวน 0 | `invalid_input`, ไม่มี row ใหม่ | ผ่าน |
| 3 | จำนวน 1 และ 5 | `created` | ผ่าน |
| 4 | จำนวน 6, -1, 1.5 | `invalid_input`, ไม่มี row ใหม่ | ผ่าน |
| 5 | ไม่พบสินค้า | `product_not_found`, ไม่มี row ใหม่ | ผ่าน |
| 6 | client ส่ง priceCents = 1 | บันทึกราคา 12,900 | ผ่าน |
| 7 | เจ้าของยกเลิก pending | `cancelled` | ผ่าน |
| 8 | คนอื่นยกเลิก | `order_not_found`, สถานะยังเป็น pending | ผ่าน |
| 9 | ยกเลิก order ที่ confirmed | `invalid_transition`, สถานะไม่เปลี่ยน | ผ่าน |
| 10 | ยกเลิก order ที่ cancelled | `invalid_transition`, สถานะไม่เปลี่ยน | ผ่าน |
| 11 | บันทึกรายการสินค้าไม่สำเร็จ | error, rollback, ไม่มี order ค้าง | ผ่าน |

## คำอธิบาย

- **ราคาและชื่อ:** อ่านจากตาราง `products` แล้วเก็บเป็น snapshot ใน `order_items` เพื่อให้คำสั่งซื้อเดิมไม่เปลี่ยนตามร้าน
- **transaction:** ครอบการบันทึก `orders` และ `order_items` ตรวจ rollback ด้วย test กรณีที่ 11
- **เจ้าของและสถานะ:** ยกเลิกได้เฉพาะเจ้าของ และเฉพาะสถานะ `pending`
- **ทำไมซ่อนปุ่มบน Web ไม่พอ:** ผู้ใช้ส่งคำขอพร้อม orderId ของคนอื่นได้โดยตรง service จึงต้องตรวจเจ้าของเอง

## ปัญหาที่พบ

| ปัญหา | สาเหตุ | วิธีแก้ | ผล |
|---|---|---|---|
| เริ่มทำ Week 8 ก่อน Week 7 เสร็จ | ไม่ได้ดูลำดับงาน | ย้ายไฟล์ Week 8 ไปสำรอง ทำ Week 7 ให้เสร็จ แล้วแตก branch ใหม่ | แก้แล้ว |
| ไฟล์เอกสารใน docs/microservices หายจากโฟลเดอร์ (git แสดง D) | ไฟล์ถูกลบหรือย้ายออกหลัง commit | กู้คืนด้วย `git restore` | แก้แล้ว |
| `db:generate` แจ้งว่าไม่มีการเปลี่ยนแปลง | `schema.ts` ยังไม่มีตาราง orders และ order_items เพราะ copy ไฟล์ไม่สำเร็จ | ดาวน์โหลดไฟล์แล้ว copy ใหม่ จากนั้น generate อีกครั้ง | ได้ migration 0003 |

## ข้อจำกัด

- ตรวจเฉพาะ service และฐานข้อมูล ยังไม่ยืนยัน API หรือ login จริง
- actor ใน test เป็นค่าจำลอง
- ไม่รวมการชำระเงิน การจองสินค้า และอีเมล

## การใช้ AI

ใช้ AI ช่วยเขียนกฎและกรณีทดสอบ (Act 1), เขียน schema, service, test และจัดบันทึกผล

## ผลตรวจรายบุคคลและ feedback

- กรณีที่อธิบาย:
- คำถามที่ตอบได้:
- feedback:
