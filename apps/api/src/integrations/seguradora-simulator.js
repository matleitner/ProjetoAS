/**
 * Simulador determinístico da seguradora parceira (MVP).
 * Regra: apólices que contenham "RECUSA" ou "DENY" são recusadas; as restantes são aceites.
 */
export function decidirPedidoSeguradora(dossier) {
  const apolice = String(dossier?.apolice?.numeroApolice ?? '');
  const recusada = /RECUSA|DENY/i.test(apolice);
  return {
    estado: recusada ? 'RECUSADA' : 'ACEITE',
    motivoDecisao: recusada
      ? 'Apólice sem cobertura para o ato indicado.'
      : 'Pedido validado pela seguradora parceira.',
    decididoEm: new Date().toISOString(),
  };
}
