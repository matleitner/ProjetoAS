import { expect, test } from '@playwright/test';
import { API_URL } from './fixtures.js';

test('CT-09.4 Login recusado por credenciais inválidas', async ({ request }) => {
  const wrongPw = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: 'ana.tutor@miau.pt', password: 'errada' },
  });
  expect(wrongPw.status()).toBe(401);
  const body1 = await wrongPw.json();
  expect(body1.message).toMatch(/credenciais inválidas/i);

  const wrongEmail = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: 'nao.existe@miau.pt', password: 'miau123' },
  });
  expect(wrongEmail.status()).toBe(401);
  const body2 = await wrongEmail.json();
  expect(body2.message).toMatch(/credenciais inválidas/i);
});
