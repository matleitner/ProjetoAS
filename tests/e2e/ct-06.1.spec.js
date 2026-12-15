import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, WEB_URL, makeToken, makeVetToken } from './fixtures.js';

test('CT-06.1 Registo bem-sucedido de entrada no passaporte clínico', async ({ page, request }) => {
  // Given: a Dra. Marta já teve uma consulta concluída com a Luna (seed), por isso pode escrever (CR-01)
  const token = makeVetToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const lista = await (await request.get(`${API_URL}/api/v1/animais`, { headers: { Authorization: `Bearer ${token}` } })).json();
  expect(lista.find((animal) => animal.id === ANIMAL_ID)).toMatchObject({ podeRegistarPassaporte: true });
  const entry = {
    type: 'vaccine',
    date: '2026-12-08T10:00:00Z',
    description: 'Vacinação antirrábica anual',
    veterinarian: 'Dra. Marta',
  };

  // When: submete uma entrada válida do passaporte clínico
  const response = await request.post(`${API_URL}/api/v1/animais/${ANIMAL_ID}/passaporte-clinico`, {
    headers,
    data: entry,
  });

  // Then: registo criado, confirmação com identificador e visível no histórico clínico
  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created.id).toBeTruthy();
  expect(created).toMatchObject({
    type: 'vaccine',
    date: '2026-12-08T10:00:00Z',
    description: 'Vacinação antirrábica anual',
    veterinarian: 'Dra. Marta',
  });

  const historyResponse = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/historico-clinico`, { headers: { Authorization: `Bearer ${makeToken()}` } });
  expect(historyResponse.status()).toBe(200);
  const history = await historyResponse.json();
  expect(history.records).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: created.id, type: 'vaccine', description: 'Vacinação antirrábica anual' })]),
  );

  // UI: registo via formulário
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/passaporte-clinico`);
  await page.locator('select[name="type"]').selectOption('treatment');
  // Campo datetime-local na hora de Lisboa (em dezembro coincide com UTC).
  await page.locator('input[name="date"]').fill('2026-12-09T09:00');
  await page.locator('input[name="description"]').fill('Tratamento antiparasitário');
  await page.getByRole('button', { name: 'Registar entrada' }).click();
  await expect(page.getByTestId('passaporte-status')).toContainText('Entrada registada no passaporte clínico');
  await expect(page.getByTestId('passaporte-entry-type')).toHaveText('treatment');
  await expect(page.getByTestId('passaporte-entry-description')).toHaveText('Tratamento antiparasitário');
});
