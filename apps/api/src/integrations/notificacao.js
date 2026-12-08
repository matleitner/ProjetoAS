const sent = [];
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

export function getNotificacoesEnviadas() { return sent; }
export function resetNotificacoes() { sent.length = 0; failNext = false; }
