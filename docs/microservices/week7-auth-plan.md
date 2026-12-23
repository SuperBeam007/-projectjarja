# Week 7 — แผนออกแบบ Auth Demo (Act 1)

## 1. ผู้ส่งคำขอและ session ที่ใช้ทดสอบ

| ผู้ส่งคำขอ | Cookie `demo_session` | Session ID | User ID | Role |
|---|---|---|---|---|
| ไม่มี session | ไม่มี cookie | – | – | – |
| session ไม่รู้จัก | `unknown` | `unknown` | – | – |
| buyer | `week7-test-buyer` | `week7-test-buyer` | `buyer-01` | `buyer` |
| admin | `week7-test-admin` | `week7-test-admin` | `admin-01` | `admin` |

session ID ข้างบนเป็นค่าสำหรับฝึก เดาง่าย ห้ามใช้กับผู้ใช้จริง

## 2. Endpoint

| Endpoint | คำอธิบาย | ต้องยืนยันตัวตน | role ที่เข้าได้ |
|---|---|---|---|
| `GET /api/v1/week7/demo/resources` | ดูรายการสินค้า | ใช่ | buyer, admin |
| `GET /api/v1/week7/demo/admin/audit` | ดูข้อมูลตรวจสอบการทำงาน (admin audit) | ใช่ | admin เท่านั้น |

## 3. ผลตอบกลับที่คาด

### 3.1 `GET /api/v1/week7/demo/resources`

| ผู้ส่งคำขอ | Status | Body ที่คาด |
|---|---|---|
| ไม่มี session | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer | 200 | `{"items":[{"id":"p-001","name":"แก้วเซรามิก"},{"id":"p-002","name":"สมุดโน้ตปกผ้า"}]}` |
| admin | 200 | เหมือน buyer |

### 3.2 `GET /api/v1/week7/demo/admin/audit`

| ผู้ส่งคำขอ | Status | Body ที่คาด |
|---|---|---|
| ไม่มี session | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer | 403 | `{"error":{"code":"FORBIDDEN"}}` |
| admin | 200 | `{"allowed":true}` |

## 4. ลำดับการตรวจในระบบ

1. `derive()` อ่าน cookie `demo_session` แล้วค้นใน session store
   - ไม่พบ session: `currentUser` เป็น `null`
   - พบ session: `currentUser` เป็น `{ id, role }`
2. route ตรวจ `currentUser` ก่อน ถ้าเป็น `null` ตอบ 401 `UNAUTHENTICATED`
3. เฉพาะ `admin/audit` ตรวจ role ต่อ ถ้า role ไม่ใช่ `admin` ตอบ 403 `FORBIDDEN`
4. ผ่านทุกเงื่อนไข ตอบ 200

ตรวจตัวตนก่อนตรวจ role เสมอ เพราะถ้ายังไม่รู้ว่าผู้ส่งคำขอเป็นใคร ก็ยังไม่มี role ให้ตรวจ

## 5. ข้อมูลที่ห้ามคืน

- ข้อมูล admin audit ให้ buyer หรือผู้ที่ไม่มี session (รวมถึงใน error body)
- session ID ของผู้ใช้คนอื่น หรือรายการ session ทั้งหมด
- role หรือ user ID ของผู้ใช้คนอื่น
- stack trace หรือข้อความ error ภายในระบบ
- คำใบ้ที่แยกว่า session หมดอายุหรือไม่เคยมี (ตอบ 401 แบบเดียวกันทุกกรณี)
- ไม่เชื่อ role จาก query string หรือ request body เช่น `?role=admin` ให้ถือว่าไม่มีผล

## 6. Test cases ที่จะเขียนใน Act 3 (4 tests / 5 ผลตอบกลับ)

1. ไม่มี cookie และ session ไม่รู้จัก: `resources` ได้ 401 + `UNAUTHENTICATED`
2. buyer: `resources` ได้ 200 + รายการสินค้า
3. buyer: `admin/audit` ได้ 403 + `FORBIDDEN` และ body ไม่มี `allowed`
4. admin: `admin/audit` ได้ 200 + `{"allowed":true}`

## 7. ขอบเขต

- session เก็บใน `Map` ในหน่วยความจำ เพื่อฝึกเท่านั้น
- ยังไม่มี login, รหัสผ่าน, session หมดอายุ หรือ ownership check
