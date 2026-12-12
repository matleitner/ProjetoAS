import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { ConflictError, UnprocessableError, ValidationError } from '../consultas/service.js';
import {
  atualizarSeguroTutor,
  listarPedidosValidacao,
  listarSeguradoras,
  obterSeguroTutor,
  submeterPedidoValidacao,
} from './service.js';

const SEGURADORAS_ROUTE = /^\/api\/v1\/seguradoras\/?$/;
const TUTOR_SEGURO_ROUTE = /^\/api\/v1\/tutores\/me\/seguro\/?$/;
const PEDIDOS_ROUTE = /^\/api\/v1\/consultas\/([^/]+)\/pedidos-validacao\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new ValidationError('Payload JSON inválido.'); }
}

export async function handleSeguroRoutes(req, res, url) {
  const headers = corsHeaders();
  const path = url.pathname;

  const isSeguradoras = SEGURADORAS_ROUTE.test(path);
  const isTutorSeguro = TUTOR_SEGURO_ROUTE.test(path);
  const pedidosMatch = PEDIDOS_ROUTE.exec(path);
  if (!isSeguradoras && !isTutorSeguro && !pedidosMatch) return false;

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
    if (isSeguradoras) {
      if (req.method !== 'GET') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const data = await listarSeguradoras();
      res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
      return true;
    }

    if (isTutorSeguro) {
      if (req.method === 'GET') {
        const data = await obterSeguroTutor(viewer);
        res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const data = await atualizarSeguroTutor(viewer, body);
        res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    if (pedidosMatch) {
      let consultaId;
      try { consultaId = decodeURIComponent(pedidosMatch[1]); } catch { consultaId = ''; }
      if (req.method === 'GET') {
        const data = await listarPedidosValidacao(viewer, consultaId);
        res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }
      if (req.method === 'POST') {
        const data = await submeterPedidoValidacao(viewer, consultaId);
        res.writeHead(201, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    return false;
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
      console.error('Erro ao processar seguro/validação:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
