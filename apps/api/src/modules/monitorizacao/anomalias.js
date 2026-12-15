export const FEVER_LIMIT_C = 39.0;

// Limites usados enquanto o veterinário não configura outros para o animal (UC-08).
export const DEFAULT_LIMITES = [
  { parameter: 'TEMPERATURE', min: 35.0, max: FEVER_LIMIT_C, unit: 'C' },
  { parameter: 'HEART_RATE', min: 60, max: 160, unit: 'bpm' },
  { parameter: 'RESPIRATORY_RATE', min: 10, max: 40, unit: 'rpm' },
];

function limitsByParameter(limites) {
  const map = new Map();
  for (const l of limites ?? []) {
    if (l && typeof l.parameter === 'string') map.set(l.parameter, l);
  }
  return map;
}

export function detetarAnomalias(leituras, limitesConfigurados) {
  const byParam = limitsByParameter(limitesConfigurados);
  const tempLimit = byParam.get('TEMPERATURE');
  const tempMax = typeof tempLimit?.max === 'number' ? tempLimit.max : FEVER_LIMIT_C;
  const tempMin = typeof tempLimit?.min === 'number' ? tempLimit.min : undefined;

  const anomalies = [];
  for (const leitura of leituras) {
    if (typeof leitura.temperatura === 'number') {
      if (leitura.temperatura > tempMax) {
        anomalies.push({
          tipo: 'FEVER',
          parametro: 'TEMPERATURE',
          valor: leitura.temperatura,
          limiar: tempMax,
          detetadoEm: leitura.recolhidaEm,
        });
      } else if (typeof tempMin === 'number' && leitura.temperatura < tempMin) {
        anomalies.push({
          tipo: 'HYPOTHERMIA',
          parametro: 'TEMPERATURE',
          valor: leitura.temperatura,
          limiar: tempMin,
          detetadoEm: leitura.recolhidaEm,
        });
      }
    }

    const hrLimit = byParam.get('HEART_RATE');
    if (hrLimit && typeof leitura.frequenciaCardiaca === 'number') {
      if (typeof hrLimit.max === 'number' && leitura.frequenciaCardiaca > hrLimit.max) {
        anomalies.push({ tipo: 'TACHYCARDIA', parametro: 'HEART_RATE', valor: leitura.frequenciaCardiaca, limiar: hrLimit.max, detetadoEm: leitura.recolhidaEm });
      } else if (typeof hrLimit.min === 'number' && leitura.frequenciaCardiaca < hrLimit.min) {
        anomalies.push({ tipo: 'BRADYCARDIA', parametro: 'HEART_RATE', valor: leitura.frequenciaCardiaca, limiar: hrLimit.min, detetadoEm: leitura.recolhidaEm });
      }
    }

    const rrLimit = byParam.get('RESPIRATORY_RATE');
    if (rrLimit && typeof leitura.frequenciaRespiratoria === 'number') {
      if (typeof rrLimit.max === 'number' && leitura.frequenciaRespiratoria > rrLimit.max) {
        anomalies.push({ tipo: 'TACHYPNEA', parametro: 'RESPIRATORY_RATE', valor: leitura.frequenciaRespiratoria, limiar: rrLimit.max, detetadoEm: leitura.recolhidaEm });
      } else if (typeof rrLimit.min === 'number' && leitura.frequenciaRespiratoria < rrLimit.min) {
        anomalies.push({ tipo: 'BRADYPNEA', parametro: 'RESPIRATORY_RATE', valor: leitura.frequenciaRespiratoria, limiar: rrLimit.min, detetadoEm: leitura.recolhidaEm });
      }
    }
  }
  return anomalies;
}
