import {
  deleteAnimalClinica,
  findAnimalById,
  findAllAnimalsForVeterinario,
  findAnimalsByTutor,
  findClinicaAssociadaAoAnimal,
  findClinicaById,
  findClinicalHistory,
  hasTutorAnimalAssociation,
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
