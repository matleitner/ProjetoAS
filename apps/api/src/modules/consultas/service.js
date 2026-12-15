import { ForbiddenError, NotFoundError } from '../animais/service.js';
import {
  concluirConsultaComDocumento,
  findAnimalById,
  findAvailableSlot,
  findAvailableSlots,
  findBookedConsultas,
  findBookedSlotsForVeterinario,
  findClinicaAssociadaAoAnimal,
  findConsultaById,
  findConsultaDocumentoByConsultaId,
  findConsultaDocumentoPdfByConsultaId,
  findTutorSeguroById,
  findVeterinarioById,
  findVeterinariosByClinica,
  hasTutorAnimalAssociation,
  insertConsulta,
  insertPedidoValidacao,
  slotExists,
} from '../../persistence/mysql.js';
import { buildConsultaDocumentoSnapshot, hashPdf, renderConsultaPdf } from './pdf.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const CONSULTA_DURATION_MS = 30 * 60 * 1000;

const MENSAGEM_INDISPONIVEL = 'O horário selecionado já não está disponível';

// Regra única de sobreposição (BR-02): uma consulta ocupa [início, início + 30 min).
// Devolve a consulta marcada que se sobrepõe ao horário pedido, se existir.
function findOverlappingBooking(dataHora, booked) {
  const requestedStart = Date.parse(dataHora);
  const requestedEnd = requestedStart + CONSULTA_DURATION_MS;
  return booked.find((row) => {
    const start = Date.parse(row.data_hora);
    const end = start + CONSULTA_DURATION_MS;
    return start < requestedEnd && end > requestedStart;
  });
}

async function assertNoScheduleConflict(veterinarioId, dataHora) {
  const booked = await findBookedSlotsForVeterinario(veterinarioId);
  const conflicting = findOverlappingBooking(dataHora, booked);

  if (!conflicting) return;

  const error = new ConflictError(`${MENSAGEM_INDISPONIVEL}: entra em conflito com uma consulta já agendada.`);
  error.details = { veterinarioId, dataHora, conflictsWith: conflicting.id };
  throw error;
}

// Retira dos horários livres os que se sobrepõem a consultas já marcadas do mesmo veterinário.
async function withoutOverlappingSlots(slots) {
  const veterinarioIds = [...new Set(slots.map((slot) => slot.veterinarioId))];
  const bookedByVet = new Map(await Promise.all(
    veterinarioIds.map(async (id) => [id, await findBookedSlotsForVeterinario(id)]),
  ));
  return slots.filter((slot) => !findOverlappingBooking(slot.dataHora, bookedByVet.get(slot.veterinarioId)));
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class UnprocessableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnprocessableError';
  }
}

export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConflictError';
  }
}

export async function listConsultas(tutorId, filters = {}) {
  const effectiveFilters = { ...filters };
  // UC-09.S5: quando o animal tem clínica associada, mostrar slots dos médicos dessa clínica.
  // Só o dono do animal: os horários filtrados revelam a clínica dele.
  if (filters.animalId && await hasTutorAnimalAssociation(tutorId, filters.animalId)) {
    const clinica = await findClinicaAssociadaAoAnimal(filters.animalId);
    if (clinica) {
      effectiveFilters.clinicaId = clinica.id;
      delete effectiveFilters.veterinarioId;
    }
  }
  const [slots, booked] = await Promise.all([
    findAvailableSlots(effectiveFilters).then(withoutOverlappingSlots),
    findBookedConsultas(tutorId, filters),
  ]);

  const now = Date.now();
  const futureSlots = slots.filter((slot) => Date.parse(slot.dataHora) > now);

  return [...futureSlots, ...booked];
}

export async function createConsulta(tutorId, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Payload inválido.');
  }

  const { animalId, veterinarioId, dataHora, motivo } = body;
  if (!UUID_PATTERN.test(animalId ?? '') || !UUID_PATTERN.test(veterinarioId ?? '')
      || typeof dataHora !== 'string' || !DATE_TIME_PATTERN.test(dataHora)
      || (motivo !== undefined && typeof motivo !== 'string')) {
    throw new ValidationError('ConsultaRequest inválido: animalId, veterinarioId e dataHora são obrigatórios.');
  }

  const animal = await findAnimalById(animalId);
  if (!animal) {
    throw new NotFoundError('Animal não encontrado.');
  }
  if (!(await hasTutorAnimalAssociation(tutorId, animalId))) {
    throw new ForbiddenError('Permissão insuficiente para marcar consulta para este animal.');
  }

  const veterinario = await findVeterinarioById(veterinarioId);
  if (!veterinario?.ativo) {
    throw new NotFoundError('Serviço veterinário não encontrado.');
  }

  // UC-09.S5: se o animal tem clínica associada, o médico tem de pertencer a essa clínica.
  const clinica = await findClinicaAssociadaAoAnimal(animalId);
  if (clinica) {
    const vets = await findVeterinariosByClinica(clinica.id);
    if (!vets.some((v) => v.id === veterinarioId)) {
      throw new ValidationError('O veterinário selecionado não pertence à clínica associada ao animal.');
    }
  }

  await assertNoScheduleConflict(veterinarioId, dataHora);

  const slot = await findAvailableSlot(veterinarioId, dataHora);
  if (!slot) {
    if (await slotExists(veterinarioId, dataHora)) {
      throw new ConflictError(`${MENSAGEM_INDISPONIVEL}: já se encontra ocupado.`);
    }
    throw new UnprocessableError('O horário selecionado não está disponível para marcação.');
  }

  return insertConsulta({ tutorId, animalId, veterinarioId, dataHora, motivo, slotId: slot.id });
}


function ensureUuid(value) {
  return UUID_PATTERN.test(value ?? '');
}

export async function concluirConsulta({ role, veterinarioId, consultaId, observacoes }) {
  if (role !== 'VETERINARIO') {
    throw new ForbiddenError('Apenas médicos veterinários podem concluir consultas.');
  }
  if (!ensureUuid(consultaId)) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  if (typeof observacoes !== 'string' || !observacoes.trim()) {
    throw new ValidationError('As observações de conclusão são obrigatórias.');
  }

  const consulta = await findConsultaById(consultaId);
  if (!consulta) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  if (consulta.veterinario_id !== veterinarioId) {
    throw new ForbiddenError('Sem permissão para concluir esta consulta.');
  }
  if (consulta.estado === 'CONCLUIDA') {
    throw new ConflictError('A consulta já se encontra concluída.');
  }
  if (Date.parse(consulta.data_hora) > Date.now()) {
    throw new ConflictError('A consulta ainda não ocorreu e não pode ser concluída antes da data agendada.');
  }

  const concluidaEm = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const snapshotBase = {
    ...consulta,
    observacoes_conclusao: observacoes.trim(),
    concluida_em: concluidaEm,
  };
  const snapshot = buildConsultaDocumentoSnapshot(snapshotBase);
  snapshot.emitidoEm = concluidaEm; // alinhado com a conclusão
  const pdfBuffer = renderConsultaPdf(snapshot);
  const hashSha256 = hashPdf(pdfBuffer);

  const result = await concluirConsultaComDocumento({
    consultaId,
    observacoes: observacoes.trim(),
    concluidaEm,
    documento: {
      id: snapshot.documentoId,
      animalId: consulta.animal_id,
      veterinarioId: consulta.veterinario_id,
      versaoTemplate: snapshot.versaoTemplate,
      emitidoEm: concluidaEm,
      hashSha256,
      pdfBlob: pdfBuffer,
      mimeType: 'application/pdf',
    },
  });

  if (!result.updated) {
    // race/idempotency guard
    const fresh = await findConsultaById(consultaId);
    if (fresh?.estado === 'CONCLUIDA') {
      throw new ConflictError('A consulta já se encontra concluída.');
    }
    throw new ConflictError('Não foi possível concluir a consulta.');
  }

  // Auto-criar pedido de validação para a seguradora do tutor (se aplicável).
  // Não deve falhar a conclusão da consulta quando não existe perfil de seguro.
  try {
    const perfil = await findTutorSeguroById(consulta.tutor_id);
    if (perfil?.seguradora?.ativa && perfil.numeroApolice) {
      await insertPedidoValidacao({
        consultaId: consulta.id,
        tutorId: consulta.tutor_id,
        animalId: consulta.animal_id,
        seguradoraParceiraId: perfil.seguradora.id,
        numeroApolice: perfil.numeroApolice,
        estado: 'PENDENTE',
        motivoDecisao: null,
        decididoEm: null,
        submetidoPor: consulta.tutor_id,
      });
    }
  } catch {
    // ignorar falhas de criação de pedido: não invalidam a conclusão
  }

  return {
    consulta: {
      consultaId: consulta.id,
      animalId: consulta.animal_id,
      veterinarioId: consulta.veterinario_id,
      dataHora: consulta.data_hora,
      motivo: consulta.motivo ?? null,
      estado: 'CONCLUIDA',
      observacoesConclusao: observacoes.trim(),
      concluidaEm,
    },
    documento: {
      documentoId: snapshot.documentoId,
      consultaId,
      animalId: consulta.animal_id,
      versaoTemplate: snapshot.versaoTemplate,
      emitidoEm: concluidaEm,
      emitidoPor: consulta.veterinario_id,
      hashSha256,
      estado: 'CONCLUIDA',
      downloadUrl: `/api/v1/consultas/${consultaId}/documento/pdf`,
    },
  };
}

async function assertPodeAcederDocumento(auth, consulta) {
  if (auth.role === 'VETERINARIO') {
    if (consulta.veterinario_id !== auth.tutorId) {
      throw new ForbiddenError('Sem permissão para aceder ao documento desta consulta.');
    }
    return;
  }
  if (auth.role === 'TUTOR') {
    if (!(await hasTutorAnimalAssociation(auth.tutorId, consulta.animal_id))) {
      throw new ForbiddenError('Sem permissão para aceder ao documento desta consulta.');
    }
    return;
  }
  throw new ForbiddenError('Sem permissão para aceder ao documento desta consulta.');
}

export async function getConsultaDocumento(auth, consultaId) {
  if (!ensureUuid(consultaId)) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  const consulta = await findConsultaById(consultaId);
  if (!consulta) throw new NotFoundError('Consulta não encontrada.');
  await assertPodeAcederDocumento(auth, consulta);
  const doc = await findConsultaDocumentoByConsultaId(consultaId);
  if (!doc) throw new NotFoundError('Documento da consulta não encontrado.');
  return {
    documentoId: doc.id,
    consultaId: doc.consulta_id,
    animalId: doc.animal_id,
    versaoTemplate: doc.versao_template,
    emitidoEm: doc.emitido_em,
    emitidoPor: doc.veterinario_id,
    hashSha256: doc.hash_sha256,
    estado: 'CONCLUIDA',
    downloadUrl: `/api/v1/consultas/${consultaId}/documento/pdf`,
  };
}

export async function getConsultaDocumentoPdf(auth, consultaId) {
  if (!ensureUuid(consultaId)) {
    throw new NotFoundError('Consulta não encontrada.');
  }
  const consulta = await findConsultaById(consultaId);
  if (!consulta) throw new NotFoundError('Consulta não encontrada.');
  await assertPodeAcederDocumento(auth, consulta);
  const doc = await findConsultaDocumentoPdfByConsultaId(consultaId);
  if (!doc) throw new NotFoundError('Documento da consulta não encontrado.');
  return {
    filename: `consulta-${consultaId}-documento.pdf`,
    buffer: doc.pdf_blob,
    mimeType: doc.mime_type || 'application/pdf',
  };
}
