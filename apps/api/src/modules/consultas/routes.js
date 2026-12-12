import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import {
  ConflictError,
  UnprocessableError,
  ValidationError,
  concluirConsulta,
  createConsulta,
  getConsultaDocumento,
  getConsultaDocumentoPdf,
  listConsultas,
} from './service.js';

const CONSULTAS_ROUTE = /^\/api\/v1\/consultas\/?$/;
const CONCLUIR_ROUTE = /^\/api\/v1\/consultas\/([^/]+)\/concluir\/?$/;
const DOCUMENTO_ROUTE = /^\/api\/v1\/consultas\/([^/]+)\/documento\/?$/;
const DOCUMENTO_PDF_ROUTE = /^\/api\/v1\/consultas\/([^/]+)\/documento\/pdf\/?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new ValidationError('Payload demasiado grande.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new ValidationError('Corpo JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload, headers) {
  res.writeHead(status, { ...headers, 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

export async function handleConsultasRoutes(req, res, url) {
  const headers = corsHeaders(req);
  const concluirMatch = CONCLUIR_ROUTE.exec(url.pathname);
  const documentoPdfMatch = DOCUMENTO_PDF_ROUTE.exec(url.pathname);
  const documentoMatch = DOCUMENTO_ROUTE.exec(url.pathname);
  const isBase = CONSULTAS_ROUTE.test(url.pathname);

  if (!isBase && !concluirMatch && !documentoPdfMatch && !documentoMatch) {
    return false;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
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

  try {
    if (isBase) {
      const tutorId = auth.tutorId;
      if (req.method === 'GET') {
        const filters = {};
        for (const key of ['animalId', 'veterinarioId']) {
          const value = url.searchParams.get(key);
          if (value && UUID_PATTERN.test(value)) {
            filters[key] = value;
          }
        }
        const payload = await listConsultas(tutorId, filters);
        sendJson(res, 200, payload, headers);
        return true;
      }

      if (req.method === 'POST') {
        // only tutors can book (existing behavior)
        if (auth.role !== 'TUTOR') {
          sendError(res, 403, 'Forbidden', 'Apenas tutores podem marcar consultas.', undefined, headers);
          return true;
        }
        const body = await readJsonBody(req);
        const payload = await createConsulta(tutorId, body);
        sendJson(res, 201, payload, headers);
        return true;
      }

      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    const consultaId = decodeURIComponent((concluirMatch || documentoPdfMatch || documentoMatch)[1]);

    if (concluirMatch) {
      if (req.method !== 'POST') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const body = await readJsonBody(req);
      const payload = await concluirConsulta({
        role: auth.role,
        veterinarioId: auth.tutorId,
        consultaId,
        observacoes: body?.observacoes,
      });
      sendJson(res, 200, payload, headers);
      return true;
    }

    if (documentoPdfMatch) {
      if (req.method !== 'GET') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const payload = await getConsultaDocumentoPdf(auth, consultaId);
      res.writeHead(200, {
        ...headers,
        'content-type': payload.mimeType,
        'content-disposition': `inline; filename="${payload.filename}"`,
      });
      res.end(payload.buffer);
      return true;
    }

    if (documentoMatch) {
      if (req.method !== 'GET') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const payload = await getConsultaDocumento(auth, consultaId);
      sendJson(res, 200, payload, headers);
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
    } else if (error instanceof ConflictError) {
      sendError(res, 409, 'Conflict', error.message, error.details, headers);
    } else if (error instanceof UnprocessableError) {
      sendError(res, 422, 'Unprocessable Entity', error.message, undefined, headers);
    } else {
      console.error('Erro ao processar consultas:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
