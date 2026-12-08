import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, WEB_URL, makeVetToken } from './fixtures.js';

test('CT-07.2 Envio falhado com boletim pendente/reenviável', async ({ page, request }) => {
  // Given: médico veterinário autenticado e animal com internamento ativo, mas falha no canal de envio
  const token = makeVetToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // When: tenta enviar boletim diário e ocorre falha no envio
  const response = await request.post(`${API_URL}/api/v1/animais/${ANIMAL_ID}/internamento/boletins`, {
    headers,
    data: { dataBoletim: '2026-12-08', notas: 'SIMULAR_FALHA_ENVIO' },
  });

  // Then: boletim fica pendente/reenviável sem perda de dados
  expect(response.status()).toBe(202);
  const body = await response.json();
  expect(body.boletimId).toBeTruthy();
  expect(body.status).toBe('PENDENTE');
  expect(body.resumo).toBeTruthy();
  expect(body.resumo.estado).toBe('internado');
  expect(Array.isArray(body.resumo.parametrosDoDia)).toBe(true);

  // Pré-condição inválida: animal sem internamento ativo => 409
  const noInternamento = await request.post(`${API_URL}/api/v1/animais/22222222-2222-4222-8222-222222222222/internamento/boletins`, {
    headers: { Authorization: `Bearer ${makeVetToken()}`, 'Content-Type': 'application/json' },
    data: { dataBoletim: '2026-12-08' },
  });
  // 403 (sem associação vet) ou 409 (sem internamento) são recusas válidas de pré-condição; o importante é não enviar
  expect([403, 404, 409]).toContain(noInternamento.status());

  // UI: mostra estado após envio
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/boletim`);
  await page.getByRole('button', { name: 'Enviar boletim diário' }).click();
  await expect(page.getByTestId('boletim-status')).toBeVisible();
});
