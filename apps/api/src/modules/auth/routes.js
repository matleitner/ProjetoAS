import { sendError } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { InactiveAccountError, InvalidCredentialsError, login } from './service.js';

const LOGIN_ROUTE = /^\/api\/v1\/auth\/login\/?$/;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Payload JSON inválido.');
    err.name = 'ValidationError';
    throw err;
  }
}

export async function handleAuthRoutes(req, res, url) {
  const headers = corsHeaders(req);
  if (!LOGIN_ROUTE.test(url.pathname)) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return true;
  }

  if (req.method !== 'POST') {
    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  }

  try {
    const body = await readJsonBody(req);
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      sendError(res, 400, 'Bad Request', 'Email e password são obrigatórios.', undefined, headers);
      return true;
    }

    const result = await login({ email, password });
    res.writeHead(200, { ...headers, 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(result));
    return true;
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      sendError(res, 401, 'Unauthorized', error.message, undefined, headers);
    } else if (error instanceof InactiveAccountError) {
      sendError(res, 403, 'Forbidden', error.message, undefined, headers);
    } else if (error?.name === 'ValidationError') {
      sendError(res, 400, 'Bad Request', error.message, undefined, headers);
    } else {
      console.error('Erro no login:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
