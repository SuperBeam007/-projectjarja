# Week 7 — แผนออกแบบ Auth Demo (Act 1)

> แนวคิดของแผนนี้: **"ระบบเข้าคอนเสิร์ต"** 🎫
> API เหมือนสถานที่จัดคอนเสิร์ต ผู้ใช้ถือ "บัตร" (session cookie) มาที่ประตู
> เจ้าหน้าที่ประตู (`derive()`) ดูบัตรแล้วบอกว่าคุณคือใคร ส่วน route แต่ละจุดเป็น "โซน" ที่เช็กสิทธิ์อีกชั้น

## 1. ตัวละครในระบบ

| ตัวละคร | ในโลกคอนเสิร์ต | ใน demo | Session ID (ค่าทดสอบ) | User ID | Role |
|---|---|---|---|---|---|
| คนไม่มีบัตร | ยืนหน้าประตู มือเปล่า | ไม่มี cookie | – | – | – |
| คนถือบัตรปลอม | บัตรที่ระบบไม่รู้จัก | cookie ค่าไม่รู้จัก | `unknown` | – | – |
| Buyer | ผู้ชมบัตรทั่วไป | ผู้ซื้อสินค้า | `week7-test-buyer` | `buyer-01` | `buyer` |
| Admin | ทีมงานหลังเวที | ผู้ดูแลระบบ | `week7-test-admin` | `admin-01` | `admin` |

> ⚠️ session ID ข้างบนเป็นค่าสำหรับฝึก เดาง่าย **ห้ามใช้กับผู้ใช้จริง**

## 2. สอง endpoint และโซนของมัน

| Endpoint | โซน | ต้องมีตัวตน | ต้องเป็น role |
|---|---|---|---|
| `GET /api/v1/week7/demo/resources` | 🟢 โซนทั่วไป (ดูรายการสินค้า) | ใช่ | buyer หรือ admin |
| `GET /api/v1/week7/demo/admin/audit` | 🔴 โซนหลังเวที (ข้อมูลตรวจสอบ) | ใช่ | admin เท่านั้น |

## 3. ตารางผลตอบกลับ (ครบ 4 กรณี session × 2 endpoint)

### 3.1 `GET /resources`

| ผู้ส่งคำขอ | Cookie | Status | Body ที่คาด |
|---|---|---|---|
| ไม่มี session | ไม่มี | **401** | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | `demo_session=unknown` | **401** | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer | `demo_session=week7-test-buyer` | **200** | `{"items":[{"id":"p-001","name":"แก้วเซรามิก"},{"id":"p-002","name":"สมุดโน้ตปกผ้า"}]}` |
| admin | `demo_session=week7-test-admin` | **200** | `{"items":[ ...ชุดเดียวกับ buyer... ]}` |

### 3.2 `GET /admin/audit`

| ผู้ส่งคำขอ | Cookie | Status | Body ที่คาด |
|---|---|---|---|
| ไม่มี session | ไม่มี | **401** | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | `demo_session=unknown` | **401** | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer | `demo_session=week7-test-buyer` | **403** | `{"error":{"code":"FORBIDDEN"}}` |
| admin | `demo_session=week7-test-admin` | **200** | `{"allowed":true}` |

## 4. ลำดับการตัดสินใจ (ที่ประตู → ที่โซน)

```
คำขอเข้ามา
  └─ derive(): อ่าน cookie demo_session → ค้นใน session store
        ├─ ไม่พบ ........................ currentUser = null
        └─ พบ ........................... currentUser = { id, role }
  └─ route:
        1) currentUser เป็น null?  ──► 401 UNAUTHENTICATED   (ถามก่อนว่า "คุณคือใคร")
        2) (เฉพาะ admin/audit) role ≠ admin? ──► 403 FORBIDDEN  (ถามต่อว่า "คุณเข้าโซนนี้ได้ไหม")
        3) ผ่านทั้งหมด ──► 200
```

กฎเหล็ก: **เช็กตัวตนก่อนเช็ก role เสมอ** เพราะถ้ายังไม่รู้ว่าเป็นใคร ก็ยังไม่มี role ให้เช็ก

## 5. ข้อมูลที่ห้ามคืน (Do-not-return list)

- ❌ ข้อมูล admin audit ใด ๆ ให้ buyer / คนไม่มี session (แม้แต่ใน error body)
- ❌ ค่า session ID ของผู้ใช้คนอื่น หรือรายชื่อ session ทั้งหมดใน store
- ❌ role หรือ user ID ของผู้ใช้คนอื่น
- ❌ stack trace / ข้อความ error ภายในระบบ
- ❌ คำใบ้ว่า session "เกือบถูก" เช่น "session นี้หมดอายุ" vs "ไม่เคยมี" (ตอบ 401 แบบเดียวกันทุกกรณี)
- ❌ ไม่เชื่อ `role` จาก query string / request body เช่น `?role=admin` ให้ถือว่าไม่มีผล

## 6. Test cases ที่จะเขียนใน Act 3 (4 tests / 5 ผลตอบกลับ)

1. ไม่มี cookie และ session ไม่รู้จัก → `resources` ได้ 401 + `UNAUTHENTICATED`
2. buyer → `resources` ได้ 200 + รายการสินค้า
3. buyer → `admin/audit` ได้ 403 + `FORBIDDEN` และ body ไม่มี `allowed`
4. admin → `admin/audit` ได้ 200 + `{"allowed":true}`

## 7. ขอบเขตและสิ่งที่ยังไม่ได้ทำ

- ยังไม่ได้เขียนโค้ด ยังไม่ได้รันอะไร — เอกสารนี้เป็นการออกแบบก่อนลงมือ
- session เก็บใน `Map` ในหน่วยความจำ เพื่อฝึกเท่านั้น
- ยังไม่มี login, รหัสผ่าน, หมดอายุ session, หรือ ownership check
