import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, WEB_URL, makeVetToken } from './fixtures.js';

test('CT-07.1 Envio bem-sucedido de boletim diário', async ({ page, request }) => {
  // Given: médico veterinário autenticado, animal com internamento ativo e tutor associado
  const token = makeVetToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // When: solicita o envio do boletim diário
  const response = await request.post(`${API_URL}/api/v1/animais/${ANIMAL_ID}/internamento/boletins`, {
    headers,
    data: { dataBoletim: '2026-12-08', notas: 'Evolução favorável.' },
  });

  // Then: boletim gerado e enviado com estado, evolução e parâmetros do dia
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.boletimId).toBeTruthy();
  expect(body.animalId).toBe(ANIMAL_ID);
  expect(body.status).toBe('ENVIADO');
  expect(body.dataBoletim).toBe('2026-12-08');
  expect(body.resumo).toBeTruthy();
  expect(body.resumo.estado).toBe('internado');
  expect(Array.isArray(body.resumo.evolucao)).toBe(true);
  expect(body.resumo.evolucao.length).toBeGreaterThan(0);
  expect(Array.isArray(body.resumo.parametrosDoDia)).toBe(true);
  expect(body.resumo.parametrosDoDia.length).toBeGreaterThan(0);
  expect(body.resumo.parametrosDoDia[0]).toMatchObject({
    temperatura: expect.any(Number),
    frequenciaCardiaca: expect.any(Number),
    frequenciaRespiratoria: expect.any(Number),
  });

  // UI
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/boletim`);
  await page.getByRole('button', { name: 'Enviar boletim diário' }).click();
  await expect(page.getByTestId('boletim-status')).toContainText('Boletim diário enviado');
  await expect(page.getByTestId('boletim-estado')).toHaveText('ENVIADO');
});
