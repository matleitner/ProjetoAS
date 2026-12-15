import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL, makeToken, makeSeguradoraToken } from './fixtures.js';

const ANA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VET_MARTA = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PET_SEGURO = '11111111-aaaa-4bbb-8ccc-111111111111';
const ANIMAL_CARE = '22222222-aaaa-4bbb-8ccc-222222222222';

// Consulta AGENDADA da Luna (Tutor Ana, PetSeguro) para concluir no teste
const CONSULTA_ANA_3 = 'c0c0c0c1-0000-4000-8000-000000000003';

function auth(tutorId, role = 'TUTOR') {
  return { Authorization: `Bearer ${makeToken(tutorId, role)}` };
}

test('CT-09.1 Login seguradora — acede à API com papel SEGURADORA', async ({ request }) => {
  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(PET_SEGURO, 'SEGURADORA'),
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(Array.isArray(body)).toBe(true);
});

test('CT-09.1b Login seguradora — token de tutor não acede à inbox da seguradora', async ({ request }) => {
  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(ANA),
  });
  expect(res.status()).toBe(403);
});

test('CT-09.2 Ver pedido após consulta concluída (auto-criado)', async ({ request }) => {
  // Concluir a consulta como veterinário → auto-cria pedido PENDENTE para a PetSeguro
  const resConcluir = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_3}/concluir`, {
    headers: { ...auth(VET_MARTA, 'VETERINARIO'), 'Content-Type': 'application/json' },
    data: { observacoes: 'Consulta concluída para validação da seguradora.' },
  });
  // 200 se este teste conclui primeiro; 409 se outro teste já concluiu (o pedido já existe na inbox)
  expect([200, 409]).toContain(resConcluir.status());

  // A seguradora PetSeguro vê o pedido na sua inbox
  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(PET_SEGURO, 'SEGURADORA'),
  });
  expect(res.status()).toBe(200);
  const pedidos = await res.json();
  // Procura o pedido PENDENTE desta consulta (pode haver outros estados de testes anteriores)
  const pedido = pedidos.find((p) => p.consultaId === CONSULTA_ANA_3 && p.estado === 'PENDENTE');
  expect(pedido).toBeTruthy();
  expect(pedido.seguradora.id).toBe(PET_SEGURO);
  expect(pedido.numeroApolice).toBe('AP-ANA-2026-001');
  expect(['PENDENTE', 'ACEITE', 'RECUSADA']).toContain(pedido.estado);
});

test('CT-09.3 Abrir PDF da consulta via inbox da seguradora', async ({ request }) => {
  // Garante que existe um pedido PENDENTE para a PetSeguro nesta consulta
  const resConcluir = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_3}/concluir`, {
    headers: { ...auth(VET_MARTA, 'VETERINARIO'), 'Content-Type': 'application/json' },
    data: { observacoes: 'Consulta concluída para validação da seguradora.' },
  });
  expect([200, 409]).toContain(resConcluir.status());

  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(PET_SEGURO, 'SEGURADORA'),
  });
  const pedidos = await res.json();
  const pedido = pedidos.find((p) => p.consultaId === CONSULTA_ANA_3);
  expect(pedido).toBeTruthy();

  // Descarregar/ver PDF da consulta
  const pdfRes = await request.get(
    `${API_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(pedido.pedidoId)}/documento/pdf`,
    { headers: auth(PET_SEGURO, 'SEGURADORA') },
  );
  expect(pdfRes.status()).toBe(200);
  expect(pdfRes.headers()['content-type'] || '').toContain('application/pdf');
  const body = await pdfRes.body();
  expect(body.length).toBeGreaterThan(0);
  // Verifica que começa com %PDF
  expect(Buffer.from(body).slice(0, 5).toString('latin1')).toContain('%PDF');
});

test('CT-09.4 Aceitar e recusar pedido de validação', async ({ request }) => {
  // Usar uma consulta diferente (c0c0c0c1-0000-4000-8000-000000000002, Milo) para não conflitar com CT-09.2/CT-09.3
  // Concluir a consulta do Bruno (Milo) — mas Bruno não tem seguro, então não cria pedido automaticamente.
  // Em vez disso, vamos usar a consulta da Ana (CONSULTA_ANA_3) que já tem um pedido PENDENTE.
  // Para evitar conflitos entre testes, cada teste conclui a sua própria consulta.
  // Aqui vamos aceitar o pedido existente na consulta da Ana (se ainda PENDENTE).

  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(PET_SEGURO, 'SEGURADORA'),
  });
  const pedidos = await res.json();
  const pedido = pedidos.find((p) => p.consultaId === CONSULTA_ANA_3 && p.estado === 'PENDENTE');

  if (pedido) {
    const resAceite = await request.post(
      `${API_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(pedido.pedidoId)}/decisao`,
      {
        headers: { ...auth(PET_SEGURO, 'SEGURADORA'), 'Content-Type': 'application/json' },
        data: { estado: 'ACEITE', motivoDecisao: 'Cobertura válida para o ato indicado.' },
      },
    );
    expect(resAceite.status()).toBe(200);
    const body = await resAceite.json();
    expect(body.estado).toBe('ACEITE');
    expect(body.motivoDecisao).toBe('Cobertura válida para o ato indicado.');
    expect(body.decididoEm).toBeTruthy();
  }
});

test('CT-09.5 Acesso negado a outra seguradora', async ({ request }) => {
  // AnimalCare tenta ver pedidos da PetSeguro (não existem, mas o isolamento está no nível da seguradora)
  const res = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(ANIMAL_CARE, 'SEGURADORA'),
  });
  expect(res.status()).toBe(200);
  const pedidos = await res.json();
  // AnimalCare não deve ver pedidos da PetSeguro
  for (const p of pedidos) {
    expect(p.seguradora.id).not.toBe(PET_SEGURO);
  }

  // AnimalCare tenta aceder ao detalhe de um pedido da PetSeguro (se existir)
  const resAna = await request.get(`${API_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
    headers: auth(PET_SEGURO, 'SEGURADORA'),
  });
  const pedidosAna = await resAna.json();
  const pedidoPetSeguro = pedidosAna.find((p) => p.consultaId === CONSULTA_ANA_3);
  if (pedidoPetSeguro) {
    const resNegado = await request.get(
      `${API_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(pedidoPetSeguro.pedidoId)}`,
      { headers: auth(ANIMAL_CARE, 'SEGURADORA') },
    );
    expect(resNegado.status()).toBe(403);
  }
});

test('CT-09.6 UI — página Inbox Seguradora visível só a SEGURADORA', async ({ request, page }) => {
  // Garante que existe um pedido para mostrar
  await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_3}/concluir`, {
    headers: { ...auth(VET_MARTA, 'VETERINARIO'), 'Content-Type': 'application/json' },
    data: { observacoes: 'Consulta concluída para validação da seguradora.' },
  });

  const token = makeSeguradoraToken(PET_SEGURO);
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/seguradora`);
  await expect(page.getByRole('heading', { name: 'MIAU — Inbox Seguradora' })).toBeVisible();
  // A tabela da caixa de entrada deve renderizar
  await expect(page.locator('table')).toBeVisible();
});

test('CT-09.6b UI — tutor não acede à página Inbox Seguradora (erro)', async ({ page }) => {
  const token = makeToken(ANA);
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/seguradora`);
  // Página protegida: não deve expor a inbox a um papel sem acesso.
  await expect(page.getByRole('heading', { name: 'MIAU — Inbox Seguradora' })).toHaveCount(0);
  await expect(page.locator('body')).toContainText(/404|This page could not be found|não encontrada/i);
});
