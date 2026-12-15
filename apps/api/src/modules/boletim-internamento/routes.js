import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { ConflictError, enviarBoletimDiario, listarBoletinsTutor } from './service.js';

const ROUTE = /^\/api\/v1\/animais\/([^/]+)\/internamento\/boletins\/?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

export async function handleBoletimRoutes(req, res, url) {
  const headers = corsHeaders(req);
  const match = ROUTE.exec(url.pathname);
  if (!match) return false;

  if (req.method === 'OPTIONS') { res.writeHead(204, headers); res.end(); return true; }
  if (req.method !== 'POST' && req.method !== 'GET') { sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers); return true; }

  let auth;
  try { auth = verifyBearerToken(req.headers.authorization); }
  catch (error) { sendError(res, 401, 'Unauthorized', error instanceof AuthError ? error.message : 'Token JWT inválido.', undefined, headers); return true; }

  let animalId;
  try { animalId = decodeURIComponent(match[1]); } catch { animalId = ''; }
  if (!UUID_PATTERN.test(animalId)) { sendError(res, 404, 'Not Found', 'Animal não encontrado.', undefined, headers); return true; }

  try {
    if (req.method === 'GET') {
      const lista = await listarBoletinsTutor({ role: auth.role, tutorId: auth.tutorId, animalId });
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(lista));
      return true;
    }

    const body = await readJsonBody(req);
    const payload = await enviarBoletimDiario({
      role: auth.role,
      veterinarioId: auth.tutorId,
      animalId,
      dataBoletim: body.dataBoletim,
      notas: body.notas,
    });
    const code = payload.status === 'PENDENTE' ? 202 : 201;
    res.writeHead(code, { ...headers, 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
    return true;
  } catch (error) {
    if (error instanceof ForbiddenError) sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    else if (error instanceof NotFoundError) sendError(res, 404, 'Not Found', error.message, undefined, headers);
    else if (error instanceof ConflictError) sendError(res, 409, 'Conflict', error.message, undefined, headers);
    else { console.error('Erro ao processar boletins:', error); sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers); }
    return true;
  }
}
