import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { ValidationError, ConflictError, UnprocessableError } from '../consultas/service.js';
import {
  findConsultaById,
  findPedidosValidacaoByConsulta,
  findSeguradoraParceiraById,
  findTutorSeguroById,
  insertPedidoValidacao,
  listSeguradorasParceirasAtivas,
  updatePedidoValidacaoDecision,
  updateTutorSeguro,
} from '../../persistence/mysql.js';
import { submeterPedidoSeguradora } from '../../integrations/seguradora.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listarSeguradoras() {
  return listSeguradorasParceirasAtivas();
}

export async function obterSeguroTutor(viewer) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem consultar o perfil de seguro.');
  }
  const perfil = await findTutorSeguroById(viewer.userId);
  if (!perfil) throw new NotFoundError('Tutor não encontrado.');
  return perfil;
}

export async function atualizarSeguroTutor(viewer, body) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem atualizar o perfil de seguro.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Payload inválido.');
  }
  const { email, contacto, seguradoraParceiraId, numeroApolice } = body;
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email)
      || typeof contacto !== 'string' || contacto.trim().length < 3
      || typeof seguradoraParceiraId !== 'string' || !UUID_PATTERN.test(seguradoraParceiraId)
      || typeof numeroApolice !== 'string' || numeroApolice.trim().length < 3) {
    throw new ValidationError('Dados de seguro inválidos: email, contacto, seguradoraParceiraId e numeroApolice são obrigatórios.');
  }

  const seguradora = await findSeguradoraParceiraById(seguradoraParceiraId);
  if (!seguradora || !seguradora.ativa) {
    throw new UnprocessableError('Apenas seguradoras parceiras ativas podem ser associadas ao perfil.');
  }

  const updated = await updateTutorSeguro({
    tutorId: viewer.userId,
    email: email.trim(),
    contacto: contacto.trim(),
    seguradoraParceiraId,
    numeroApolice: numeroApolice.trim(),
  });
  if (!updated) throw new NotFoundError('Tutor não encontrado.');
  return updated;
}

function buildDossie(consulta, perfil, submetidoPor) {
  return {
    pedido: { submetidoPor, submetidoEm: new Date().toISOString() },
    titular: {
      tutorId: perfil.tutorId,
      nome: perfil.nome,
      email: perfil.email,
      contacto: perfil.contacto,
    },
    apolice: {
      numeroApolice: perfil.numeroApolice,
      seguradora: perfil.seguradora,
    },
    animal: {
      id: consulta.animal_id,
      name: consulta.animal_name,
      species: consulta.animal_species,
      breed: consulta.animal_breed,
      birthDate: consulta.animal_birth_date,
      microchip: consulta.animal_microchip,
    },
    consulta: {
      consultaId: consulta.id,
      dataHora: consulta.data_hora,
      veterinario: { id: consulta.veterinario_id, name: consulta.veterinario_name },
      motivo: consulta.motivo ?? null,
    },
  };
}

export async function submeterPedidoValidacao(viewer, consultaId) {
  if (viewer.role !== 'TUTOR') {
    throw new ForbiddenError('Apenas tutores podem submeter pedidos de validação.');
  }
  if (!UUID_PATTERN.test(consultaId ?? '')) {
    throw new NotFoundError('Consulta não encontrada.');
  }

  const consulta = await findConsultaById(consultaId);
  if (!consulta) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  if (consulta.tutor_id !== viewer.userId) {
    throw new ForbiddenError('Permissão insuficiente para submeter validação desta consulta.');
  }

  const perfil = await findTutorSeguroById(viewer.userId);
  if (!perfil) {
    throw new NotFoundError('Tutor não encontrado.');
  }
  if (!perfil.seguradora || !perfil.seguradora.ativa || !perfil.numeroApolice || !perfil.email || !perfil.contacto) {
    throw new ConflictError('É necessária uma seguradora parceira ativa e nº de apólice no perfil do tutor para submeter a validação.');
  }

  const dossie = buildDossie(consulta, perfil, viewer.userId);
  const pedido = await insertPedidoValidacao({
    consultaId: consulta.id,
    tutorId: consulta.tutor_id,
    animalId: consulta.animal_id,
    seguradoraParceiraId: perfil.seguradora.id,
    numeroApolice: perfil.numeroApolice,
    estado: 'PENDENTE',
    motivoDecisao: null,
    decididoEm: null,
    submetidoPor: viewer.userId,
  });

  const decisao = await submeterPedidoSeguradora(dossie);
  return updatePedidoValidacaoDecision({
    pedidoId: pedido.pedidoId,
    consultaId: consulta.id,
    estado: decisao.estado ?? 'PENDENTE',
    motivoDecisao: decisao.motivoDecisao ?? null,
    decididoEm: decisao.decididoEm ?? new Date().toISOString(),
  });
}

export async function listarPedidosValidacao(viewer, consultaId) {
  if (!UUID_PATTERN.test(consultaId ?? '')) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  const consulta = await findConsultaById(consultaId);
  if (!consulta) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  if (viewer.role === 'TUTOR') {
    if (consulta.tutor_id !== viewer.userId) {
      throw new ForbiddenError('Permissão insuficiente para consultar pedidos desta consulta.');
    }
  } else if (viewer.role === 'VETERINARIO') {
    // veterinário pode consultar (leitura) - sem associação extra no MVP
  } else {
    throw new ForbiddenError('Sem permissão para consultar pedidos de validação.');
  }
  return findPedidosValidacaoByConsulta(consultaId);
}
