import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createTutorAccount, findAccountByEmail, findAccountById, findAccountBySubject } from '../../persistence/mysql.js';
import { signToken } from '../../auth/jwt.js';

export class ValidationError extends Error {
  constructor(message) { super(message); this.name = 'ValidationError'; }
}
export class ConflictError extends Error {
  constructor(message) { super(message); this.name = 'ConflictError'; }
}
export class UnauthorizedError extends Error {
  constructor(message) { super(message); this.name = 'UnauthorizedError'; }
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

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const derived = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, 'base64');
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}

function toPublicUser(account) {
  return {
    id: account.subjectId,
    nome: account.nome,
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
  const token = signToken(account.subjectId, { role: account.role });
  return { token, user: toPublicUser(account) };
}

export async function login(body) {
  const email = normalizeEmail(body?.email);
  const password = String(body?.password ?? '');
  if (!email || !password) throw new UnauthorizedError('Credenciais inválidas.');

  const account = await findAccountByEmail(email);
  if (!account || !verifyPassword(password, account.passwordHash)) {
    throw new UnauthorizedError('Credenciais inválidas.');
  }

  const token = signToken(account.subjectId, { role: account.role });
  return { token, user: toPublicUser(account) };
}

export async function getMe(subjectId, role) {
  const account = await findAccountBySubject(subjectId, role);
  if (!account) {
    return { id: subjectId, nome: null, email: null, role: role ?? null, contacto: null };
  }
  return toPublicUser(account);
}
