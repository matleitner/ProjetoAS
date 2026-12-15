import {
  findAnimalById,
  findVeterinarioById,
  hasConsultaConcluida,
  insertClinicalRecord,
} from '../../persistence/mysql.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';

const TIPOS_VALIDOS = new Set(['consultation', 'exam', 'record', 'vaccine', 'treatment', 'observation']);

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function normalizeDateTime(value) {
  if (typeof value !== 'string') return null;
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export async function createPassaporteEntry({ role, veterinarioId, animalId, payload }) {
  if (role !== 'VETERINARIO') {
    throw new ForbiddenError('Apenas a equipa veterinária pode atualizar o passaporte clínico.');
  }

  const animal = await findAnimalById(animalId);
  if (!animal) {
    throw new NotFoundError('Animal não encontrado.');
  }

  // CR-01 (BR-01): só escreve quem já teve uma consulta concluída com o animal.
  if (!(await hasConsultaConcluida(veterinarioId, animalId))) {
    throw new ForbiddenError('É necessária uma consulta anterior com este animal para registar entradas no passaporte clínico.');
  }

  const type = payload?.type;
  const date = normalizeDateTime(payload?.date);
  const description = typeof payload?.description === 'string' ? payload.description.trim() : '';
  const veterinarian = typeof payload?.veterinarian === 'string' && payload.veterinarian.trim()
    ? payload.veterinarian.trim()
    : (await findVeterinarioById(veterinarioId))?.name;

  if (!TIPOS_VALIDOS.has(type) || !date || !description) {
    throw new ValidationError('Pedido inválido: type, date e description são obrigatórios e válidos.');
  }

  return insertClinicalRecord({ animalId, type, date, description, veterinarian });
}
