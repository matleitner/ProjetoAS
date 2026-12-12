import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { config } from '../../config.js';
import { sendError } from '../../http.js';
import { UnprocessableError } from '../consultas/service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  associarClinicaAoAnimal,
  createAnimal,
  desassociarClinicaDoAnimal,
  getAnimalClinica,
  getAnimalDetails,
  getClinicalHistory,
  listAnimals,
  updateAnimal,
} from './service.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ANIMAIS_LIST_ROUTE = /^\/api\/v1\/animais\/?$/;
const ANIMAL_CLINICA_ROUTE = /^\/api\/v1\/animais\/([^/]+)\/clinica\/?$/;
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
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    vary: 'Origin',
  };
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new ValidationError('Payload JSON inválido.'); }
}

export async function handleAnimaisRoutes(req, res, pathname) {
  const headers = corsHeaders(req);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  if (ANIMAIS_LIST_ROUTE.test(pathname)) {
    return handleListOrCreateAnimais(req, res, headers);
  }

  const clinicaMatch = ANIMAL_CLINICA_ROUTE.exec(pathname);
  if (clinicaMatch) {
    return handleAnimalClinica(req, res, headers, clinicaMatch[1]);
  }

  const match = ANIMAL_ROUTE.exec(pathname);
  if (!match) {
    return false;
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

  const isHistory = match[2] === 'historico-clinico';

  try {
    if (isHistory) {
      if (req.method !== 'GET') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const payload = await getClinicalHistory(viewer, animalId);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }

    if (req.method === 'GET') {
      const payload = await getAnimalDetails(viewer, animalId);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
      return true;
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const payload = await updateAnimal(viewer, animalId, body);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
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
      console.error('Erro ao processar animais:', error);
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

async function handleListOrCreateAnimais(req, res, headers) {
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
    if (req.method === 'GET') {
      const animais = await listAnimals(viewer);
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(animais));
      return true;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const animal = await createAnimal(viewer, body);
      res.writeHead(201, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(animal));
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
    } else {
      console.error('Erro ao listar/criar animais:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
