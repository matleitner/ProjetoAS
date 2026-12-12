import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { findConsultasForVeterinario } from '../../persistence/mysql.js';
import { corsHeaders } from '../animais/routes.js';

const AGENDA_ROUTE = /^\/api\/v1\/veterinarios\/me\/consultas\/?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Agenda do veterinário autenticado: as consultas marcadas consigo.
export async function handleAgendaRoutes(req, res, url) {
  const headers = corsHeaders(req);
  if (!AGENDA_ROUTE.test(url.pathname)) {
    return false;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  if (req.method !== 'GET') {
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  }

  let auth;
  try {
    auth = verifyBearerToken(req.headers.authorization);
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return true;
  }

  if (auth.role !== 'VETERINARIO') {
    sendError(res, 403, 'Forbidden', 'Apenas médicos veterinários têm agenda de consultas.', undefined, headers);
    return true;
  }

  const de = url.searchParams.get('de') ?? undefined;
  const ate = url.searchParams.get('ate') ?? undefined;
  if ((de && !DATE_PATTERN.test(de)) || (ate && !DATE_PATTERN.test(ate))) {
    sendError(res, 400, 'Bad Request', 'Parâmetros de e ate devem ter o formato AAAA-MM-DD.', undefined, headers);
    return true;
  }

  try {
    const consultas = await findConsultasForVeterinario(auth.tutorId, { de, ate });
    res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(consultas));
  } catch (error) {
    console.error('Erro ao consultar agenda do veterinário:', error);
    sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
  }
  return true;
}
