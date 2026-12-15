import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL, makeVetToken } from './fixtures.js';

// Dr. Pedro só tem uma consulta agendada (não concluída) com o Milo.
const PEDRO_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MILO_ID = '22222222-2222-4222-8222-222222222222';
const MENSAGEM = 'É necessária uma consulta anterior com este animal para registar entradas no passaporte clínico.';

test('CT-06.3 Recusa por falta de consulta anterior com o animal', async ({ page, request }) => {
  const token = makeVetToken(PEDRO_ID);
  const headers = { Authorization: `Bearer ${token}` };
  const historicoPath = `${API_URL}/api/v1/animais/${MILO_ID}/historico-clinico`;
  const antes = (await (await request.get(historicoPath, { headers })).json()).records;

  // When: tenta registar uma entrada válida sem ter consulta concluída com o Milo
  const response = await request.post(`${API_URL}/api/v1/animais/${MILO_ID}/passaporte-clinico`, {
    headers: { ...headers, 'Content-Type': 'application/json' },
    data: { type: 'observation', date: '2026-12-10T10:00:00Z', description: 'CT-06.3 não deve ser gravado' },
  });

  // Then: 403 com a causa, e nenhum registo criado
  expect(response.status()).toBe(403);
  expect(await response.json()).toMatchObject({ status: 403, error: 'Forbidden', message: MENSAGEM });

  const depois = (await (await request.get(historicoPath, { headers })).json()).records;
  expect(depois).toHaveLength(antes.length);
  expect(JSON.stringify(depois)).not.toContain('CT-06.3 não deve ser gravado');

  // UI: o passaporte do Milo fica só em leitura, com a explicação
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/passaporte-clinico?animalId=${MILO_ID}`);
  await expect(page.getByTestId('passaporte-sem-permissao')).toContainText('consulta anterior');
  await expect(page.getByRole('button', { name: 'Registar entrada' })).toHaveCount(0);
});
