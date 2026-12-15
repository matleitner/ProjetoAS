import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL, makeVetToken } from './fixtures.js';

// Dr. Pedro só tem uma consulta agendada (não concluída) com o Milo.
const PEDRO_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MILO_ID = '22222222-2222-4222-8222-222222222222';

test('CT-01.3 Consulta de animal pelo médico veterinário', async ({ page, request }) => {
  const token = makeVetToken(PEDRO_ID);
  const headers = { Authorization: `Bearer ${token}` };

  // Given: a lista do veterinário tem todos os animais, com o tutor e a permissão de escrita
  const lista = await request.get(`${API_URL}/api/v1/animais`, { headers });
  expect(lista.status()).toBe(200);
  const animais = await lista.json();
  const milo = animais.find((animal) => animal.id === MILO_ID);
  expect(milo).toMatchObject({ name: 'Milo', tutorName: 'Tutor Bruno', podeRegistarPassaporte: false });

  // When: escolhe o Milo → perfil e histórico clínico em leitura (200)
  const detalhe = await request.get(`${API_URL}/api/v1/animais/${MILO_ID}`, { headers });
  expect(detalhe.status()).toBe(200);
  expect(await detalhe.json()).toMatchObject({ id: MILO_ID, name: 'Milo' });

  const historico = await request.get(`${API_URL}/api/v1/animais/${MILO_ID}/historico-clinico`, { headers });
  expect(historico.status()).toBe(200);
  const { records } = await historico.json();
  expect(records.length).toBeGreaterThan(0);

  // Then (UI): perfil, tutor, histórico e aviso de que não pode registar no passaporte
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/?animalId=${MILO_ID}`);
  await expect(page.getByRole('heading', { name: 'Milo' })).toBeVisible();
  await expect(page.getByTestId('tutor-do-animal')).toContainText('Tutor Bruno');
  await expect(page.getByTestId('permissao-passaporte')).toContainText('consulta anterior');
  await expect(page.getByText(records[0].description).first()).toBeVisible();
});
