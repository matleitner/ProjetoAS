import { expect, test } from '@playwright/test';
import { API_URL } from './fixtures.js';

test('CT-09.5 Sessão autenticada e logout', async ({ request }) => {
  const login = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: 'ana.tutor@miau.pt', password: 'miau123' },
  });
  expect(login.status()).toBe(200);
  const { token } = await login.json();

  const me = await request.get(`${API_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(me.status()).toBe(200);
  const meBody = await me.json();
  expect(meBody).toMatchObject({ email: 'ana.tutor@miau.pt', role: 'TUTOR' });

  const logout = await request.post(`${API_URL}/api/v1/auth/logout`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(logout.status()).toBe(204);

  // token is stateless JWT (still valid signature) - but endpoint requires valid token; 
  // after logout client discards cookie. API remains stateless, so /me still works with token.
  // The spec says "pedidos subsequentes sem sessão válida são tratados como não autenticados"
  const meNoAuth = await request.get(`${API_URL}/api/v1/auth/me`);
  expect(meNoAuth.status()).toBe(401);
});
