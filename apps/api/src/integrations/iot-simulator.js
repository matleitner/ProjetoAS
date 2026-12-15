import { countLeiturasTelemetria, insertLeituraTelemetria } from '../persistence/mysql.js';

const BASE_TIMESTAMP = Date.UTC(2026, 10, 27, 10, 0, 0);
const INTERVALO_MS = 5 * 60 * 1000;
const AMOSTRAS = [
  [38.5, 92, 24],
  [38.6, 94, 25],
  [38.7, 96, 26],
];

export function gerarSerieSimulada(animalId) {
  return AMOSTRAS.map(([temperatura, frequenciaCardiaca, frequenciaRespiratoria], indice) => ({
    animalId,
    recolhidaEm: new Date(BASE_TIMESTAMP + indice * INTERVALO_MS).toISOString(),
    temperatura,
    frequenciaCardiaca,
    frequenciaRespiratoria,
    sinaisVitais: { origem: 'sensor-iot' },
  }));
}

export async function garantirSerieSimulada(animalId) {
  if (await countLeiturasTelemetria(animalId) > 0) return;

  for (const leitura of gerarSerieSimulada(animalId)) {
    await insertLeituraTelemetria(leitura);
  }
}


const ANOMALOUS_TIMESTAMP = '2026-11-27T10:15:00Z';

export function gerarLeituraAnomala(animalId) {
  return {
    animalId,
    recolhidaEm: ANOMALOUS_TIMESTAMP,
    temperatura: 39.5,
    frequenciaCardiaca: 110,
    frequenciaRespiratoria: 30,
    sinaisVitais: { origem: 'sensor-iot', simulacao: 'FEVER' },
  };
}


// Valores de referência e passo máximo por leitura do simulador em tempo real.
const REFERENCIA = { temperatura: 38.6, frequenciaCardiaca: 95, frequenciaRespiratoria: 25 };
const PASSO = { temperatura: 0.15, frequenciaCardiaca: 4, frequenciaRespiratoria: 2 };

function proximoValor(anterior, referencia, passo) {
  const base = typeof anterior === 'number' ? anterior : referencia;
  // Passeio aleatório que tende a voltar ao valor de referência.
  return base + (referencia - base) * 0.2 + (Math.random() * 2 - 1) * passo;
}

/** Leitura seguinte de um sensor simulado, com o instante atual (precisão ao segundo). */
export function gerarProximaLeitura(animalId, anterior, agora = new Date()) {
  return {
    animalId,
    recolhidaEm: agora.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    temperatura: Number(proximoValor(anterior?.temperatura, REFERENCIA.temperatura, PASSO.temperatura).toFixed(1)),
    frequenciaCardiaca: Math.round(proximoValor(anterior?.frequenciaCardiaca, REFERENCIA.frequenciaCardiaca, PASSO.frequenciaCardiaca)),
    frequenciaRespiratoria: Math.round(proximoValor(anterior?.frequenciaRespiratoria, REFERENCIA.frequenciaRespiratoria, PASSO.frequenciaRespiratoria)),
    sinaisVitais: { origem: 'sensor-iot', simulacao: 'TEMPO_REAL' },
  };
}
