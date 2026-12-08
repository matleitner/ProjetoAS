import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, makeToken, makeVetToken } from './fixtures.js';

test('CT-06.2 Recusa de entrada inválida no passaporte clínico', async ({ request }) => {
  const vetHeaders = { Authorization: `Bearer ${makeVetToken()}`, 'Content-Type': 'application/json' };
  const url = `${API_URL}/api/v1/animais/${ANIMAL_ID}/passaporte-clinico`;

  const before = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/historico-clinico`, {
    headers: { Authorization: `Bearer ${makeToken()}` },
  });
  const beforeCount = (await before.json()).records.length;

  // Given/When: dados obrigatórios em falta
  const bad400 = await request.post(url, { headers: vetHeaders, data: { type: 'vaccine', date: '2026-12-08T10:00:00Z' } });
  expect(bad400.status()).toBe(400);

  // Given/When: animal inexistente
  const bad404 = await request.post(`${API_URL}/api/v1/animais/00000000-0000-4000-8000-000000000000/passaporte-clinico`, {
    headers: vetHeaders,
    data: { type: 'vaccine', date: '2026-12-08T10:00:00Z', description: 'x' },
  });
  expect(bad404.status()).toBe(404);

  // Given/When: utilizador sem papel de médico veterinário
  const bad403 = await request.post(url, {
    headers: { Authorization: `Bearer ${makeToken()}`, 'Content-Type': 'application/json' },
    data: { type: 'vaccine', date: '2026-12-08T10:00:00Z', description: 'x' },
  });
  expect(bad403.status()).toBe(403);

  // Then: nenhum registo criado
  const after = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/historico-clinico`, {
    headers: { Authorization: `Bearer ${makeToken()}` },
  });
  const afterCount = (await after.json()).records.length;
  expect(afterCount).toBe(beforeCount);
});
