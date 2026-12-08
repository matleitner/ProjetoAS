import { consultarLeiturasIot } from '../../integrations/iot.js';
import {
  findAlertasAtivos,
  findAnimalById,
  findInternamentoByAnimal,
  findLimitesAlerta,
  hasVeterinarioAnimalAssociation,
  insertAlerta,
  replaceLimitesAlerta,
} from '../../persistence/mysql.js';
import { ForbiddenError, NotFoundError } from '../animais/service.js';
import { detetarAnomalias } from './anomalias.js';

const PARAMETROS_VALIDOS = new Set(['TEMPERATURE', 'HEART_RATE', 'RESPIRATORY_RATE']);
const DEFAULT_LIMITES = [
  { parameter: 'TEMPERATURE', min: 35.0, max: 39.0, unit: 'C' },
  { parameter: 'HEART_RATE', min: 60, max: 160, unit: 'bpm' },
  { parameter: 'RESPIRATORY_RATE', min: 10, max: 40, unit: 'rpm' },
];
const RANGES_FISIOLOGICOS = {
  TEMPERATURE: { min: 30, max: 45 },
  HEART_RATE: { min: 20, max: 250 },
  RESPIRATORY_RATE: { min: 5, max: 120 },
};

async function assertVeterinarioPodeAceder(role, veterinarioId, animalId) {
  if (role !== 'VETERINARIO') {
    throw new ForbiddenError('Apenas a equipa veterinária pode consultar dados clínicos.');
  }

  const animal = await findAnimalById(animalId);
  if (!animal) {
    throw new NotFoundError('Animal não encontrado.');
  }

  if (!(await hasVeterinarioAnimalAssociation(veterinarioId, animalId))) {
    throw new ForbiddenError('Sem permissão para aceder aos dados clínicos deste animal.');
  }

  const internamento = await findInternamentoByAnimal(animalId);
  if (!internamento || internamento.estado !== 'internado'
      || !Number(internamento.dispositivo_iot_ativo)) {
    throw new NotFoundError('Dados clínicos indisponíveis: animal sem internamento ativo ou dispositivo IoT inativo.');
  }
}

export async function getTelemetriaSerie({ role, veterinarioId, animalId, janela = {} }) {
  await assertVeterinarioPodeAceder(role, veterinarioId, animalId);
  const leituras = await consultarLeiturasIot(animalId, janela);
  return { animalId, leituras };
}

export async function getAlertasSerie({ role, veterinarioId, animalId }) {
  await assertVeterinarioPodeAceder(role, veterinarioId, animalId);

  const limites = await findLimitesAlerta(animalId);
  const limitesEfetivos = limites.length > 0 ? limites : DEFAULT_LIMITES;

  const leituras = await consultarLeiturasIot(animalId, { limite: 1000 });
  for (const anomalia of detetarAnomalias(leituras, limitesEfetivos)) {
    await insertAlerta({ animalId, ...anomalia });
  }

  const alertas = await findAlertasAtivos(animalId);
  return {
    animalId,
    anomalyState: alertas.length > 0 ? 'ANOMALOUS' : 'NORMAL',
    alerts: alertas,
    activeCount: alertas.length,
  };
}

function normalizarLimites(limites) {
  if (!Array.isArray(limites) || limites.length === 0) {
    const err = new Error('Payload inválido: "limites" deve ser uma lista não vazia.');
    err.name = 'ValidationError';
    throw err;
  }

  return limites.map((limite) => {
    const parameter = limite?.parameter;
    const min = limite?.min;
    const max = limite?.max;
    const unit = limite?.unit;
    if (!PARAMETROS_VALIDOS.has(parameter) || typeof min !== 'number' || typeof max !== 'number' || Number.isNaN(min) || Number.isNaN(max)) {
      const err = new Error('Payload inválido: cada limite deve ter parameter válido, min e max numéricos.');
      err.name = 'ValidationError';
      throw err;
    }
    if (min >= max) {
      const err = new Error('Payload inválido: min deve ser menor que max.');
      err.name = 'ValidationError';
      throw err;
    }
    const range = RANGES_FISIOLOGICOS[parameter];
    if (range && (min < range.min || max > range.max)) {
      const err = new Error(`Payload inválido: limites fora do intervalo fisiológico para ${parameter}.`);
      err.name = 'ValidationError';
      throw err;
    }
    return { parameter, min, max, unit: typeof unit === 'string' ? unit : undefined };
  });
}

export async function getLimitesAlerta({ role, veterinarioId, animalId }) {
  await assertVeterinarioPodeAceder(role, veterinarioId, animalId);
  const limites = await findLimitesAlerta(animalId);
  const source = limites.length > 0 ? limites : DEFAULT_LIMITES;
  return {
    animalId,
    limites: source.map(({ parameter, min, max, unit }) => ({ parameter, min, max, ...(unit ? { unit } : {}) })),
    ...(limites.length > 0 && limites[0].updatedAt ? { updatedAt: limites[0].updatedAt } : {}),
  };
}

export async function putLimitesAlerta({ role, veterinarioId, animalId, limites }) {
  await assertVeterinarioPodeAceder(role, veterinarioId, animalId);
  const normalizados = normalizarLimites(limites);
  const guardados = await replaceLimitesAlerta(animalId, normalizados);
  return {
    animalId,
    limites: guardados.map(({ parameter, min, max, unit }) => ({ parameter, min, max, ...(unit ? { unit } : {}) })),
    ...(guardados[0]?.updatedAt ? { updatedAt: guardados[0].updatedAt } : {}),
  };
}

export function getDefaultLimites() {
  return DEFAULT_LIMITES;
}
