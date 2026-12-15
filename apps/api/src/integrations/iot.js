import { processarLeitura } from '../modules/monitorizacao/processamento.js';
import {
  findAnimaisMonitorizados,
  findLeiturasTelemetria,
  insertLeituraTelemetria,
} from '../persistence/mysql.js';
import { garantirSerieSimulada, gerarProximaLeitura } from './iot-simulator.js';

export async function consultarLeiturasIot(animalId, janela = {}) {
  await garantirSerieSimulada(animalId);
  return findLeiturasTelemetria(animalId, janela);
}

/**
 * Entrada de uma leitura de um dispositivo (aqui, do simulador): grava-a e
 * encaminha-a para o módulo de monitorização, que gera os alertas (Figura 2 do E5).
 */
export async function registarLeituraSimulada(leitura) {
  await insertLeituraTelemetria(leitura);
  return processarLeitura(leitura);
}

/**
 * Simulador em tempo real (RNF-02): a cada intervalo, cada animal internado com
 * dispositivo ativo recebe uma leitura nova. Desligado por omissão, porque os
 * testes E2E contam com a série determinística do seed.
 */
export function iniciarSimulacaoTempoReal(intervaloMs) {
  let aCorrer = false;

  const tick = async () => {
    if (aCorrer) return;
    aCorrer = true;
    try {
      for (const animalId of await findAnimaisMonitorizados()) {
        const [anterior] = await findLeiturasTelemetria(animalId, { limite: 1 });
        await registarLeituraSimulada(gerarProximaLeitura(animalId, anterior));
      }
    } catch (error) {
      console.error('Erro no simulador IoT em tempo real:', error);
    } finally {
      aCorrer = false;
    }
  };

  // Uma leitura por segundo no máximo: a tabela só aceita uma por animal e instante.
  const timer = setInterval(tick, Math.max(1000, intervaloMs));
  timer.unref();
  return () => clearInterval(timer);
}
