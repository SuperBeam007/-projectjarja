# Contract: Week 7 Auth Demo — v1

**สถานะ: PROPOSED** (ข้อเสนอสำหรับ demo ใน Week 7 — ยังไม่ผ่านการตรวจรับจากผู้สอน และยังไม่ส่งให้วิชา Web ใช้งาน)

Base path: `/api/v1/week7/demo`
Auth: cookie ชื่อ `demo_session` (ค่า session ID ที่ server ค้นจาก session store)

---

## รูปแบบ error (ใช้ร่วมกันทุก endpoint)

```json
{ "error": { "code": "UNAUTHENTICATED" } }
```

| Code | HTTP | ใช้เมื่อ |
|---|---|---|
| `UNAUTHENTICATED` | 401 | ไม่มี cookie, ค่า cookie ไม่ใช่ string, หรือไม่พบ session |
| `FORBIDDEN` | 403 | รู้ตัวตนแล้ว แต่ role ไม่มีสิทธิ์ |

Error body ต้องมีเฉพาะ `error.code` ห้ามใส่ข้อมูลภายในหรือข้อมูล admin audit

---

## 1. GET `/api/v1/week7/demo/resources`

**คำอธิบาย:** ดูรายการสินค้า (ต้องมีตัวตน)

**Request**
- Header: `Cookie: demo_session=<session-id>`
- Body: ไม่มี

**Response**

| เงื่อนไข | Status | Body |
|---|---|---|
| ไม่มี cookie | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer (session รู้จัก) | 200 | `{"items":[{"id":"p-001","name":"แก้วเซรามิก"},{"id":"p-002","name":"สมุดโน้ตปกผ้า"}]}` |
| admin (session รู้จัก) | 200 | เหมือน buyer |

---

## 2. GET `/api/v1/week7/demo/admin/audit`

**คำอธิบาย:** ข้อมูลตรวจสอบการทำงาน เฉพาะ admin
(ใน demo นี้ตอบเพียง `{"allowed":true}` เพื่อสาธิตการตรวจสิทธิ์ ยังไม่ได้บันทึกหรือแสดงประวัติจริง)

**Request**
- Header: `Cookie: demo_session=<session-id>`
- Body: ไม่มี

**Response**

| เงื่อนไข | Status | Body |
|---|---|---|
| ไม่มี cookie | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| session ไม่รู้จัก | 401 | `{"error":{"code":"UNAUTHENTICATED"}}` |
| buyer (session รู้จัก) | 403 | `{"error":{"code":"FORBIDDEN"}}` |
| admin (session รู้จัก) | 200 | `{"allowed":true}` |

---

## กฎที่ผูกกับ contract นี้

1. ตรวจตัวตน (401) ก่อนตรวจ role (403) เสมอ
2. ห้ามเชื่อ `role` ที่มากับ query string หรือ request body — role ได้จาก session ฝั่ง server เท่านั้น
3. ห้ามส่งข้อมูล admin audit ให้ผู้ที่ไม่มีสิทธิ์ ทั้งใน success และ error body
4. session ID ตัวอย่าง (`week7-test-buyer`, `week7-test-admin`) เป็นค่าทดสอบ ห้ามใช้กับผู้ใช้จริง

## สถานะการยอมรับ

| รายการ | สถานะ |
|---|---|
| ผู้สอนตรวจและยอมรับ | ยังไม่ได้ตรวจ |
| ผลรันจริง (test / curl) | ผ่านตาม contract: `bun test` 4/4, `bun run check` ผ่าน, curl ได้ 401 → 200 → 403 → 200 (รายละเอียดใน `docs/microservices/act-3_บีม_41.md`) |
| ส่งให้วิชา Web ใช้งาน | ยังไม่ส่ง |
