import { expect, test } from '@playwright/test';
import { API_URL, TUTOR_ID, WEB_URL, makeToken } from './fixtures.js';

const BRUNO_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CARLA_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';
const MILO_ID = '22222222-2222-4222-8222-222222222222';

function auth(tutorId = TUTOR_ID) {
  return { Authorization: `Bearer ${makeToken(tutorId)}` };
}

test('CT-09.1 Registar animal associa ao tutor autenticado', async ({ request, page }) => {
  const payload = {
    name: 'Nina',
    species: 'Felino',
    breed: 'Siamês',
    birthDate: '2023-02-10',
    weight: 3.8,
    microchip: 'MICRO-NINA-01',
    clinicalSummary: 'Gata curiosa, sem alergias conhecidas.',
  };

  const res = await request.post(`${API_URL}/api/v1/animais`, {
    headers: { ...auth(TUTOR_ID), 'Content-Type': 'application/json' },
    data: payload,
  });
  expect(res.status()).toBe(201);
  const created = await res.json();
  expect(created.id).toBeTruthy();
  expect(created.name).toBe('Nina');
  expect(created.species).toBe('Felino');
  expect(created.breed).toBe('Siamês');
  expect(created.birthDate).toBe('2023-02-10');
  expect(created.microchip).toBe('MICRO-NINA-01');

  const listRes = await request.get(`${API_URL}/api/v1/animais`, { headers: auth(TUTOR_ID) });
  expect(listRes.status()).toBe(200);
  const animais = await listRes.json();
  expect(animais.some((a) => a.id === created.id && a.name === 'Nina')).toBe(true);

  // UI: após criar, fica selecionado o animal criado
  await page.context().addCookies([{ name: 'miau_token', value: makeToken(TUTOR_ID), url: WEB_URL }]);
  await page.goto(`/?animalId=${created.id}`);
  await expect(page.getByRole('heading', { name: 'Nina' })).toBeVisible();
  await expect(page.getByText('Siamês')).toBeVisible();
  await expect(page.getByText('MICRO-NINA-01')).toBeVisible();
});

test('CT-09.2 Editar animal do tutor autenticado', async ({ request, page }) => {
  // cria animal para editar (não mexe na Luna)
  const createRes = await request.post(`${API_URL}/api/v1/animais`, {
    headers: { ...auth(TUTOR_ID), 'Content-Type': 'application/json' },
    data: { name: 'Toby', species: 'Canino', breed: 'Beagle', birthDate: '2022-01-01', weight: 9.5, microchip: 'MICRO-TOBY', clinicalSummary: 'Inicial.' },
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();

  const updateRes = await request.put(`${API_URL}/api/v1/animais/${created.id}`, {
    headers: { ...auth(TUTOR_ID), 'Content-Type': 'application/json' },
    data: { name: 'Toby Editado', species: 'Canino', breed: 'Beagle', birthDate: '2022-01-01', weight: 10.2, microchip: 'MICRO-TOBY-2', clinicalSummary: 'Resumo atualizado.' },
  });
  expect(updateRes.status()).toBe(200);
  const updated = await updateRes.json();
  expect(updated.name).toBe('Toby Editado');
  expect(updated.weight).toBe(10.2);
  expect(updated.microchip).toBe('MICRO-TOBY-2');
  expect(updated.clinicalSummary).toBe('Resumo atualizado.');

  const detailRes = await request.get(`${API_URL}/api/v1/animais/${created.id}`, { headers: auth(TUTOR_ID) });
  expect(detailRes.status()).toBe(200);
  const detail = await detailRes.json();
  expect(detail.name).toBe('Toby Editado');

  // UI: editar e ver alteração
  await page.context().addCookies([{ name: 'miau_token', value: makeToken(TUTOR_ID), url: WEB_URL }]);
  await page.goto(`/?animalId=${created.id}`);
  await page.getByRole('button', { name: 'Editar animal' }).click();
  await page.locator('#edit-name').fill('Toby UI');
  await page.locator('#edit-clinicalSummary').fill('Atualizado via UI.');
  await page.getByRole('button', { name: 'Guardar alterações' }).click();
  await expect(page.getByRole('heading', { name: 'Toby UI' })).toBeVisible();
  await expect(page.getByText('Atualizado via UI.')).toBeVisible();
});

test('CT-09.3 Empty state do tutor novo com CTA Registar animal', async ({ page }) => {
  await page.context().addCookies([{ name: 'miau_token', value: makeToken(CARLA_ID), url: WEB_URL }]);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sem animais associados' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registar animal' })).toBeVisible();

  // regista e é redirecionado/selecionado
  await page.getByRole('button', { name: 'Registar animal' }).click();
  await page.locator('#create-name').fill('Biscoito');
  await page.locator('#create-species').fill('Canino');
  await page.locator('#create-breed').fill('Vira-lata');
  await page.locator('#create-birthDate').fill('2024-05-01');
  await page.locator('#create-weight').fill('7.3');
  await page.locator('#create-microchip').fill('MICRO-BISCOITO');
  await page.locator('#create-clinicalSummary').fill('Primeiro registo.');
  await page.getByRole('button', { name: 'Registar animal' }).last().click();

  await expect(page).toHaveURL(/animalId=/);
  await expect(page.getByRole('heading', { name: 'Biscoito' })).toBeVisible();
  await expect(page.getByText('Vira-lata')).toBeVisible();
});

test('CT-09.4 Tutor não edita animal de outro tutor', async ({ request }) => {
  const before = await request.get(`${API_URL}/api/v1/animais/${MILO_ID}`, { headers: auth(BRUNO_ID) });
  expect(before.status()).toBe(200);
  const beforeBody = await before.json();

  const res = await request.put(`${API_URL}/api/v1/animais/${MILO_ID}`, {
    headers: { ...auth(TUTOR_ID), 'Content-Type': 'application/json' },
    data: { name: 'Hack', species: 'Felino', breed: 'X', birthDate: '2020-01-01', weight: 1, microchip: 'X', clinicalSummary: 'x' },
  });
  expect(res.status()).toBe(403);

  const after = await request.get(`${API_URL}/api/v1/animais/${MILO_ID}`, { headers: auth(BRUNO_ID) });
  expect(after.status()).toBe(200);
  const afterBody = await after.json();
  expect(afterBody.name).toBe(beforeBody.name);
  expect(afterBody.microchip).toBe(beforeBody.microchip);
});
