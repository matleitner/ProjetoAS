import { expect, test } from '@playwright/test';
import { API_URL, makeToken, makeVetToken } from './fixtures.js';

const CONSULTA_MARTA_MILO = 'c0c0c0c1-0000-4000-8000-000000000003'; // AGENDADA, Marta
const CONSULTA_PEDRO_MILO = 'c0c0c0c1-0000-4000-8000-000000000004'; // AGENDADA, Pedro

test('CT-02.4 Recusa de conclusão inválida', async ({ request }) => {
  const vetMarta = { Authorization: `Bearer ${makeVetToken('cccccccc-cccc-4ccc-8ccc-cccccccccccc')}` };
  const tutor = { Authorization: `Bearer ${makeToken('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')}` };

  // sem papel de veterinário
  const asTutor = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_MARTA_MILO}/concluir`, {
    headers: tutor,
    data: { observacoes: 'x' },
  });
  expect(asTutor.status()).toBe(403);

  // consulta inexistente
  const notFound = await request.post(`${API_URL}/api/v1/consultas/00000000-0000-4000-8000-000000000000/concluir`, {
    headers: vetMarta,
    data: { observacoes: 'x' },
  });
  expect(notFound.status()).toBe(404);

  // não pertence ao veterinário
  const otherVet = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_PEDRO_MILO}/concluir`, {
    headers: vetMarta,
    data: { observacoes: 'x' },
  });
  expect(otherVet.status()).toBe(403);

  // observações em falta
  const missing = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_MARTA_MILO}/concluir`, {
    headers: vetMarta,
    data: { observacoes: '' },
  });
  expect(missing.status()).toBe(400);
  const missingDoc = await request.get(`${API_URL}/api/v1/consultas/${CONSULTA_MARTA_MILO}/documento`, { headers: vetMarta });
  expect(missingDoc.status()).toBe(404);

  // concluir uma vez (válido) e depois recusar repetição
  const ok = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_MARTA_MILO}/concluir`, {
    headers: vetMarta,
    data: { observacoes: 'Consulta concluída.' },
  });
  expect(ok.status()).toBe(200);

  const already = await request.post(`${API_URL}/api/v1/consultas/${CONSULTA_MARTA_MILO}/concluir`, {
    headers: vetMarta,
    data: { observacoes: 'outra' },
  });
  expect(already.status()).toBe(409);
});
