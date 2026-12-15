import { enviarNotificacaoAlerta } from '../../integrations/notificacao.js';
import { findAlertasAtivos, findLimitesAlerta, insertAlerta } from '../../persistence/mysql.js';
import { DEFAULT_LIMITES, detetarAnomalias } from './anomalias.js';

/**
 * Processa uma leitura acabada de chegar do adaptador IoT (UC-03.S2, RNF-02):
 * compara-a com os limites do animal, regista os alertas novos e avisa a equipa
 * através do serviço de notificações (Figura 1: Alertas clínicos -> Notificações).
 * Enquanto um alerta do mesmo tipo estiver ativo, não se cria outro: um animal
 * com febre contínua gera um alerta, não um por leitura.
 * Devolve os alertas criados por esta leitura.
 */
export async function processarLeitura(leitura) {
  const limites = await findLimitesAlerta(leitura.animalId);
  const limitesEfetivos = limites.length > 0 ? limites : DEFAULT_LIMITES;

  const anomalias = detetarAnomalias([leitura], limitesEfetivos);
  if (anomalias.length === 0) return [];

  const tiposAtivos = new Set((await findAlertasAtivos(leitura.animalId)).map((alerta) => alerta.type));
  const criados = [];
  for (const anomalia of anomalias) {
    if (tiposAtivos.has(anomalia.tipo)) continue;
    const alerta = { animalId: leitura.animalId, ...anomalia };
    if (await insertAlerta(alerta)) {
      criados.push(alerta);
    }
  }

  for (const alerta of criados) {
    try {
      await enviarNotificacaoAlerta(alerta);
    } catch (error) {
      // O alerta já ficou registado e visível no dashboard; a notificação é um extra.
      console.error('Falha ao notificar alerta clínico:', error);
    }
  }

  return criados;
}
