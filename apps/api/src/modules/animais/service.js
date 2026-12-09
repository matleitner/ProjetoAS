import {
  findAnimalById,
  findAllAnimalsForVeterinario,
  findAnimalsByTutor,
  findClinicalHistory,
  hasTutorAnimalAssociation,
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
