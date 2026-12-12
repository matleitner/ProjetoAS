import { signUserToken } from '../../auth/jwt.js';
import { verifyPassword } from '../../auth/password.js';
import { findAdminByEmail, findVeterinarioByEmail } from '../../persistence/mysql.js';

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Credenciais inválidas.');
    this.name = 'InvalidCredentialsError';
  }
}

export class InactiveAccountError extends Error {
  constructor() {
    super('A conta de veterinário está desativada.');
    this.name = 'InactiveAccountError';
  }
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export async function login({ email, password }) {
  const normalized = normalizeEmail(email);
  const plain = String(password ?? '');

  const admin = await findAdminByEmail(normalized);
  if (admin && verifyPassword(plain, admin.password_hash)) {
    const token = signUserToken({ sub: admin.id, role: 'ADMIN' });
    return { token, user: { id: admin.id, name: admin.name, email: admin.email, role: 'ADMIN' } };
  }

  const vet = await findVeterinarioByEmail(normalized);
  if (vet && verifyPassword(plain, vet.password_hash)) {
    if (!vet.ativo) throw new InactiveAccountError();
    const token = signUserToken({ sub: vet.id, role: 'VETERINARIO' });
    return { token, user: { id: vet.id, name: vet.name, email: vet.email, role: 'VETERINARIO' } };
  }

  throw new InvalidCredentialsError();
}
