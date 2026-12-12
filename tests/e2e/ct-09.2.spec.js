import { expect, test } from '@playwright/test';
import { API_URL } from './fixtures.js';

test('CT-09.2 Registo recusado por dados inválidos/duplicados', async ({ request }) => {
  const email = `dup.${Date.now()}@miau.pt`;
  const ok = await request.post(`${API_URL}/api/v1/auth/register`, {
    data: { nome: 'Tutor Dup', email, password: 'segredo123' },
  });
  expect(ok.status()).toBe(201);

  const dup = await request.post(`${API_URL}/api/v1/auth/register`, {
    data: { nome: 'Tutor Dup 2', email, password: 'segredo123' },
  });
  expect(dup.status()).toBe(409);
  const dupBody = await dup.json();
  expect(dupBody.message).toMatch(/já existe/i);

  const invalid = await request.post(`${API_URL}/api/v1/auth/register`, {
    data: { nome: '', email: 'invalido', password: '123' },
  });
  expect(invalid.status()).toBe(400);
});
