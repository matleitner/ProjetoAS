// A API devolve instantes em UTC (ISO 8601, "...Z"). A clínica trabalha na
// hora de Portugal continental, por isso tudo o que o utilizador vê ou escreve
// está em Europe/Lisbon. Os nomes dos meses são fixos (não vêm do Intl) para
// que o servidor e o browser produzam exatamente o mesmo texto.

export const FUSO = 'Europe/Lisbon';
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const partesFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Partes numéricas de um instante na hora de Lisboa. */
function partesLisboa(instante) {
  const date = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(date.getTime())) return null;
  const p = Object.fromEntries(partesFmt.formatToParts(date).map(({ type, value }) => [type, value]));
  return { ano: p.year, mes: p.month, dia: p.day, hora: p.hour, minuto: p.minute };
}

/** "10 jan 2026, 09:30" */
export function formatDataHora(iso) {
  const p = partesLisboa(iso);
  if (!p) return iso ?? '';
  return `${Number(p.dia)} ${MESES_CURTOS[Number(p.mes) - 1]} ${p.ano}, ${p.hora}:${p.minuto}`;
}

/** "09:30" */
export function formatHora(iso) {
  const p = partesLisboa(iso);
  return p ? `${p.hora}:${p.minuto}` : (iso ?? '');
}

/** "12 abr 2021" — aceita datas simples (AAAA-MM-DD) ou instantes ISO. */
export function formatData(valor) {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [ano, mes, dia] = valor.split('-');
    return `${Number(dia)} ${MESES_CURTOS[Number(mes) - 1]} ${ano}`;
  }
  const p = partesLisboa(valor);
  return p ? `${Number(p.dia)} ${MESES_CURTOS[Number(p.mes) - 1]} ${p.ano}` : (valor ?? '');
}

/** Dia do calendário em Lisboa, "AAAA-MM-DD" (para agrupar por dia). */
export function diaLisboa(instante = new Date()) {
  const p = partesLisboa(instante);
  return p ? `${p.ano}-${p.mes}-${p.dia}` : null;
}

/** Valor para <input type="datetime-local"> na hora de Lisboa: "AAAA-MM-DDTHH:mm". */
export function paraInputLocal(instante = new Date()) {
  const p = partesLisboa(instante);
  return p ? `${p.ano}-${p.mes}-${p.dia}T${p.hora}:${p.minuto}` : '';
}

/** Converte "AAAA-MM-DDTHH:mm" (hora de Lisboa) para ISO UTC "...Z". */
export function inputLocalParaIso(valor) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor ?? '');
  if (!m) return null;
  const [, ano, mes, dia, hora, minuto] = m.map(Number);
  const comoUtc = Date.UTC(ano, mes - 1, dia, hora, minuto);
  // Desvio de Lisboa nesse instante (0 no inverno, +1h no verão).
  const p = partesLisboa(comoUtc);
  const lisboaComoUtc = Date.UTC(Number(p.ano), Number(p.mes) - 1, Number(p.dia), Number(p.hora), Number(p.minuto));
  const desvio = lisboaComoUtc - comoUtc;
  return new Date(comoUtc - desvio).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** "quinta, 10 dez" — dia em Lisboa, para cabeçalhos de listas por dia. */
export function formatDiaSemana(iso) {
  const p = partesLisboa(iso);
  if (!p) return iso ?? '';
  const semana = new Date(Date.UTC(Number(p.ano), Number(p.mes) - 1, Number(p.dia))).getUTCDay();
  return `${DIAS_SEMANA[semana]}, ${Number(p.dia)} ${MESES_CURTOS[Number(p.mes) - 1]}`;
}
