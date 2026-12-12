import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError, sendJson } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ConflictError, ForbiddenError, UnauthorizedError, ValidationError, getMe, login, registerTutor } from './service.js';

const REGISTER_ROUTE = /^\/api\/v1\/auth\/register\/?$/;
const LOGIN_ROUTE = /^\/api\/v1\/auth\/login\/?$/;
const ME_ROUTE = /^\/api\/v1\/auth\/me\/?$/;
const LOGOUT_ROUTE = /^\/api\/v1\/auth\/logout\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new ValidationError('Payload JSON inválido.'); }
}

export async function handleAuthRoutes(req, res, urlOrPathname) {
  const pathname = typeof urlOrPathname === 'string' ? urlOrPathname : urlOrPathname.pathname;
  const headers = corsHeaders(req);
  const isRegister = REGISTER_ROUTE.test(pathname);
  const isLogin = LOGIN_ROUTE.test(pathname);
  const isMe = ME_ROUTE.test(pathname);
  const isLogout = LOGOUT_ROUTE.test(pathname);
  if (!isRegister && !isLogin && !isMe && !isLogout) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  try {
    if (isRegister) {
      if (req.method !== 'POST') { sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers); return true; }
      const body = await readJsonBody(req);
      const result = await registerTutor(body);
      sendJson(res, 201, result, headers);
      return true;
    }

    if (isLogin) {
      if (req.method !== 'POST') { sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers); return true; }
      const body = await readJsonBody(req);
      const result = await login(body);
      sendJson(res, 200, result, headers);
      return true;
    }

    if (isMe) {
      if (req.method !== 'GET') { sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers); return true; }
      const { tutorId, role } = verifyBearerToken(req.headers.authorization);
      const user = await getMe(tutorId, role);
      sendJson(res, 200, user, headers);
      return true;
    }

    if (isLogout) {
      if (req.method !== 'POST') { sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers); return true; }
      verifyBearerToken(req.headers.authorization);
      res.writeHead(204, headers);
      res.end();
      return true;
    }

    return false;
  } catch (error) {
    if (error instanceof ValidationError) {
      sendError(res, 400, 'Bad Request', error.message, undefined, headers);
    } else if (error instanceof ConflictError) {
      sendError(res, 409, 'Conflict', error.message, undefined, headers);
    } else if (error instanceof UnauthorizedError || error instanceof AuthError) {
      sendError(res, 401, 'Unauthorized', error.message, undefined, headers);
    } else if (error instanceof ForbiddenError) {
      sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    } else {
      console.error('Erro ao processar autenticação:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
