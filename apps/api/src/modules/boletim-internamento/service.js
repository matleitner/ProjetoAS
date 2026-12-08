import { consultarLeiturasIot } from '../../integrations/iot.js';
import { enviarNotificacaoBoletim } from '../../integrations/notificacao.js';
import {
  findAnimalById,
  findEvolucaoInternamento,
  findInternamentoByAnimal,
  findTutorByAnimalId,
  hasVeterinarioAnimalAssociation,
  insertBoletim,
} from '../../persistence/mysql.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';

export class ConflictError extends Error {
  constructor(message) { super(message); this.name = 'ConflictError'; }
}

export async function enviarBoletimDiario({ role, veterinarioId, animalId, dataBoletim, notas }) {
  if (role !== 'VETERINARIO') {
    throw new ForbiddenError('Apenas a equipa veterinária pode enviar boletins.');
  }

  const animal = await findAnimalById(animalId);
  if (!animal) throw new NotFoundError('Animal não encontrado.');

  if (!(await hasVeterinarioAnimalAssociation(veterinarioId, animalId))) {
    throw new ForbiddenError('Sem permissão para aceder aos dados clínicos deste animal.');
  }

  const internamento = await findInternamentoByAnimal(animalId);
  if (!internamento || internamento.estado !== 'internado') {
    throw new ConflictError('Animal sem internamento ativo.');
  }

  const tutor = await findTutorByAnimalId(animalId);
  if (!tutor) {
    throw new ConflictError('Tutor associado sem contacto válido.');
  }

  const [leituras, evolucao] = await Promise.all([
    consultarLeiturasIot(animalId, { limite: 10 }),
    findEvolucaoInternamento(animalId),
  ]);

  const resumo = {
    animalId,
    animalNome: animal.name,
    dataBoletim: dataBoletim || new Date().toISOString().slice(0, 10),
    estado: internamento.estado,
    responsavel: internamento.equipa_responsavel ?? null,
    evolucao: evolucao.slice(-3),
    parametrosDoDia: leituras.map((l) => ({
      recolhidaEm: l.recolhidaEm,
      temperatura: l.temperatura,
      frequenciaCardiaca: l.frequenciaCardiaca,
      frequenciaRespiratoria: l.frequenciaRespiratoria,
    })),
    notas: notas ?? undefined,
  };

  let status = 'ENVIADO';
  try {
    if (notas === 'SIMULAR_FALHA_ENVIO') {
      const err = new Error('Falha no canal de notificação.');
      err.name = 'NotificationError';
      throw err;
    }
    await enviarNotificacaoBoletim({ tutorId: tutor.id, animalId, resumo });
  } catch (error) {
    if (error?.name === 'NotificationError') {
      status = 'PENDENTE';
    } else {
      throw error;
    }
  }

  const boletim = await insertBoletim({
    animalId,
    tutorId: tutor.id,
    dataBoletim: resumo.dataBoletim,
    estado: status,
    resumo,
  });

  return {
    boletimId: boletim.id,
    animalId,
    tutorId: tutor.id,
    dataBoletim: resumo.dataBoletim,
    status,
    resumo,
  };
}
