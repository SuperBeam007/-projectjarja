import { Elysia } from 'elysia';

// Week 7 Act 2: demo auth "ระบบเข้าคอนเสิร์ต"
// ข้อมูลทุกจุดต้องตรงกับ docs/microservices/week7-auth-plan.md
// และ docs/contracts/week7-auth-demo.v1.md (สถานะ PROPOSED)

type Role = 'buyer' | 'admin';
type DemoUser = { id: string; role: Role };

// session จำลองสำหรับฝึก (เก็บใน Map) เดาง่าย ห้ามใช้กับผู้ใช้จริง
const sessions = new Map<string, DemoUser>([
  ['week7-test-buyer', { id: 'buyer-01', role: 'buyer' }],
  ['week7-test-admin', { id: 'admin-01', role: 'admin' }],
]);

const products = [
  { id: 'p-001', name: 'แก้วเซรามิก' },
  { id: 'p-002', name: 'สมุดโน้ตปกผ้า' },
];

const unauthenticated = () =>
  Response.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });

const forbidden = () =>
  Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });

export const authDemoRoutes = new Elysia({ prefix: '/api/v1/week7/demo' })
  // derive(): อ่าน cookie แล้วสร้าง currentUser ให้ request นี้
  // ไม่อ่าน role จาก query หรือ body เด็ดขาด
  .derive(({ cookie }) => {
    const sessionId = cookie.demo_session?.value;
    const currentUser: DemoUser | null =
      typeof sessionId === 'string' ? (sessions.get(sessionId) ?? null) : null;
    return { currentUser };
  })
  // GET /resources : ต้องมีตัวตน (buyer หรือ admin)
  .get('/resources', ({ currentUser }) => {
    if (!currentUser) return unauthenticated(); // 401
    return { items: products }; // 200
  })
  // GET /admin/audit : ตรวจตัวตนก่อน แล้วค่อยตรวจ role
  .get('/admin/audit', ({ currentUser }) => {
    if (!currentUser) return unauthenticated(); // 401
    if (currentUser.role !== 'admin') return forbidden(); // 403
    return { allowed: true }; // 200
  });
