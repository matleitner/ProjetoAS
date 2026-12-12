import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { ValidationError, UnprocessableError } from '../consultas/service.js';
import {
  findSeguradoraParceiraById,
  findTutorProfileById,
  updateTutorProfile,
} from '../../persistence/mysql.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ensureTutor(viewer) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem aceder ao perfil de tutor.');
  }
}

export async function obterPerfilTutor(viewer) {
  ensureTutor(viewer);
  const perfil = await findTutorProfileById(viewer.userId);
  if (!perfil) throw new NotFoundError('Tutor não encontrado.');
  return perfil;
}

export async function atualizarPerfilTutor(viewer, body) {
  ensureTutor(viewer);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Payload inválido.');
  }

  const { nome, name, email, contacto, seguradoraParceiraId, numeroApolice } = body;
  const finalName = typeof name === 'string' ? name : nome;
  if (typeof finalName !== 'string' || finalName.trim().length < 2) {
    throw new ValidationError('Nome do tutor é obrigatório.');
  }
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email)
      || typeof contacto !== 'string' || contacto.trim().length < 3
      || typeof seguradoraParceiraId !== 'string' || !UUID_PATTERN.test(seguradoraParceiraId)
      || typeof numeroApolice !== 'string' || numeroApolice.trim().length < 3) {
    throw new ValidationError('Dados de perfil inválidos: nome, email, contacto, seguradoraParceiraId e numeroApolice são obrigatórios.');
  }

  const seguradora = await findSeguradoraParceiraById(seguradoraParceiraId);
  if (!seguradora || !seguradora.ativa) {
    throw new UnprocessableError('Apenas seguradoras parceiras ativas podem ser associadas ao perfil.');
  }

  const updated = await updateTutorProfile({
    tutorId: viewer.userId,
    name: finalName.trim(),
    email: email.trim(),
    contacto: contacto.trim(),
    seguradoraParceiraId,
    numeroApolice: numeroApolice.trim(),
  });
  if (!updated) throw new NotFoundError('Tutor não encontrado.');
  return updated;
}
