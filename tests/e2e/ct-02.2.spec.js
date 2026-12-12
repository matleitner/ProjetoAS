import { expect, test } from '@playwright/test';
import {
  ANIMAL_ID, API_URL, OTHER_TUTOR_ID, VETERINARIO_ID, WEB_URL, makeToken,
} from './fixtures.js';

// Milo, animal do tutor Bruno (OTHER_TUTOR_ID) no seed.
const OUTRO_ANIMAL_ID = '22222222-2222-4222-8222-222222222222';
const SLOT_DISPUTADO = '2026-12-13T15:00:00Z';
const SLOT_SOBREPOSTO = '2026-12-13T15:15:00Z';
// SRS CT-02.2: "O sistema informa que o horário já não está disponível".
const MENSAGEM_SRS = /já não está disponível/i;

const isPostConsulta = (candidate) => (
  candidate.url().endsWith('/api/v1/consultas') && candidate.request().method() === 'POST'
);

test('CT-02.2 Conflito de horário no agendamento', async ({ page, request }) => {
  const token = makeToken();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const listar = async () => {
    const response = await request.get(`${API_URL}/api/v1/consultas?animalId=${ANIMAL_ID}`, { headers: authHeaders });
    expect(response.status()).toBe(200);
    return response.json();
  };
  const livre = (dataHora) => expect.objectContaining({ veterinarioId: VETERINARIO_ID, dataHora, animalId: null });

  // Pré-condição: ambos os horários estão livres (seed determinístico).
  const initialSlots = await listar();
  expect(initialSlots).toContainEqual(livre(SLOT_DISPUTADO));
  expect(initialSlots).toContainEqual(livre(SLOT_SOBREPOSTO));

  // DADO: o tutor abre a marcação e escolhe o horário das 15:00, apresentado como livre...
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/consultas`);
  const slotDisputado = page.locator(`[data-slot="${VETERINARIO_ID}|${SLOT_DISPUTADO}"]`);
  const slotSobreposto = page.locator(`[data-slot="${VETERINARIO_ID}|${SLOT_SOBREPOSTO}"]`);
  await expect(slotDisputado).toBeVisible();
  await slotDisputado.click();

  // ...que entretanto deixa de estar disponível: outro tutor marca-o primeiro.
  const outraMarcacao = await request.post(`${API_URL}/api/v1/consultas`, {
    headers: { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}`, 'Content-Type': 'application/json' },
    data: { animalId: OUTRO_ANIMAL_ID, veterinarioId: VETERINARIO_ID, dataHora: SLOT_DISPUTADO, motivo: 'Consulta de rotina' },
  });
  expect(outraMarcacao.status()).toBe(201);
  const outraConsulta = await outraMarcacao.json();

  // QUANDO: o tutor submete o formulário de marcação.
  const [response] = await Promise.all([
    page.waitForResponse(isPostConsulta),
    page.getByRole('button', { name: 'Marcar consulta' }).click(),
  ]);

  // ENTÃO: a API recusa (409 com Error e details) e não regista a marcação (BR-02).
  expect(response.status()).toBe(409);
  const conflict = await response.json();
  expect(conflict).toMatchObject({
    status: 409,
    error: 'Conflict',
    details: { veterinarioId: VETERINARIO_ID, dataHora: SLOT_DISPUTADO, conflictsWith: outraConsulta.consultaId },
  });
  expect(conflict.message).toMatch(MENSAGEM_SRS);
  expect(conflict.timestamp).toBeTruthy();

  const afterSlots = await listar();
  expect(afterSlots.filter((item) => item.animalId === ANIMAL_ID && item.dataHora === SLOT_DISPUTADO)).toHaveLength(0);
  // Nem o horário perdido nem o sobreposto (15:15, mesmo veterinário) continuam livres.
  expect(afterSlots).not.toContainEqual(livre(SLOT_DISPUTADO));
  expect(afterSlots).not.toContainEqual(livre(SLOT_SOBREPOSTO));

  // ...informa o tutor de que o horário já não está disponível...
  const conflictBox = page.getByTestId('conflito-horario');
  await expect(conflictBox).toBeVisible();
  await expect(conflictBox.getByRole('alert')).toContainText(MENSAGEM_SRS);
  await expect(page.getByTestId('confirmacao-consulta')).toHaveCount(0);
  await expect(page.locator('[data-slot][aria-checked="true"]')).toHaveCount(0);

  // ...e redireciona para escolher outro: só alternativas disponíveis e sem sobreposição.
  await expect(slotDisputado).toHaveCount(0);
  await expect(slotSobreposto).toHaveCount(0);
  const alternativas = conflictBox.locator('li button');
  expect(await alternativas.count()).toBeGreaterThan(0);

  // Uma tentativa direta no horário sobreposto também é recusada (BR-02).
  const sobreposto = await request.post(`${API_URL}/api/v1/consultas`, {
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    data: { animalId: ANIMAL_ID, veterinarioId: VETERINARIO_ID, dataHora: SLOT_SOBREPOSTO, motivo: 'Sobreposição' },
  });
  expect(sobreposto.status()).toBe(409);
  const sobrepostoBody = await sobreposto.json();
  expect(sobrepostoBody.message).toMatch(MENSAGEM_SRS);
  expect(sobrepostoBody.details.conflictsWith).toBe(outraConsulta.consultaId);

  // O tutor escolhe uma das alternativas sugeridas e conclui a marcação.
  await alternativas.first().click();
  await expect(page.locator('[data-slot][aria-checked="true"]')).toHaveCount(1);
  const [novaResposta] = await Promise.all([
    page.waitForResponse(isPostConsulta),
    page.getByRole('button', { name: 'Marcar consulta' }).click(),
  ]);
  expect(novaResposta.status()).toBe(201);
  const nova = await novaResposta.json();
  expect(nova.animalId).toBe(ANIMAL_ID);
  expect([SLOT_DISPUTADO, SLOT_SOBREPOSTO]).not.toContain(nova.dataHora);
  await expect(page.getByTestId('confirmacao-consulta')).toContainText('Consulta agendada com sucesso');
});
