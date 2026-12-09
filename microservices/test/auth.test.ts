import { describe, expect, test } from 'bun:test';
import { authDemoRoutes } from '../src/auth';

// Week 7 Act 3: 4 tests ครอบคลุม 5 ผลตอบกลับ ตาม docs/contracts/week7-auth-demo.v1.md
// หมายเหตุ: ใช้ handle(Request) ทดสอบใน process ไม่ได้ยืนยันว่า server เปิด port

const BASE = 'http://localhost/api/v1/week7/demo';

const call = (path: string, sessionId?: string) =>
  authDemoRoutes.handle(
    new Request(BASE + path, {
      headers: sessionId ? { cookie: `demo_session=${sessionId}` } : {},
    }),
  );

const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED' } };

describe('week7 auth demo', () => {
  test('ไม่มี cookie และ session ไม่รู้จัก -> 401 UNAUTHENTICATED (2 ผลตอบกลับ)', async () => {
    for (const sid of [undefined, 'unknown']) {
      const res = await call('/products', sid);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual(UNAUTHENTICATED);
    }
  });

  test('buyer ดูรายการสินค้า -> 200 + รายการสินค้า', async () => {
    const res = await call('/resources', 'week7-test-buyer');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      items: [
        { id: 'p-001', name: 'แก้วเซรามิก' },
        { id: 'p-002', name: 'สมุดโน้ตปกผ้า' },
      ],
    });
  });

  test('buyer ดู admin audit -> 403 FORBIDDEN และไม่มีข้อมูล admin', async () => {
    const res = await call('/admin/audit', 'week7-test-buyer');
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({ error: { code: 'FORBIDDEN' } });
    expect(body).not.toHaveProperty('allowed');
  });

  test('admin ดู admin audit -> 200 + allowed: true', async () => {
    const res = await call('/admin/audit', 'week7-test-admin');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ allowed: true });
  });
});
