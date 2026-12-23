import { Elysia } from 'elysia';

type Role = 'buyer' | 'admin';
type DemoUser = { id: string; role: Role };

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

  .derive(({ cookie }) => {
    const sessionId = cookie.demo_session?.value;
    const currentUser: DemoUser | null =
      typeof sessionId === 'string' ? (sessions.get(sessionId) ?? null) : null;
    return { currentUser };
  })
  
  
  .get('/resources', ({ currentUser }) => {
    if (!currentUser) return unauthenticated(); // 401
    return { items: products }; // 200
  })
  
  .get('/admin/audit', ({ currentUser }) => {
    if (!currentUser) return unauthenticated(); // 401
    if (currentUser.role !== 'admin') return forbidden(); // 403
    return { allowed: true }; // 200
  });
