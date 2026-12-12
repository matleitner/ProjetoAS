import {
  createAnimalForTutor,
  deleteAnimalClinica,
  findAnimalById,
  findAllAnimalsForVeterinario,
  findAnimalsByTutor,
  findClinicaAssociadaAoAnimal,
  findClinicaById,
  findClinicalHistory,
  hasTutorAnimalAssociation,
  updateAnimal as updateAnimalRow,
  upsertAnimalClinica,
} from '../../persistence/mysql.js';

export class ForbiddenError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function normalizeString(value, { required = false, field = 'campo', max = 255 } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ValidationError(`${field} é obrigatório.`);
    return null;
  }
  if (typeof value !== 'string') throw new ValidationError(`${field} inválido.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ValidationError(`${field} é obrigatório.`);
  if (trimmed.length > max) throw new ValidationError(`${field} é demasiado longo.`);
  return trimmed || null;
}

function normalizeBirthDate(value) {
  const v = normalizeString(value, { required: false, field: 'Data de nascimento', max: 10 });
  if (v === null) return null;
  if (!DATE_PATTERN.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) {
    throw new ValidationError('Data de nascimento inválida (formato AAAA-MM-DD).');
  }
  return v;
}

function normalizeWeight(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 9999.99) {
    throw new ValidationError('Peso inválido.');
  }
  return Math.round(n * 100) / 100;
}

function normalizeAnimalPayload(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Payload inválido.');
  }
  const name = normalizeString(body.name ?? body.nome, { required: !partial, field: 'Nome', max: 120 });
  const species = normalizeString(body.species ?? body.especie, { required: false, field: 'Espécie', max: 80 });
  const breed = normalizeString(body.breed ?? body.raca, { required: false, field: 'Raça', max: 80 });
  const birthDate = normalizeBirthDate(body.birthDate ?? body.dataNascimento);
  const weight = normalizeWeight(body.weight ?? body.peso);
  const microchip = normalizeString(body.microchip, { required: false, field: 'Microchip', max: 64 });
  const clinicalSummary = normalizeString(body.clinicalSummary ?? body.resumoClinico, { required: false, field: 'Resumo clínico', max: 5000 });

  return { name, species, breed, birthDate, weight, microchip, clinicalSummary };
}

// Veterinários consultam qualquer animal; tutores só os seus (BR-01).
async function assertCanReadAnimal({ userId, role }, animalId) {
  const animal = await findAnimalById(animalId);

  if (!animal) {
    throw new NotFoundError('Animal não encontrado.');
  }

  if (role === 'VETERINARIO') {
    return animal;
  }

  const associated = await hasTutorAnimalAssociation(userId, animalId);
  if (!associated) {
    throw new ForbiddenError('Permissão insuficiente para aceder a este animal.');
  }

  return animal;
}

export async function getAnimalDetails(viewer, animalId) {
  return assertCanReadAnimal(viewer, animalId);
}

export async function getClinicalHistory(viewer, animalId) {
  await assertCanReadAnimal(viewer, animalId);
  return findClinicalHistory(animalId);
}

export async function listAnimals({ userId, role }) {
  if (role === 'VETERINARIO') {
    return findAllAnimalsForVeterinario(userId);
  }
  return findAnimalsByTutor(userId);
}

export async function getAnimalClinica(viewer, animalId) {
  await assertCanReadAnimal(viewer, animalId);
  return findClinicaAssociadaAoAnimal(animalId);
}

export async function associarClinicaAoAnimal(viewer, animalId, clinicaId) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas o tutor pode associar uma clínica ao animal.');
  }
  const animal = await findAnimalById(animalId);
  if (!animal) throw new NotFoundError('Animal não encontrado.');
  const associated = await hasTutorAnimalAssociation(viewer.userId, animalId);
  if (!associated) {
    throw new ForbiddenError('Permissão insuficiente para associar clínica a este animal.');
  }
  const clinica = await findClinicaById(clinicaId);
  if (!clinica) throw new NotFoundError('Clínica não encontrada.');
  await upsertAnimalClinica({ animalId, clinicaId });
  return { animalId, clinicaId: clinica.id, clinicaNome: clinica.nome, clinicaCidade: clinica.cidade ?? null };
}

export async function desassociarClinicaDoAnimal(viewer, animalId) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas o tutor pode desassociar a clínica do animal.');
  }
  const animal = await findAnimalById(animalId);
  if (!animal) throw new NotFoundError('Animal não encontrado.');
  const associated = await hasTutorAnimalAssociation(viewer.userId, animalId);
  if (!associated) {
    throw new ForbiddenError('Permissão insuficiente para desassociar clínica deste animal.');
  }
  await deleteAnimalClinica(animalId);
}

export async function createAnimal(viewer, body) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem registar animais.');
  }
  const payload = normalizeAnimalPayload(body, { partial: false });
  if (!payload.name) throw new ValidationError('Nome é obrigatório.');

  return createAnimalForTutor({
    tutorId: viewer.userId,
    name: payload.name,
    species: payload.species,
    breed: payload.breed,
    birthDate: payload.birthDate,
    weight: payload.weight,
    microchip: payload.microchip,
    clinicalSummary: payload.clinicalSummary,
  });
}

export async function updateAnimal(viewer, animalId, body) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem editar animais.');
  }
  const existing = await findAnimalById(animalId);
  if (!existing) {
    throw new NotFoundError('Animal não encontrado.');
  }
  const associated = await hasTutorAnimalAssociation(viewer.userId, animalId);
  if (!associated) {
    throw new ForbiddenError('Permissão insuficiente para editar este animal.');
  }

  const payload = normalizeAnimalPayload(body, { partial: false });
  if (!payload.name) throw new ValidationError('Nome é obrigatório.');

  return updateAnimalRow({
    animalId,
    name: payload.name,
    species: payload.species,
    breed: payload.breed,
    birthDate: payload.birthDate,
    weight: payload.weight,
    microchip: payload.microchip,
    clinicalSummary: payload.clinicalSummary,
  });
}
