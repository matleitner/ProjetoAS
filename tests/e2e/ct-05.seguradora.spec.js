import { expect, test } from '@playwright/test';
import { API_URL, WEB_URL, makeToken } from './fixtures.js';

const ANA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRUNO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CONSULTA_ANA_1 = 'c0c0c0c1-0000-4000-8000-000000000001';
const CONSULTA_ANA_3 = 'c0c0c0c1-0000-4000-8000-000000000003';
const CONSULTA_BRUNO_2 = 'c0c0c0c1-0000-4000-8000-000000000002';
const SEGURADORA_ATIVA = '11111111-aaaa-4bbb-8ccc-111111111111';
const SEGURADORA_INATIVA = '33333333-aaaa-4bbb-8ccc-333333333333';

function auth(tutorId) {
  return { Authorization: `Bearer ${makeToken(tutorId)}` };
}

test('CT-05.1 Perfil do tutor com seguradora parceira válida', async ({ request }) => {
  const res = await request.get(`${API_URL}/api/v1/tutores/me/seguro`, { headers: auth(ANA) });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({
    tutorId: ANA,
    nome: 'Tutor Ana',
    email: 'ana.tutor@miau.pt',
    contacto: '+351910000001',
    numeroApolice: 'AP-ANA-2026-001',
  });
  expect(body.seguradora).toMatchObject({ id: SEGURADORA_ATIVA, nome: 'PetSeguro', ativa: true });
});

test('CT-05.2 Associação recusada a seguradora não parceira', async ({ request }) => {
  const res = await request.put(`${API_URL}/api/v1/tutores/me/seguro`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
    data: { email: 'ana@miau.pt', contacto: '+351910000001', seguradoraParceiraId: SEGURADORA_INATIVA, numeroApolice: 'AP-X' },
  });
  expect(res.status()).toBe(422);
  const body = await res.json();
  expect(body.message).toMatch(/parceir/i);
});

test('CT-05.3 Submissão bem-sucedida de consulta para validação', async ({ request }) => {
  // garante perfil válido
  await request.put(`${API_URL}/api/v1/tutores/me/seguro`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
    data: { email: 'ana.tutor@miau.pt', contacto: '+351910000001', seguradoraParceiraId: SEGURADORA_ATIVA, numeroApolice: 'AP-ANA-2026-001' },
  });

  const res = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_1}/pedidos-validacao`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.pedidoId).toBeTruthy();
  expect(body.consultaId).toBe(CONSULTA_ANA_1);
  expect(body.tutorId).toBe(ANA);
  expect(body.numeroApolice).toBe('AP-ANA-2026-001');
  expect(body.seguradora).toMatchObject({ id: SEGURADORA_ATIVA, nome: 'PetSeguro' });
  expect(body.submetidoPor).toBe(ANA);
  expect(body.criadoEm).toBeTruthy();
  expect(['PENDENTE', 'ACEITE', 'RECUSADA']).toContain(body.estado);
});

test('CT-05.4 Seguradora aceita o pedido de validação', async ({ request }) => {
  // usa a submissão da CT-05.3 (consulta ANA_1) - lista e confirma ACEITE
  const res = await request.get(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_1}/pedidos-validacao`, { headers: auth(ANA) });
  expect(res.status()).toBe(200);
  const pedidos = await res.json();
  expect(pedidos.length).toBeGreaterThan(0);
  const p = pedidos[0];
  expect(p.estado).toBe('ACEITE');
  expect(p.motivoDecisao).toBeTruthy();
  expect(p.decididoEm).toBeTruthy();
  expect(p.consultaId).toBe(CONSULTA_ANA_1);
});

test('CT-05.5 Seguradora recusa o pedido de validação', async ({ request }) => {
  // perfil com apólice que força recusa no simulador
  await request.put(`${API_URL}/api/v1/tutores/me/seguro`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
    data: { email: 'ana.tutor@miau.pt', contacto: '+351910000001', seguradoraParceiraId: SEGURADORA_ATIVA, numeroApolice: 'AP-RECUSA-001' },
  });
  const res = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_3}/pedidos-validacao`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.estado).toBe('RECUSADA');
  expect(body.motivoDecisao).toBeTruthy();
  expect(body.decididoEm).toBeTruthy();

  // restaura perfil válido para não afetar outros testes
  await request.put(`${API_URL}/api/v1/tutores/me/seguro`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
    data: { email: 'ana.tutor@miau.pt', contacto: '+351910000001', seguradoraParceiraId: SEGURADORA_ATIVA, numeroApolice: 'AP-ANA-2026-001' },
  });
});

test('CT-05.6 Submissão bloqueada por falta de dados de seguro do tutor', async ({ request }) => {
  const res = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_BRUNO_2}/pedidos-validacao`, {
    headers: { ...auth(BRUNO), 'Content-Type': 'application/json' },
  });
  expect(res.status()).toBe(409);
  const body = await res.json();
  expect(body.message).toMatch(/apólice|seguradora/i);
});

test('CT-05.7 Submissão bloqueada para consulta de outro tutor', async ({ request }) => {
  const res = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_1}/pedidos-validacao`, {
    headers: { ...auth(BRUNO), 'Content-Type': 'application/json' },
  });
  expect(res.status()).toBe(403);
});

test('CT-05.8 Consulta do estado de validação pelo tutor', async ({ request, page }) => {
  // garante que existe pelo menos um pedido
  await request.put(`${API_URL}/api/v1/tutores/me/seguro`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
    data: { email: 'ana.tutor@miau.pt', contacto: '+351910000001', seguradoraParceiraId: SEGURADORA_ATIVA, numeroApolice: 'AP-ANA-2026-001' },
  });
  await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_1}/pedidos-validacao`, {
    headers: { ...auth(ANA), 'Content-Type': 'application/json' },
  });

  const res = await request.get(`${API_URL}/api/v1/consultas/${CONSULTA_ANA_1}/pedidos-validacao`, { headers: auth(ANA) });
  expect(res.status()).toBe(200);
  const pedidos = await res.json();
  expect(Array.isArray(pedidos)).toBe(true);
  expect(pedidos.length).toBeGreaterThan(0);
  for (const p of pedidos) {
    expect(p.consultaId).toBe(CONSULTA_ANA_1);
    expect(p.seguradora?.nome).toBeTruthy();
    expect(['PENDENTE', 'ACEITE', 'RECUSADA']).toContain(p.estado);
  }

  // verificação UI mínima: página seguro carrega e mostra perfil
  const token = makeToken(ANA);
  await page.context().addCookies([{ name: 'miau_token', value: token, url: WEB_URL }]);
  await page.goto(`${WEB_URL}/seguro`);
  await expect(page.getByRole('heading', { name: 'MIAU — Seguro / Validação' })).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(/.+@.+/);
});
