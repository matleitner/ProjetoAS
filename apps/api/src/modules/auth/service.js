import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { signUserToken } from '../../auth/jwt.js';
import {
  createTutorAccount,
  findAccountByEmail,
  findAccountById,
  findAccountBySubject,
  findAdminByEmail,
  findVeterinarioByEmail,
} from '../../persistence/mysql.js';

export class ValidationError extends Error {
  constructor(message) { super(message); this.name = 'ValidationError'; }
}
export class ConflictError extends Error {
  constructor(message) { super(message); this.name = 'ConflictError'; }
}
export class UnauthorizedError extends Error {
  constructor(message) { super(message); this.name = 'UnauthorizedError'; }
}
export class ForbiddenError extends Error {
  constructor(message) { super(message); this.name = 'ForbiddenError'; }
}
// Back-compat alias
export class InvalidCredentialsError extends UnauthorizedError {
  constructor() { super('Credenciais inválidas.'); this.name = 'InvalidCredentialsError'; }
}
export class InactiveAccountError extends ForbiddenError {
  constructor() { super('A conta de veterinário está desativada.'); this.name = 'InactiveAccountError'; }
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('base64');
  const derived = scryptSync(String(password), salt, 64).toString('base64');
  return `scrypt$${salt}$${derived}`;
}

function decodeScryptPart(value) {
  if (typeof value !== 'string' || !value) return null;
  // hex (our S2 format)
  if (/^[0-9a-f]+$/i.test(value) && value.length % 2 === 0) {
    return Buffer.from(value, 'hex');
  }
  // base64 (S1 format)
  return Buffer.from(value, 'base64');
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const expected = decodeScryptPart(hash);
  if (!expected || expected.length === 0) return false;

  // Determine salt encoding by trying to match derived key length.
  const candidates = [];
  // hex salt
  if (/^[0-9a-f]+$/i.test(salt) && salt.length % 2 === 0) candidates.push(salt); // used as string in scryptSync by our impl
  // base64 salt (string form used by S1)
  candidates.push(salt);

  for (const saltValue of candidates) {
    try {
      const derived = scryptSync(String(password), saltValue, expected.length);
      if (derived.length === expected.length && timingSafeEqual(expected, derived)) return true;
    } catch {
      // try next
    }
  }
  return false;
}

function toPublicUser(account) {
  return {
    id: account.subjectId ?? account.id,
    nome: account.nome ?? account.name ?? null,
    name: account.nome ?? account.name ?? null,
    email: account.email,
    role: account.role,
    contacto: account.contacto ?? null,
  };
}

function validateRegisterPayload(body) {
  const nome = String(body?.nome ?? '').trim();
  const email = normalizeEmail(body?.email);
  const password = String(body?.password ?? '');
  const contacto = body?.contacto === undefined || body?.contacto === null || String(body.contacto).trim() === ''
    ? null : String(body.contacto).trim();

  if (!nome) throw new ValidationError('O nome é obrigatório.');
  if (!email || !isValidEmail(email)) throw new ValidationError('O email é inválido.');
  if (password.length < 6) throw new ValidationError('A password deve ter pelo menos 6 caracteres.');
  return { nome, email, password, contacto };
}

export async function registerTutor(body) {
  const { nome, email, password, contacto } = validateRegisterPayload(body);
  const existing = await findAccountByEmail(email);
  if (existing) throw new ConflictError('Já existe uma conta com esse email.');

  const passwordHash = hashPassword(password);
  let created;
  try {
    created = await createTutorAccount({ nome, email, passwordHash, contacto });
  } catch (error) {
    if (error && error.code === 'ER_DUP_ENTRY') {
      throw new ConflictError('Já existe uma conta com esse email.');
    }
    throw error;
  }

  const account = await findAccountById(created.accountId);
  const token = signUserToken({ sub: account.subjectId, role: account.role });
  return { token, user: toPublicUser(account) };
}

export async function login(body) {
  const email = normalizeEmail(body?.email);
  const password = String(body?.password ?? '');
  if (!email || !password) throw new UnauthorizedError('Credenciais inválidas.');

  // S2: admin
  const admin = await findAdminByEmail(email);
  if (admin && verifyPassword(password, admin.password_hash)) {
    const token = signUserToken({ sub: admin.id, role: 'ADMIN' });
    return { token, user: { id: admin.id, nome: admin.name, name: admin.name, email: admin.email, role: 'ADMIN', contacto: null } };
  }

  // S2: veterinário (conta gerida)
  const vet = await findVeterinarioByEmail(email);
  if (vet && verifyPassword(password, vet.password_hash)) {
    if (!vet.ativo) throw new ForbiddenError('A conta de veterinário está desativada.');
    const token = signUserToken({ sub: vet.id, role: 'VETERINARIO' });
    return { token, user: { id: vet.id, nome: vet.name, name: vet.name, email: vet.email, role: 'VETERINARIO', contacto: null } };
  }

  // S1: conta (tutor registado)
  const account = await findAccountByEmail(email);
  if (account && verifyPassword(password, account.passwordHash)) {
    const token = signUserToken({ sub: account.subjectId, role: account.role });
    return { token, user: toPublicUser(account) };
  }

  throw new UnauthorizedError('Credenciais inválidas.');
}

export async function getMe(subjectId, role) {
  // For admins/vets managed outside accounts table, return minimal info
  const account = await findAccountBySubject(subjectId, role);
  if (!account) {
    return { id: subjectId, nome: null, name: null, email: null, role: role ?? null, contacto: null };
  }
  return toPublicUser(account);
}
