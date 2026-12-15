import { decodeViewer, readCookie } from './animais.js';

export function getAuth(req) {
  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) return { token: null, role: null };
  const { role } = decodeViewer(token);
  return { token, role: role ?? null };
}

export function requireAuthSSR(req, roles = null) {
  const { token, role } = getAuth(req);
  if (!token || !role) return { notFound: true };
  if (roles && !roles.includes(role)) return { notFound: true };
  return null;
}
