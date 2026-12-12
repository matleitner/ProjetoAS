import { test, expect } from '@playwright/test';
import { API_URL, makeAdminToken, makeToken } from './fixtures.js';

test('CT-09.2 Admin gere veterinários (cria, login do vet, controlo de acesso, sem registo público)', async ({ request }) => {
  const adminToken = makeAdminToken();
  const tutorToken = makeToken();
  const newVet = {
    name: 'Dra. Inês Nova',
    email: 'ines.nova.vet@miau.pt',
    password: 'VetNova123!',
  };

  // Admin cria veterinário
  const createRes = await request.post(`${API_URL}/api/v1/admin/veterinarios`, {
    headers: { authorization: `Bearer ${adminToken}` },
    data: newVet,
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  expect(created).toMatchObject({
    name: newVet.name,
    email: newVet.email,
    ativo: true,
  });
  expect(created.id).toBeTruthy();

  // Admin lista e vê o veterinário criado
  const listRes = await request.get(`${API_URL}/api/v1/admin/veterinarios`, {
    headers: { authorization: `Bearer ${adminToken}` },
  });
  expect(listRes.status()).toBe(200);
  const vets = await listRes.json();
  expect(vets).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ email: newVet.email, name: newVet.name, ativo: true }),
    ]),
  );

  // Veterinário criado consegue login
  const loginRes = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: newVet.email, password: newVet.password },
  });
  expect(loginRes.status()).toBe(200);
  const loginPayload = await loginRes.json();
  expect(loginPayload.token).toBeTruthy();
  expect(loginPayload.user).toMatchObject({
    id: created.id,
    email: newVet.email,
    role: 'VETERINARIO',
  });

  // Não-admin não acede (TUTOR)
  const forbiddenRes = await request.get(`${API_URL}/api/v1/admin/veterinarios`, {
    headers: { authorization: `Bearer ${tutorToken}` },
  });
  expect(forbiddenRes.status()).toBe(403);

  // Registo público não cria veterinário (sem token / sem privilégios)
  const publicAttempt = {
    name: 'Vet Intruso',
    email: 'intruso.vet@miau.pt',
    password: 'Intruso123!',
  };
  const noAuthRes = await request.post(`${API_URL}/api/v1/admin/veterinarios`, {
    data: publicAttempt,
  });
  expect(noAuthRes.status()).toBe(401);

  const tutorAttemptRes = await request.post(`${API_URL}/api/v1/admin/veterinarios`, {
    headers: { authorization: `Bearer ${tutorToken}` },
    data: publicAttempt,
  });
  expect(tutorAttemptRes.status()).toBe(403);

  // Confirmar que o "intruso" não foi criado
  const listAfter = await (await request.get(`${API_URL}/api/v1/admin/veterinarios`, {
    headers: { authorization: `Bearer ${adminToken}` },
  })).json();
  expect(listAfter.find((v) => v.email === publicAttempt.email)).toBeFalsy();
});
