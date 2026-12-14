import { hashPassword } from '../../auth/password.js';
import {
  createVeterinario,
  findClinicaById,
  findVeterinarioAdminById,
  listVeterinariosAdmin,
  updateVeterinarioAdmin,
} from '../../persistence/mysql.js';

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConflictError';
  }
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateName(name) {
  const v = typeof name === 'string' ? name.trim() : '';
  if (!v) throw new ValidationError('O nome é obrigatório.');
  if (v.length > 120) throw new ValidationError('O nome é demasiado longo.');
  return v;
}

function validateEmail(email) {
  const v = normalizeEmail(email);
  if (!v || !isValidEmail(v)) throw new ValidationError('O email é inválido.');
  if (v.length > 255) throw new ValidationError('O email é demasiado longo.');
  return v;
}

function validatePassword(password) {
  const v = typeof password === 'string' ? password : '';
  if (v.length < 8) throw new ValidationError('A password deve ter pelo menos 8 caracteres.');
  return v;
}

async function validateClinicaId(clinicaId) {
  if (typeof clinicaId !== 'string' || !(await findClinicaById(clinicaId))) {
    throw new ValidationError('A clínica indicada não existe.');
  }
  return clinicaId;
}

function isDuplicateEmailError(error) {
  return error && (error.code === 'ER_DUP_ENTRY' || error.errno === 1062);
}

export async function listVeterinarios() {
  return listVeterinariosAdmin();
}

export async function createVeterinarioAccount(input) {
  const name = validateName(input?.name);
  const email = validateEmail(input?.email);
  const password = validatePassword(input?.password);
  const clinicaId = input?.clinicaId === undefined ? null : await validateClinicaId(input.clinicaId);
  try {
    return await createVeterinario({ name, email, passwordHash: hashPassword(password), clinicaId });
  } catch (error) {
    if (isDuplicateEmailError(error)) throw new ConflictError('Já existe um veterinário com esse email.');
    throw error;
  }
}

export async function updateVeterinarioAccount(veterinarioId, input) {
  const existing = await findVeterinarioAdminById(veterinarioId);
  if (!existing) throw new NotFoundError('Veterinário não encontrado.');

  const patch = {};
  if (input?.name !== undefined) patch.name = validateName(input.name);
  if (input?.email !== undefined) patch.email = validateEmail(input.email);
  if (input?.password !== undefined) patch.passwordHash = hashPassword(validatePassword(input.password));
  if (input?.ativo !== undefined) {
    if (typeof input.ativo !== 'boolean') throw new ValidationError('O campo ativo deve ser booleano.');
    patch.ativo = input.ativo;
  }

  if (input?.clinicaId !== undefined) patch.clinicaId = await validateClinicaId(input.clinicaId);

  if (Object.keys(patch).length === 0) {
    throw new ValidationError('Indique pelo menos um campo para atualizar.');
  }

  try {
    return await updateVeterinarioAdmin(veterinarioId, patch);
  } catch (error) {
    if (isDuplicateEmailError(error)) throw new ConflictError('Já existe um veterinário com esse email.');
    throw error;
  }
}
