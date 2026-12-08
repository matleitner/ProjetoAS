import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, makeVetToken } from './fixtures.js';

// UC-08.S1 / CT-08.1 — @pending (implementação API/BD/UI pendente)
test.fixme('CT-08.1 Configuração bem-sucedida de limites', async ({ request }) => {
  // Given: médico veterinário autenticado e animal internado existente com permissão
  const token = makeVetToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const limites = {
    limites: [
      { parameter: 'TEMPERATURE', min: 37.5, max: 39.2, unit: 'C' },
      { parameter: 'HEART_RATE', min: 60, max: 140, unit: 'bpm' },
      { parameter: 'RESPIRATORY_RATE', min: 10, max: 35, unit: 'rpm' },
    ],
  };

  // When: submete novos limites (min/max) válidos para os parâmetros vitais do animal
  const putResponse = await request.put(`${API_URL}/api/v1/animais/${ANIMAL_ID}/limites-alerta`, {
    headers,
    data: limites,
  });

  // Then: sistema guarda a configuração, devolve configuração atualizada e passa a usar esses limites
  expect(putResponse.status()).toBe(200);
  const body = await putResponse.json();
  expect(body.animalId).toBe(ANIMAL_ID);
  expect(body.limites).toEqual(expect.arrayContaining([
    expect.objectContaining({ parameter: 'TEMPERATURE', min: 37.5, max: 39.2 }),
    expect.objectContaining({ parameter: 'HEART_RATE', min: 60, max: 140 }),
    expect.objectContaining({ parameter: 'RESPIRATORY_RATE', min: 10, max: 35 }),
  ]));

  const getResponse = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/limites-alerta`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(getResponse.status()).toBe(200);
  const persisted = await getResponse.json();
  expect(persisted.animalId).toBe(ANIMAL_ID);
  expect(persisted.limites).toEqual(expect.arrayContaining([
    expect.objectContaining({ parameter: 'TEMPERATURE', min: 37.5, max: 39.2 }),
  ]));
});
