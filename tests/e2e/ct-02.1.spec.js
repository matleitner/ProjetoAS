import { expect, test } from '@playwright/test';
import {
  ANIMAL_ID, API_URL, OTHER_TUTOR_ID, TUTOR_ID, WEB_URL, makeToken, makeVetToken,
} from './fixtures.js';

test('CT-02.1 Agendamento bem-sucedido de consulta', async ({ page, request }) => {
  const token = makeToken();
  const headers = { Authorization: `Bearer ${token}` };

  const listResponse = await request.get(`${API_URL}/api/v1/consultas?animalId=${ANIMAL_ID}`, { headers });
  expect(listResponse.status()).toBe(200);
  const slots = await listResponse.json();
  const slot = slots.find((item) => item.animalId === null);
  expect(slot).toBeTruthy();

  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/consultas`);

  await page.locator(`[data-slot="${slot.veterinarioId}|${slot.dataHora}"]`).click();

  const [response] = await Promise.all([
    page.waitForResponse((candidate) => (
      candidate.url().endsWith('/api/v1/consultas') && candidate.request().method() === 'POST'
    )),
    page.getByRole('button', { name: 'Marcar consulta' }).click(),
  ]);

  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created).toMatchObject({
    animalId: ANIMAL_ID,
    veterinarioId: slot.veterinarioId,
    dataHora: slot.dataHora,
  });
  expect(created.consultaId).toBeTruthy();

  await expect(page.getByTestId('confirmacao-consulta')).toContainText('Consulta agendada com sucesso');

  // SRS CT-02.1: a consulta fica associada ao animal E ao tutor (BR-01, BR-02).
  // A agenda do veterinário expõe o tutor de cada consulta marcada.
  const agendaResponse = await request.get(`${API_URL}/api/v1/veterinarios/me/consultas`, {
    headers: { Authorization: `Bearer ${makeVetToken(slot.veterinarioId)}` },
  });
  expect(agendaResponse.status()).toBe(200);
  const agenda = await agendaResponse.json();
  const naAgenda = agenda.filter((item) => item.consultaId === created.consultaId);
  expect(naAgenda).toHaveLength(1);
  expect(naAgenda[0]).toMatchObject({
    dataHora: slot.dataHora,
    animal: { id: ANIMAL_ID, name: 'Luna' },
    tutor: { id: TUTOR_ID, name: 'Tutor Ana' },
  });

  // Visível nas consultas do tutor que a marcou e não nas de outro tutor.
  const doTutorResponse = await request.get(`${API_URL}/api/v1/consultas?animalId=${ANIMAL_ID}`, { headers });
  expect(doTutorResponse.status()).toBe(200);
  const doTutor = await doTutorResponse.json();
  expect(doTutor.filter((item) => item.consultaId === created.consultaId)).toHaveLength(1);

  const outroTutorResponse = await request.get(`${API_URL}/api/v1/consultas`, {
    headers: { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}` },
  });
  expect(outroTutorResponse.status()).toBe(200);
  const outroTutor = await outroTutorResponse.json();
  expect(outroTutor.some((item) => item.consultaId === created.consultaId)).toBe(false);
});
