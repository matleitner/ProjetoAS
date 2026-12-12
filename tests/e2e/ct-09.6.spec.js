import { expect, test } from '@playwright/test';
import { ANIMAL_ID, API_URL, makeToken, makeVetToken } from './fixtures.js';

test('CT-09.6 Compatibilidade dev/CI com tokens e seed existentes', async ({ request }) => {
  // Tokens estilo fixture (JWT HS256 com sub/role) continuam válidos (compatibilidade CTs existentes)
  const tutorToken = makeToken();
  const vetToken = makeVetToken();

  const animalRes = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}`, {
    headers: { Authorization: `Bearer ${tutorToken}` },
  });
  expect(animalRes.status()).toBe(200);

  const vetRes = await request.get(`${API_URL}/api/v1/animais`, {
    headers: { Authorization: `Bearer ${vetToken}` },
  });
  expect(vetRes.status()).toBe(200);

  // Conta seed default consegue autenticar pelo login real
  const login = await request.post(`${API_URL}/api/v1/auth/login`, {
    data: { email: 'marta.vet@miau.pt', password: 'miau123' },
  });
  expect(login.status()).toBe(200);
  const body = await login.json();
  expect(body.user).toMatchObject({ role: 'VETERINARIO', email: 'marta.vet@miau.pt' });
});
