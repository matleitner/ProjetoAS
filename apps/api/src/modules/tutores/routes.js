import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { UnprocessableError, ValidationError } from '../consultas/service.js';
import { atualizarPerfilTutor, obterPerfilTutor } from './service.js';

const TUTOR_ME_ROUTE = /^\/api\/v1\/tutores\/me\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new ValidationError('Payload JSON inválido.'); }
}

export async function handleTutoresRoutes(req, res, url) {
  const headers = corsHeaders(req);
  if (!TUTOR_ME_ROUTE.test(url.pathname)) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  let viewer;
  try {
    const auth = verifyBearerToken(req.headers.authorization);
    viewer = { userId: auth.tutorId, role: auth.role };
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return true;
  }

  try {
    if (req.method === 'GET') {
      const data = await obterPerfilTutor(viewer);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
      return true;
    }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const data = await atualizarPerfilTutor(viewer, body);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
      return true;
    }
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  } catch (error) {
    if (error instanceof ValidationError) {
      sendError(res, 400, 'Bad Request', error.message, undefined, headers);
    } else if (error instanceof ForbiddenError) {
      sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    } else if (error instanceof NotFoundError) {
      sendError(res, 404, 'Not Found', error.message, undefined, headers);
    } else if (error instanceof UnprocessableError) {
      sendError(res, 422, 'Unprocessable Entity', error.message, undefined, headers);
    } else {
      console.error('Erro ao processar perfil do tutor:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
