const sent = [];
const alertasEnviados = [];
let failNext = false;

export function setFailNextNotification(value = true) { failNext = value; }

export async function enviarNotificacaoBoletim({ tutorId, animalId, resumo }) {
  if (failNext) {
    failNext = false;
    const err = new Error('Falha no canal de notificação.');
    err.name = 'NotificationError';
    throw err;
  }
  const record = { tutorId, animalId, resumo, sentAt: new Date().toISOString() };
  sent.push(record);
  return { ok: true, channel: 'simulated', sentAt: record.sentAt };
}

// Aviso à equipa clínica de um alerta novo (UC-03.S2). Canal simulado, como o do boletim.
export async function enviarNotificacaoAlerta({ animalId, tipo, parametro, valor, limiar, detetadoEm }) {
  const record = { animalId, tipo, parametro, valor, limiar, detetadoEm, sentAt: new Date().toISOString() };
  alertasEnviados.push(record);
  console.log(`[notificação simulada] alerta ${tipo} (${parametro} = ${valor}, limiar ${limiar}) no animal ${animalId}`);
  return { ok: true, channel: 'simulated', sentAt: record.sentAt };
}

export function getNotificacoesEnviadas() { return sent; }
export function getNotificacoesAlertaEnviadas() { return alertasEnviados; }
export function resetNotificacoes() { sent.length = 0; alertasEnviados.length = 0; failNext = false; }
