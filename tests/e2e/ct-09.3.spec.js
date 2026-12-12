import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL } from './fixtures.js';

test('CT-09.3 Login bem-sucedido', async ({ page, request }) => {
  const res = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: 'ana.tutor@miau.pt', password: 'miau123' },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.token).toBeTruthy();
  expect(body.user).toMatchObject({
    nome: 'Tutor Ana',
    email: 'ana.tutor@miau.pt',
    role: 'TUTOR',
  });

  await page.goto(`${WEB_URL}/login`);
  await page.getByLabel('Email').fill('ana.tutor@miau.pt');
  await page.getByLabel('Password').fill('miau123');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Luna' })).toBeVisible();
});
