import { expect, test } from '@playwright/test';
import { API_URL, makeToken, makeVetToken } from './fixtures.js';

const CONSULTA_ID = 'c0c0c0c1-0000-4000-8000-000000000001'; // Marta/Luna, AGENDADA (seed)

test('CT-02.3 Conclusão de consulta com geração de PDF', async ({ request }) => {
  const token = makeVetToken('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
  const headers = { Authorization: `Bearer ${token}` };

  const concluir = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_ID}/concluir`, {
    headers,
    data: { observacoes: 'Animal recuperado. Manter repouso 48h.' },
  });
  expect(concluir.status()).toBe(200);
  const body = await concluir.json();
  expect(body.consulta).toMatchObject({
    consultaId: CONSULTA_ID,
    estado: 'CONCLUIDA',
    observacoesConclusao: 'Animal recuperado. Manter repouso 48h.',
  });
  expect(body.consulta.concluidaEm).toBeTruthy();
  expect(body.documento).toMatchObject({
    consultaId: CONSULTA_ID,
    versaoTemplate: 'miau-consulta-v1',
    estado: 'CONCLUIDA',
  });
  expect(body.documento.documentoId).toBeTruthy();
  expect(body.documento.hashSha256).toMatch(/^[a-f0-9]{64}$/);

  const meta = await request.get(`${API_URL}/api/v1/consultas/${CONSULTA_ID}/documento`, { headers });
  expect(meta.status()).toBe(200);
  const metaBody = await meta.json();
  expect(metaBody.documentoId).toBe(body.documento.documentoId);

  const pdf = await request.get(`${API_URL}/api/v1/consultas/${CONSULTA_ID}/documento/pdf`, { headers });
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  const buf = Buffer.from(await pdf.body());
  const text = buf.toString('latin1');
  expect(text).toContain('%PDF');
  expect(text).toContain('MIAU');
  expect(text).toContain('Luna');
  expect(text).toContain('Dra. Marta');
  expect(text).toContain('Tutor Ana');
  expect(text).toContain('CONCLUIDA');
  expect(text).toContain('Animal recuperado. Manter repouso 48h.');
  expect(text).toContain('Reavaliacao pos-internamento');
});
