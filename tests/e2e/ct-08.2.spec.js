import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, makeToken, makeVetToken } from './fixtures.js';

test('CT-08.2 Recusa de limites inválidos ou utilizador não médico', async ({ request }) => {
  const vetHeaders = { Authorization: `Bearer ${makeVetToken()}`, 'Content-Type': 'application/json' };
  const url = `${API_URL}/api/v1/animais/${ANIMAL_ID}/limites-alerta`;

  // Estado inicial (defaults)
  const before = await request.get(url, { headers: { Authorization: `Bearer ${makeVetToken()}` } });
  expect(before.status()).toBe(200);
  const beforeBody = await before.json();

  // min >= max => 400
  const badMinMax = await request.put(url, {
    headers: vetHeaders,
    data: { limites: [{ parameter: 'TEMPERATURE', min: 40, max: 39, unit: 'C' }] },
  });
  expect(badMinMax.status()).toBe(400);

  // fora do intervalo fisiológico => 400
  const badRange = await request.put(url, {
    headers: vetHeaders,
    data: { limites: [{ parameter: 'TEMPERATURE', min: 10, max: 80, unit: 'C' }] },
  });
  expect(badRange.status()).toBe(400);

  // parâmetro inexistente => 400
  const badParam = await request.put(url, {
    headers: vetHeaders,
    data: { limites: [{ parameter: 'OXYGEN', min: 90, max: 100, unit: '%' }] },
  });
  expect(badParam.status()).toBe(400);

  // utilizador sem papel de médico => 403
  const forbidden = await request.put(url, {
    headers: { Authorization: `Bearer ${makeToken()}`, 'Content-Type': 'application/json' },
    data: { limites: [{ parameter: 'TEMPERATURE', min: 35, max: 39, unit: 'C' }] },
  });
  expect(forbidden.status()).toBe(403);

  // Configuração não alterada
  const after = await request.get(url, { headers: { Authorization: `Bearer ${makeVetToken()}` } });
  expect(after.status()).toBe(200);
  const afterBody = await after.json();
  expect(afterBody.limites).toEqual(beforeBody.limites);
});
