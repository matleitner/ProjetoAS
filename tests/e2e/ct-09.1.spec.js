import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL } from './fixtures.js';

test('CT-09.1 Registo de tutor bem-sucedido', async ({ page, request }) => {
  const email = `novo.tutor.${Date.now()}@miau.pt`;
  const payload = { nome: 'Tutor Novo', email, password: 'segredo123', contacto: '+351910000099' };

  const res = await request.post(`${API_URL}/api/v1/auth/register`, { data: payload });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.token).toBeTruthy();
  expect(body.user).toMatchObject({ nome: 'Tutor Novo', email, role: 'TUTOR' });
  expect(body.user.id).toBeTruthy();

  const me = await request.get(`${API_URL}/api/v1/auth/me`, { headers: { Authorization: `Bearer ${body.token}` } });
  expect(me.status()).toBe(200);
  const meBody = await me.json();
  expect(meBody).toMatchObject({ email, role: 'TUTOR', nome: 'Tutor Novo' });

  await page.context().addCookies([{ name: 'miau_token', value: body.token, url: WEB_URL }]);
  await page.goto(WEB_URL);
  await expect(page.getByRole('heading', { name: 'MIAU — Área de animais' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sem animais associados' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registar animal' })).toBeVisible();
});
