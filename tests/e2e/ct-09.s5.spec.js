import { expect, test } from '@playwright/test';
import {
  ANIMAL_ID, API_URL, OTHER_TUTOR_ID, TUTOR_ID, VETERINARIO_ID, WEB_URL,
  makeAdminToken, makeToken, makeVetToken,
} from './fixtures.js';

const MILO_ID = '22222222-2222-4222-8222-222222222222';
const DR_PEDRO_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'; // Vet do Porto
const DRA_MARTA_ID = VETERINARIO_ID; // Dra. Marta (Lisboa)
const CLINICA_LISBOA_ID = 'c1c1c1c1-0000-4000-8000-000000000001';
const CLINICA_PORTO_ID = 'c1c1c1c1-0000-4000-8000-000000000002';

const NOVO_SLOT_PEDRO = '2027-12-20T09:00:00Z';
const NOVO_SLOT_PEDRO_2 = '2027-12-20T09:30:00Z';

test.describe('UC-09.S5 - Clínica associada ao animal e gestão de disponibilidades', () => {
  test('CT-09.S5.1 Médico define disponibilidade e tutor vê slots da clínica associada', async ({ page, request }) => {
    // GIVEN: Dr. Pedro (médico da clínica do Porto) cria uma disponibilidade
    const vetToken = makeVetToken(DR_PEDRO_ID);
    const createRes = await request.post(`${API_URL}/api/v1/veterinarios/me/disponibilidades`, {
      headers: { Authorization: `Bearer ${vetToken}`, 'Content-Type': 'application/json' },
      data: { dataHora: NOVO_SLOT_PEDRO },
    });
    expect(createRes.status()).toBe(201);
    const createdSlot = await createRes.json();
    expect(createdSlot).toMatchObject({ veterinarioId: DR_PEDRO_ID, dataHora: NOVO_SLOT_PEDRO });

    // WHEN: Tutor Bruno associa o Milo à clínica do Porto
    const tutorBruno = makeToken(OTHER_TUTOR_ID);
    const assocRes = await request.put(`${API_URL}/api/v1/animais/${MILO_ID}/clinica`, {
      headers: { Authorization: `Bearer ${tutorBruno}`, 'Content-Type': 'application/json' },
      data: { clinicaId: CLINICA_PORTO_ID },
    });
    expect(assocRes.status()).toBe(200);
    const assocBody = await assocRes.json();
    expect(assocBody).toMatchObject({ animalId: MILO_ID, clinicaId: CLINICA_PORTO_ID, clinicaNome: 'Vet do Porto' });

    // THEN: ao listar disponibilidades para o Milo, só aparecem slots de médicos da clínica do Porto
    const listRes = await request.get(`${API_URL}/api/v1/consultas?animalId=${MILO_ID}`, {
      headers: { Authorization: `Bearer ${tutorBruno}` },
    });
    expect(listRes.status()).toBe(200);
    const slots = await listRes.json();
    const livres = slots.filter((s) => s.animalId === null);
    expect(livres.length).toBeGreaterThan(0);
    expect(livres.every((s) => s.veterinarioId === DR_PEDRO_ID)).toBe(true); // Porto só tem Dr. Pedro no seed
    expect(livres.some((s) => s.dataHora === NOVO_SLOT_PEDRO)).toBe(true);

    // AND: a UI de marcação mostra a clínica associada e o slot do Dr. Pedro
    await page.context().addCookies([{ name: 'miau_token', value: tutorBruno, url: WEB_URL }]);
    await page.goto(`${WEB_URL}/consultas?animalId=${MILO_ID}`);
    await expect(page.getByTestId('clinica-associada-consulta')).toContainText('Vet do Porto');
    await expect(page.locator(`[data-slot="${DR_PEDRO_ID}|${NOVO_SLOT_PEDRO}"]`)).toBeVisible();
    await expect(page.locator(`[data-slot^="${DRA_MARTA_ID}|"]`)).toHaveCount(0);
  });

  test('CT-09.S5.2 Associação de clínica por animal é controlada pelo tutor dono', async ({ page, request }) => {
    const tokenAna = makeToken(TUTOR_ID);
    await page.context().addCookies([{ name: 'miau_token', value: tokenAna, url: WEB_URL }]);
    await page.goto(`${WEB_URL}/?animalId=${ANIMAL_ID}`);

    // Luna começa associada à clínica de Lisboa (seed)
    await expect(page.getByTestId('clinica-associada')).toContainText('Veterinário de Lisboa');

    // Troca para Vet do Porto
    await page.getByTestId('clinica-select').selectOption(CLINICA_PORTO_ID);
    await page.getByTestId('clinica-associar').click();
    await expect(page.getByTestId('clinica-msg')).toContainText('Clínica associada com sucesso');
    await expect(page.getByTestId('clinica-associada')).toContainText('Vet do Porto');

    // API reflete associação
    const getRes = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/clinica`, {
      headers: { Authorization: `Bearer ${tokenAna}` },
    });
    expect(getRes.status()).toBe(200);
    const body = await getRes.json();
    expect(body.clinica).toMatchObject({ id: CLINICA_PORTO_ID, nome: 'Vet do Porto' });

    // Outro tutor não consegue associar
    const forbidden = await request.put(`${API_URL}/api/v1/animais/${ANIMAL_ID}/clinica`, {
      headers: { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}`, 'Content-Type': 'application/json' },
      data: { clinicaId: CLINICA_LISBOA_ID },
    });
    expect(forbidden.status()).toBe(403);

    // Repor Lisboa
    const restore = await request.put(`${API_URL}/api/v1/animais/${ANIMAL_ID}/clinica`, {
      headers: { Authorization: `Bearer ${tokenAna}`, 'Content-Type': 'application/json' },
      data: { clinicaId: CLINICA_LISBOA_ID },
    });
    expect(restore.status()).toBe(200);
  });

  test('CT-09.S5.3 Conflito de horário preservado na marcação (BR-02)', async ({ request }) => {
    const vetToken = makeVetToken(DR_PEDRO_ID);
    const tutorBruno = makeToken(OTHER_TUTOR_ID);

    await request.put(`${API_URL}/api/v1/animais/${MILO_ID}/clinica`, {
      headers: { Authorization: `Bearer ${tutorBruno}`, 'Content-Type': 'application/json' },
      data: { clinicaId: CLINICA_PORTO_ID },
    });

    const createRes = await request.post(`${API_URL}/api/v1/veterinarios/me/disponibilidades`, {
      headers: { Authorization: `Bearer ${vetToken}`, 'Content-Type': 'application/json' },
      data: { dataHora: NOVO_SLOT_PEDRO_2 },
    });
    expect(createRes.status()).toBe(201);

    const first = await request.post(`${API_URL}/api/v1/consultas`, {
      headers: { Authorization: `Bearer ${tutorBruno}`, 'Content-Type': 'application/json' },
      data: { animalId: MILO_ID, veterinarioId: DR_PEDRO_ID, dataHora: NOVO_SLOT_PEDRO_2, motivo: 'Rotina' },
    });
    expect(first.status()).toBe(201);
    const created = await first.json();
    const second = await request.post(`${API_URL}/api/v1/consultas`, {
      headers: { Authorization: `Bearer ${tutorBruno}`, 'Content-Type': 'application/json' },
      data: { animalId: MILO_ID, veterinarioId: DR_PEDRO_ID, dataHora: NOVO_SLOT_PEDRO_2, motivo: 'Duplicado' },
    });
    expect(second.status()).toBe(409);
    const conflict = await second.json();
    expect(conflict.message).toMatch(/já não está disponível/i);
    expect(conflict.details.conflictsWith).toBe(created.consultaId);
  });

  test('CT-09.S5.5 Admin cria veterinário com clínica', async ({ request }) => {
    const headers = { Authorization: `Bearer ${makeAdminToken()}` };
    const vet = { name: 'Dr. Clínica', email: 'clinica.vet@miau.pt', password: 'VetNova123!' };
    const invalida = await request.post(`${API_URL}/api/v1/admin/veterinarios`, {
      headers, data: { ...vet, clinicaId: ANIMAL_ID },
    });
    expect(invalida.status()).toBe(400);
    const criado = await request.post(`${API_URL}/api/v1/admin/veterinarios`, {
      headers, data: { ...vet, clinicaId: CLINICA_PORTO_ID },
    });
    expect(criado.status()).toBe(201);
    expect((await criado.json()).clinicaId).toBe(CLINICA_PORTO_ID);
  });

  test('CT-09.S5.6 Datas impossíveis ou passadas são recusadas', async ({ request }) => {
    for (const dataHora of ['2027-13-40T09:00:00Z', '2027-02-30T09:00:00Z', '2020-01-01T09:00:00Z']) {
      const res = await request.post(`${API_URL}/api/v1/veterinarios/me/disponibilidades`, {
        headers: { Authorization: `Bearer ${makeVetToken(DR_PEDRO_ID)}` }, data: { dataHora },
      });
      expect(res.status(), dataHora).toBe(400);
    }
  });

  test('CT-09.S5.7 Veterinário desativado não recebe marcações', async ({ request }) => {
    const admin = { Authorization: `Bearer ${makeAdminToken()}` };
    const tutor = { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}` };
    const vetUrl = `${API_URL}/api/v1/admin/veterinarios/${DR_PEDRO_ID}`;
    await request.patch(vetUrl, { headers: admin, data: { ativo: false } });
    try {
      const slots = await (await request.get(`${API_URL}/api/v1/consultas`, { headers: tutor })).json();
      expect(slots.filter((s) => s.animalId === null && s.veterinarioId === DR_PEDRO_ID)).toHaveLength(0);
      const marcar = await request.post(`${API_URL}/api/v1/consultas`, {
        headers: tutor, data: { animalId: MILO_ID, veterinarioId: DR_PEDRO_ID, dataHora: NOVO_SLOT_PEDRO },
      });
      expect(marcar.status()).toBe(404);
    } finally {
      await request.patch(vetUrl, { headers: admin, data: { ativo: true } });
    }
  });

  test('CT-09.S5.8 Veterinário de outra clínica não acede nem recebe marcações', async ({ request }) => {
    const ana = { Authorization: `Bearer ${makeToken(TUTOR_ID)}` };
    await request.put(`${API_URL}/api/v1/animais/${ANIMAL_ID}/clinica`, {
      headers: ana, data: { clinicaId: CLINICA_LISBOA_ID },
    });
    const dados = await request.get(`${API_URL}/api/v1/animais/${ANIMAL_ID}/telemetria`, {
      headers: { Authorization: `Bearer ${makeVetToken(DR_PEDRO_ID)}` },
    });
    expect(dados.status()).toBe(403);
    const marcar = await request.post(`${API_URL}/api/v1/consultas`, {
      headers: ana, data: { animalId: ANIMAL_ID, veterinarioId: DR_PEDRO_ID, dataHora: NOVO_SLOT_PEDRO },
    });
    expect(marcar.status()).toBe(400);

    // Outro tutor não descobre a clínica da Luna pelos horários.
    const alheios = await (await request.get(`${API_URL}/api/v1/consultas?animalId=${ANIMAL_ID}`, {
      headers: { Authorization: `Bearer ${makeToken(OTHER_TUTOR_ID)}` },
    })).json();
    expect(alheios.some((s) => s.clinicaId === CLINICA_PORTO_ID)).toBe(true);
  });

  test('CT-09.S5.4 Médico gere disponibilidades na UI', async ({ page }) => {
    const vetToken = makeVetToken(DR_PEDRO_ID);
    await page.context().addCookies([{ name: 'miau_token', value: vetToken, url: WEB_URL }]);
    await page.goto(`${WEB_URL}/disponibilidades`);
    await expect(page.getByRole('heading', { name: 'MIAU — Disponibilidades' })).toBeVisible();
    await page.getByTestId('disp-datetime').fill('2027-12-21T10:00');
    await page.getByTestId('disp-criar').click();
    await expect(page.getByTestId('disp-message')).toContainText('Disponibilidade criada');
    await expect(page.locator('[data-testid="disp-row"]').first()).toBeVisible();
  });
});
