import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, OTHER_TUTOR_ID, WEB_URL, makeToken, makeVetToken } from './fixtures.js';

const BOLETINS_PATH = `/api/v1/animais/${ANIMAL_ID}/internamento/boletins`;

test('CT-07.3 Tutor consulta os boletins recebidos', async ({ page, request }) => {
  // Given: o veterinário enviou o boletim do dia, com notas únicas para o identificar
  // (os CT-07.1 e CT-07.2 também deixam boletins da Luna, por isso não se conta o total).
  const notas = `CT-07.3 Luna come bem e está mais ativa (${Date.now()}).`;
  const envio = await request.post(`${API_URL}${BOLETINS_PATH}`, {
    headers: { Authorization: `Bearer ${makeVetToken()}`, 'Content-Type': 'application/json' },
    data: { dataBoletim: '2026-12-09', notas },
  });
  expect(envio.status()).toBe(201);
  const enviado = await envio.json();

  // When: o tutor associado pede os boletins do seu animal
  const tutorToken = makeToken();
  const response = await request.get(`${API_URL}${BOLETINS_PATH}`, {
    headers: { Authorization: `Bearer ${tutorToken}` },
  });

  // Then: a lista contém o boletim do dia com data, estado, parâmetros com timestamp e notas
  expect(response.status()).toBe(200);
  const lista = await response.json();
  expect(lista.animalId).toBe(ANIMAL_ID);
  expect(Array.isArray(lista.boletins)).toBe(true);

  const boletim = lista.boletins.find((item) => item.boletimId === enviado.boletimId);
  expect(boletim).toBeTruthy();
  expect(boletim).toMatchObject({ animalId: ANIMAL_ID, dataBoletim: '2026-12-09', status: 'ENVIADO' });
  expect(boletim.resumo.estado).toBe('internado');
  expect(boletim.resumo.notas).toBe(notas);
  expect(boletim.resumo.parametrosDoDia.length).toBeGreaterThan(0);
  for (const leitura of boletim.resumo.parametrosDoDia) {
    expect(leitura.recolhidaEm).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(typeof leitura.temperatura).toBe('number');
  }

  // Do mais recente para o mais antigo.
  const datas = lista.boletins.map((item) => item.dataBoletim);
  expect(datas).toEqual([...datas].sort().reverse());

  // Controlo de acesso (BR-01): outro tutor não vê os boletins; sem token, 401.
  const forbidden = await request.get(`${API_URL}${BOLETINS_PATH}`, {
    headers: { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}` },
  });
  expect(forbidden.status()).toBe(403);
  const forbiddenBody = await forbidden.json();
  expect(forbiddenBody).toMatchObject({ status: 403, error: 'Forbidden' });
  expect(JSON.stringify(forbiddenBody)).not.toContain(notas);

  const unauthorized = await request.get(`${API_URL}${BOLETINS_PATH}`);
  expect(unauthorized.status()).toBe(401);

  // UI: na área de internamentos, o tutor vê o boletim com as notas do veterinário.
  await page.context().addCookies([{ name: 'miau_token', value: tutorToken, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/internamentos?animalId=${ANIMAL_ID}`);
  const cartao = page.getByTestId('boletim-diario').filter({ hasText: notas });
  await expect(cartao).toHaveCount(1);
  await expect(cartao.getByTestId('boletim-diario-data')).toHaveAttribute('datetime', '2026-12-09');
  await expect(cartao.getByTestId('boletim-diario-internamento')).toContainText('Internado');
  await expect(cartao.getByTestId('boletim-diario-notas')).toHaveText(notas);

  // Sinais vitais: só a leitura mais recente do boletim, com o timestamp (BR-03).
  const recente = [...boletim.resumo.parametrosDoDia].sort((a, b) => b.recolhidaEm.localeCompare(a.recolhidaEm))[0];
  const sinais = cartao.getByTestId('boletim-diario-sinais');
  await expect(sinais.locator('time')).toHaveAttribute('datetime', recente.recolhidaEm);
  await expect(sinais).toContainText(`${recente.temperatura} °C`);
  await expect(sinais).toContainText(`${recente.frequenciaCardiaca} bpm`);
  await expect(sinais).toContainText(`${recente.frequenciaRespiratoria} rpm`);

  // O estado de envio é interno da clínica: não aparece ao tutor.
  await expect(cartao).not.toContainText(/Enviado|ENVIADO|pendente|PENDENTE/);
});
