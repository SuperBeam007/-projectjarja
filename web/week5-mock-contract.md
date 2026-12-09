# Web Week 5 mock — web-week5-catalog.mock.v1

- Owner: Web Development
- Source file: web/static/week5/catalog.json
- URL ใน dev server: GET /week5/catalog.json
- Fields:
  - `id` (string): รหัสสินค้าแต่ละรายการ
  - `name` (string): ชื่อสินค้า เช่น ดินสอสี หรือ พู่กัน
  - `unitPriceSatang` (integer): ราคาต่อหน่วยในหน่วยสตางค์
- Success: JSON array ของรายการสินค้า โดยแต่ละรายการมี `id`, `name` และ `unitPriceSatang`
- Empty: JSON array ว่าง (`[]`)
- HTTP error: `response.ok` เป็น `false` เช่น 404 เมื่อไม่พบไฟล์
- Network error: ไม่มี HTTP response เช่น ไม่สามารถเชื่อมต่อ Web dev server ได้
- สถานะ: ข้อมูลจำลองที่ฝั่ง Web จัดเตรียมไว้สำหรับฝึก ยังไม่ได้ยืนยันเป็น Microservice API contract
- ข้อจำกัด: Type assertion เช่น `as CatalogItem[]` ไม่ได้ตรวจสอบรูปร่างหรือชนิดข้อมูล JSON จริงขณะโปรแกรมทำงาน ต้องตรวจเทียบ fixture กับ TypeScript type ด้วยตนเอง