import { decidirPedidoSeguradora } from './seguradora-simulator.js';

/**
 * Contrato de integração com seguradora parceira.
 * Recebe o dossiê da consulta e devolve a decisão ({estado, motivoDecisao, decididoEm}).
 * No MVP delega no simulador determinístico; em produção seria substituído por adaptador real.
 */
export async function submeterPedidoSeguradora(dossier) {
  return decidirPedidoSeguradora(dossier);
}
