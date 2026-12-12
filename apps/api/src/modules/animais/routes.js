import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { config } from '../../config.js';
import { sendError } from '../../http.js';
import {
  ForbiddenError,
  NotFoundError,
  associarClinicaAoAnimal,
  desassociarClinicaDoAnimal,
  getAnimalClinica,
  getAnimalDetails,
  getClinicalHistory,
  listAnimals,
} from './service.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ANIMAIS_LIST_ROUTE = /^\/api\/v1\/animais\/?$/;
const ANIMAL_CLINICA_ROUTE = /^\/api\/v1\/animais\/([^/]+)\/clinica\/?$/;
const ANIMAL_ROUTE = /^\/api\/v1\/animais\/([^/]+)(?:\/(historico-clinico))?\/?$/;

const ALLOWED_ORIGINS = new Set([config.webOrigin, 'http://127.0.0.1:3000', 'http://localhost:3000']);

export function corsHeaders(req) {
  const origin = req?.headers?.origin;
  return {
    'access-control-allow-origin': ALLOWED_ORIGINS.has(origin) ? origin : config.webOrigin,
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
    vary: 'Origin',
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Payload demasiado grande.'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('Corpo JSON inválido.')); }
    });
    req.on('error', reject);
  });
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

  const clinicaMatch = ANIMAL_CLINICA_ROUTE.exec(pathname);
  if (clinicaMatch) {
    return handleAnimalClinica(req, res, headers, clinicaMatch[1]);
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

async function handleAnimalClinica(req, res, headers, rawId) {
  let auth;
  try {
    const { tutorId, role } = verifyBearerToken(req.headers.authorization);
    auth = { userId: tutorId, role };
  } catch (error) {
    const message = error instanceof AuthError ? error.message : 'Token JWT inválido.';
    sendError(res, 401, 'Unauthorized', message, undefined, headers);
    return true;
  }

  let animalId;
  try { animalId = decodeURIComponent(rawId); } catch {
    sendError(res, 404, 'Not Found', 'Animal não encontrado.', undefined, headers);
    return true;
  }
  if (!UUID_PATTERN.test(animalId)) {
    sendError(res, 404, 'Not Found', 'Animal não encontrado.', undefined, headers);
    return true;
  }

  try {
    if (req.method === 'GET') {
      const clinica = await getAnimalClinica(auth, animalId);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ animalId, clinica }));
      return true;
    }
    if (req.method === 'PUT') {
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendError(res, 400, 'Bad Request', e.message || 'Corpo JSON inválido.', undefined, headers);
        return true;
      }
      const clinicaId = body?.clinicaId;
      if (typeof clinicaId !== 'string' || !UUID_PATTERN.test(clinicaId)) {
        sendError(res, 400, 'Bad Request', 'clinicaId é obrigatório e deve ser um UUID.', undefined, headers);
        return true;
      }
      const payload = await associarClinicaAoAnimal(auth, animalId, clinicaId);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }
    if (req.method === 'DELETE') {
      await desassociarClinicaDoAnimal(auth, animalId);
      res.writeHead(204, headers);
      res.end();
      return true;
    }
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  } catch (error) {
    if (error instanceof ForbiddenError) {
      sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    } else if (error instanceof NotFoundError) {
      sendError(res, 404, 'Not Found', error.message, undefined, headers);
    } else {
      console.error('Erro ao gerir clínica do animal:', error);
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
