import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { ConflictError, UnprocessableError, ValidationError } from '../consultas/service.js';
import {
  atualizarSeguroTutor,
  listarPedidosValidacao,
  listarPedidosValidacaoSeguradora,
  listarSeguradoras,
  obterPedidoValidacaoSeguradora,
  obterSeguroTutor,
  obterPdfConsultaParaSeguradora,
  registarDecisaoSeguradora,
  submeterPedidoValidacao,
} from './service.js';

const SEGURADORAS_ROUTE = /^\/api\/v1\/seguradoras\/?$/;
const TUTOR_SEGURO_ROUTE = /^\/api\/v1\/tutores\/me\/seguro\/?$/;
const PEDIDOS_ROUTE = /^\/api\/v1\/consultas\/([^/]+)\/pedidos-validacao\/?$/;
const PEDIDOS_ME_ROUTE = /^\/api\/v1\/seguradoras\/me\/pedidos-validacao\/?$/;
const PEDIDO_ME_ROUTE = /^\/api\/v1\/seguradoras\/me\/pedidos-validacao\/([^/]+)\/?$/;
const PEDIDO_ME_PDF_ROUTE = /^\/api\/v1\/seguradoras\/me\/pedidos-validacao\/([^/]+)\/documento\/pdf\/?$/;
const PEDIDO_ME_DECISAO_ROUTE = /^\/api\/v1\/seguradoras\/me\/pedidos-validacao\/([^/]+)\/decisao\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new ValidationError('Payload JSON inválido.'); }
}

export async function handleSeguroRoutes(req, res, url) {
  const headers = corsHeaders(req);
  const path = url.pathname;

  const isSeguradoras = SEGURADORAS_ROUTE.test(path);
  const isSeguradoraMe = path.startsWith('/api/v1/seguradoras/me');
  const isTutorSeguro = TUTOR_SEGURO_ROUTE.test(path);
  const pedidosMatch = PEDIDOS_ROUTE.exec(path);
  const pedidosMeMatch = PEDIDOS_ME_ROUTE.exec(path);
  const pedidoMeMatch = PEDIDO_ME_ROUTE.exec(path);
  const pedidoMePdfMatch = PEDIDO_ME_PDF_ROUTE.exec(path);
  const pedidoMeDecisaoMatch = PEDIDO_ME_DECISAO_ROUTE.exec(path);
  if (!isSeguradoras && !isSeguradoraMe && !isTutorSeguro && !pedidosMatch && !pedidosMeMatch && !pedidoMeMatch && !pedidoMePdfMatch && !pedidoMeDecisaoMatch) return false;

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

    if (isSeguradoraMe) {
      if (viewer.role !== 'SEGURADORA') {
        sendError(res, 403, 'Forbidden', 'Apenas seguradoras parceiras podem aceder a esta área.', undefined, headers);
        return true;
      }

      if (pedidosMeMatch && req.method === 'GET') {
        const data = await listarPedidosValidacaoSeguradora(viewer.userId);
        res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }

      if (pedidoMeMatch && req.method === 'GET') {
        let pedidoId;
        try { pedidoId = decodeURIComponent(pedidoMeMatch[1]); } catch { pedidoId = ''; }
        const data = await obterPedidoValidacaoSeguradora(viewer.userId, pedidoId);
        res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
        return true;
      }

      if (pedidoMePdfMatch && req.method === 'GET') {
        let pedidoId;
        try { pedidoId = decodeURIComponent(pedidoMePdfMatch[1]); } catch { pedidoId = ''; }
        const resultado = await obterPedidoValidacaoSeguradora(viewer.userId, pedidoId);
        const data = await obterPdfConsultaParaSeguradora(viewer.userId, resultado.pedido.consultaId);
        res.writeHead(200, {
          ...headers,
          'content-type': data.mimeType,
          'content-disposition': `inline; filename="${data.filename}"`,
        });
        res.end(data.buffer);
        return true;
      }

      if (pedidoMeDecisaoMatch && req.method === 'POST') {
        let pedidoId;
        try { pedidoId = decodeURIComponent(pedidoMeDecisaoMatch[1]); } catch { pedidoId = ''; }
        const body = await readJsonBody(req);
        const data = await registarDecisaoSeguradora(viewer.userId, pedidoId, body?.estado, body?.motivoDecisao);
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
