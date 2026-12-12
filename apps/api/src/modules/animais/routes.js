import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { config } from '../../config.js';
import { sendError } from '../../http.js';
import {
  ForbiddenError,
  NotFoundError,
  getAnimalDetails,
  getClinicalHistory,
  listAnimals,
} from './service.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ANIMAIS_LIST_ROUTE = /^\/api\/v1\/animais\/?$/;
const ANIMAL_ROUTE = /^\/api\/v1\/animais\/([^/]+)(?:\/(historico-clinico))?\/?$/;

const ALLOWED_ORIGINS = new Set([config.webOrigin, 'http://127.0.0.1:3000', 'http://localhost:3000']);

function allowedOrigin(origin) {
  if (!origin) return config.webOrigin;
  if (ALLOWED_ORIGINS.has(origin)) return origin;
  // aceita localhost/127.0.0.1 no mesmo porto (dev)
  try {
    const u = new URL(origin);
    const alt = u.hostname === 'localhost' ? '127.0.0.1' : u.hostname === '127.0.0.1' ? 'localhost' : null;
    if (alt) {
      const altOrigin = `${u.protocol}//${alt}:${u.port}`;
      if (ALLOWED_ORIGINS.has(altOrigin) || altOrigin === config.webOrigin) return origin;
    }
  } catch {
    // origem inválida: usa default
  }
  return config.webOrigin;
}

export function corsHeaders(req) {
  const origin = req?.headers?.origin;
  return {
    'access-control-allow-origin': allowedOrigin(origin),
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, OPTIONS',
    vary: 'Origin',
  };
}

export async function handleAnimaisRoutes(req, res, pathname) {
  const headers = corsHeaders(req);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  if (ANIMAIS_LIST_ROUTE.test(pathname)) {
    return handleListAnimais(req, res, headers);
  }

  const match = ANIMAL_ROUTE.exec(pathname);
  if (!match) {
    return false;
  }

  if (req.method !== 'GET') {
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  }

  let viewer;
  try {
    const { tutorId, role } = verifyBearerToken(req.headers.authorization);
    viewer = { userId: tutorId, role };
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return true;
  }

  let animalId;
  try {
    animalId = decodeURIComponent(match[1]);
  } catch {
    sendError(res, 404, 'Not Found', 'Animal não encontrado.', undefined, headers);
    return true;
  }

  if (!UUID_PATTERN.test(animalId)) {
    sendError(res, 404, 'Not Found', 'Animal não encontrado.', undefined, headers);
    return true;
  }

  try {
    const payload = match[2] === 'historico-clinico'
      ? await getClinicalHistory(viewer, animalId)
      : await getAnimalDetails(viewer, animalId);

    res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
    return true;
  } catch (error) {
    if (error instanceof ForbiddenError) {
      sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    } else if (error instanceof NotFoundError) {
      sendError(res, 404, 'Not Found', error.message, undefined, headers);
    } else {
      console.error('Erro ao consultar animais:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }

    return true;
  }
}

async function handleListAnimais(req, res, headers) {
  if (req.method !== 'GET') {
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  }

  let viewer;
  try {
    const { tutorId, role } = verifyBearerToken(req.headers.authorization);
    viewer = { userId: tutorId, role };
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return true;
  }

  try {
    const animais = await listAnimals(viewer);
    res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(animais));
  } catch (error) {
    console.error('Erro ao listar animais:', error);
    sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
  }
  return true;
}
