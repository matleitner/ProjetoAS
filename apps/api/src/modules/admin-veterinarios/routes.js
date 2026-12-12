import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  createVeterinarioAccount,
  listVeterinarios,
  updateVeterinarioAccount,
} from './service.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LIST_ROUTE = /^\/api\/v1\/admin\/veterinarios\/?$/;
const ITEM_ROUTE = /^\/api\/v1\/admin\/veterinarios\/([^/]+)\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Payload JSON inválido.');
    err.name = 'BodyParseError';
    throw err;
  }
}

function requireAdmin(req, res, headers) {
  try {
    const auth = verifyBearerToken(req.headers.authorization);
    if (auth.role !== 'ADMIN') {
      sendError(res, 403, 'Forbidden', 'Acesso reservado a administradores.', undefined, headers);
      return null;
    }
    return auth;
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return null;
  }
}

export async function handleAdminVeterinariosRoutes(req, res, url) {
  const headers = corsHeaders(req);
  const listMatch = LIST_ROUTE.test(url.pathname);
  const itemMatch = ITEM_ROUTE.exec(url.pathname);
  if (!listMatch && !itemMatch) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  const auth = requireAdmin(req, res, headers);
  if (!auth) return true;

  try {
    if (listMatch && req.method === 'GET') {
      const payload = await listVeterinarios();
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }

    if (listMatch && req.method === 'POST') {
      const body = await readJsonBody(req);
      const payload = await createVeterinarioAccount(body);
      res.writeHead(201, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }

    if (itemMatch && req.method === 'PATCH') {
      let veterinarioId;
      try { veterinarioId = decodeURIComponent(itemMatch[1]); } catch { veterinarioId = ''; }
      if (!UUID_PATTERN.test(veterinarioId)) {
        sendError(res, 404, 'Not Found', 'Veterinário não encontrado.', undefined, headers);
        return true;
      }
      const body = await readJsonBody(req);
      const payload = await updateVeterinarioAccount(veterinarioId, body);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }

    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  } catch (error) {
    if (error instanceof ValidationError || error?.name === 'BodyParseError') {
      sendError(res, 400, 'Bad Request', error.message, undefined, headers);
    } else if (error instanceof NotFoundError) {
      sendError(res, 404, 'Not Found', error.message, undefined, headers);
    } else if (error instanceof ConflictError) {
      sendError(res, 409, 'Conflict', error.message, undefined, headers);
    } else {
      console.error('Erro na administração de veterinários:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
