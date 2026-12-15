import { AuthError, verifyBearerToken } from '../../auth/jwt.js';
import { sendError, sendJson } from '../../http.js';
import { corsHeaders } from '../animais/routes.js';
import { ConflictError, ValidationError } from '../consultas/service.js';
import { NotFoundError } from '../animais/service.js';
import {
  deleteDisponibilidade,
  findAllClinicas,
  findClinicaById,
  findDisponibilidadeById,
  findDisponibilidadesByVeterinario,
  insertClinica,
  insertDisponibilidade,
  updateClinica,
} from '../../persistence/mysql.js';

const CLINICAS_ROUTE = /^\/api\/v1\/clinicas\/?$/;
const CLINICA_ITEM_ROUTE = /^\/api\/v1\/clinicas\/([^/]+)\/?$/;
const MY_DISP_ROUTE = /^\/api\/v1\/veterinarios\/me\/disponibilidades\/?$/;
const MY_DISP_ITEM_ROUTE = /^\/api\/v1\/veterinarios\/me\/disponibilidades\/([^/]+)\/?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new ValidationError('Payload demasiado grande.'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new ValidationError('Corpo JSON inválido.')); }
    });
    req.on('error', reject);
  });
}

function validateClinicaBody(body) {
  const nome = typeof body?.nome === 'string' ? body.nome.trim() : '';
  if (!nome) throw new ValidationError('O nome da clínica é obrigatório.');
  const pick = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const email = pick(body?.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError('O email da clínica é inválido.');
  }
  return { nome, morada: pick(body?.morada), cidade: pick(body?.cidade), telefone: pick(body?.telefone), email };
}

export async function handleVeterinariosRoutes(req, res, url) {
  const headers = corsHeaders(req);
  const isClinicas = CLINICAS_ROUTE.test(url.pathname);
  const clinicaItemMatch = CLINICA_ITEM_ROUTE.exec(url.pathname);
  const isMyDisp = MY_DISP_ROUTE.test(url.pathname);
  const dispItemMatch = MY_DISP_ITEM_ROUTE.exec(url.pathname);

  if (!isClinicas && !clinicaItemMatch && !isMyDisp && !dispItemMatch) return false;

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
    // /api/v1/clinicas - lista (qualquer autenticado) / criação (ADMIN)
    if (isClinicas) {
      if (req.method === 'GET') {
        const clinicas = await findAllClinicas();
        sendJson(res, 200, clinicas, headers);
        return true;
      }
      if (req.method === 'POST') {
        if (auth.role !== 'ADMIN') {
          sendError(res, 403, 'Forbidden', 'Apenas administradores podem criar clínicas.', undefined, headers);
          return true;
        }
        const body = await readJsonBody(req);
        const created = await insertClinica(validateClinicaBody(body));
        sendJson(res, 201, created, headers);
        return true;
      }
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    if (clinicaItemMatch) {
      const clinicaId = decodeURIComponent(clinicaItemMatch[1]);
      if (!UUID_PATTERN.test(clinicaId)) {
        sendError(res, 404, 'Not Found', 'Clínica não encontrada.', undefined, headers);
        return true;
      }
      if (req.method === 'GET') {
        const clinica = await findClinicaById(clinicaId);
        if (!clinica) { sendError(res, 404, 'Not Found', 'Clínica não encontrada.', undefined, headers); return true; }
        sendJson(res, 200, clinica, headers);
        return true;
      }
      if (req.method === 'PATCH') {
        if (auth.role !== 'ADMIN') {
          sendError(res, 403, 'Forbidden', 'Apenas administradores podem atualizar clínicas.', undefined, headers);
          return true;
        }
        const existing = await findClinicaById(clinicaId);
        if (!existing) { sendError(res, 404, 'Not Found', 'Clínica não encontrada.', undefined, headers); return true; }
        const body = await readJsonBody(req);
        const updated = await updateClinica(clinicaId, validateClinicaBody(body));
        sendJson(res, 200, updated, headers);
        return true;
      }
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    // Disponibilidades próprias (apenas VETERINARIO)
    if (auth.role !== 'VETERINARIO') {
      sendError(res, 403, 'Forbidden', 'Apenas médicos veterinários podem gerir disponibilidades.', undefined, headers);
      return true;
    }

    if (isMyDisp) {
      if (req.method === 'GET') {
        const items = await findDisponibilidadesByVeterinario(auth.tutorId);
        sendJson(res, 200, items, headers);
        return true;
      }
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const { dataHora } = body ?? {};
        if (typeof dataHora !== 'string' || !DATE_TIME_PATTERN.test(dataHora)) {
          throw new ValidationError('dataHora é obrigatória no formato ISO-8601 UTC (ex.: 2026-12-20T09:00:00Z).');
        }
        // O Date aceita 30 de fevereiro e passa-o para março: comparar com o texto recebido.
        const quando = new Date(dataHora);
        if (Number.isNaN(quando.getTime()) || quando.toISOString().slice(0, 19) !== dataHora.slice(0, 19)) {
          throw new ValidationError('dataHora não é uma data válida.');
        }
        if (quando.getTime() <= Date.now()) {
          throw new ValidationError('dataHora tem de ser no futuro.');
        }
        try {
          const created = await insertDisponibilidade({ veterinarioId: auth.tutorId, dataHora });
          sendJson(res, 201, created, headers);
        } catch (err) {
          if (err && err.code === 'ER_DUP_ENTRY') {
            throw new ConflictError('Já existe uma disponibilidade para esse horário.');
          }
          throw err;
        }
        return true;
      }
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
      return true;
    }

    if (dispItemMatch) {
      const disponibilidadeId = decodeURIComponent(dispItemMatch[1]);
      if (!UUID_PATTERN.test(disponibilidadeId)) {
        sendError(res, 404, 'Not Found', 'Disponibilidade não encontrada.', undefined, headers);
        return true;
      }
      if (req.method !== 'DELETE') {
        sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
        return true;
      }
      const existing = await findDisponibilidadeById(disponibilidadeId);
      if (!existing || existing.veterinarioId !== auth.tutorId) {
        throw new NotFoundError('Disponibilidade não encontrada.');
      }
      if (!(await deleteDisponibilidade(disponibilidadeId))) {
        throw new ConflictError('Não é possível remover uma disponibilidade com consulta marcada.');
      }
      res.writeHead(204, headers);
      res.end();
      return true;
    }

    sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, headers);
    return true;
  } catch (error) {
    if (error instanceof ValidationError) {
      sendError(res, 400, 'Bad Request', error.message, undefined, headers);
    } else if (error instanceof NotFoundError) {
      sendError(res, 404, 'Not Found', error.message, undefined, headers);
    } else if (error instanceof ConflictError) {
      sendError(res, 409, 'Conflict', error.message, undefined, headers);
    } else {
      console.error('Erro ao processar veterinários/disponibilidades:', error);
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, headers);
    }
    return true;
  }
}
