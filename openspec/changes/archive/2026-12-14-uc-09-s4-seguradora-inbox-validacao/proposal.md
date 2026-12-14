# Proposal: uc-09-s4-seguradora-inbox-validacao

## Why

O objetivo do UC-09.S4 é que a seguradora parceira se autentique e receba pedidos de validação numa caixa de entrada (inbox) quando a consulta do tutor associado é concluída. Hoje (UC-05.S1/S2) o tutor submete manualmente o pedido e o simulador decide imediatamente (ACEITE/RECUSADA). Com esta slice, o pedido é gerado automaticamente no momento da conclusão da consulta (quando o PDF já existe) e a seguradora pode consultar o dossiê, ver/descarregar o PDF e registar a sua própria decisão (ACEITE/RECUSADA com motivo), com isolamento rígido por seguradora parceira.

## What Changes

- **Auth/RBAC:** papel `SEGURADORA` real com login via JWT (`role: 'SEGURADORA'`), 1 conta por seguradora parceira (reusa `id` da `seguradoras_parceiras` como `sub` do token). Sem registo público de seguradora.
- **Fluxo:** quando a consulta é concluída (ponto em que o PDF já existe), gera-se automaticamente um pedido `PENDENTE` para a inbox da seguradora parceira associada ao tutor.
- **API (OpenAPI + código):** novos endpoints para a seguradora:
  - `GET /api/v1/seguradoras/me/pedidos-validacao` — listar pedidos da sua seguradora;
  - `GET /api/v1/seguradoras/me/pedidos-validacao/{pedidoId}` — ver detalhe/dossiê;
  - `GET /api/v1/seguradoras/me/pedidos-validacao/{pedidoId}/documento/pdf` — descarregar/ver PDF da consulta (reutiliza o documento de consulta com autorização para SEGURADORA dona do pedido);
  - `POST /api/v1/seguradoras/me/pedidos-validacao/{pedidoId}/decisao` — registar decisão ACEITE/RECUSADA com motivo.
- **Web:** página "Inbox Seguradora" (`/seguradora`) visível só a `SEGURADORA`; lista tipo caixa de entrada, detalhe do pedido, link para PDF, aceitar/recusar.
- **Segurança:** seguradora só vê pedidos da sua própria seguradora parceira (verificação de `seguradora_parceira_id` no `sub` do token).
- **Testes E2E:** `ct-09.seguradora.spec.js` com CT-09.1 a CT-09.6.
- **OpenSpec:** change `uc-09-s4-seguradora-inbox-validacao`; atualizar `docs/api/openapi.yaml`, `README.md`, `openspec/specs/`.

## Capabilities

### New Capabilities

- `seguradora-inbox`: inbox de pedidos de validação para seguradoras parceiras, com dossiê, PDF e decisão.

### Modified Capabilities

- `seguro-consulta`: acrescentei geração automática de pedido na conclusão da consulta; endpoints de seguradora para listagem, detalhe, PDF e decisão.
- `auth`: suporte ao papel `SEGURADORA` no JWT (`signToken` aceita `role`).

## Impact

- API REST (Node.js): `apps/api/src/auth/jwt.js`, `apps/api/src/modules/seguro/routes.js`, `apps/api/src/modules/seguro/service.js`, `apps/api/src/modules/consultas/service.js`, `apps/api/src/persistence/mysql.js`.
- Persistência (MySQL na UE): novas funções de consulta em `persistence/mysql.js`; nenhuma alteração ao schema (reusa `pedidos_validacao_consulta` e `consulta_documentos`).
- Apresentação (Next.js): nova página `apps/web/pages/seguradora.js`; link no `apps/web/components/Layout.js`; perfis de seguradora em `apps/web/pages/login.js`.
- Contrato: `docs/api/openapi.yaml` (novos paths e schemas `PedidoValidacaoDossie`, `DecisaoSeguradoraRequest`).
- Testes: `tests/e2e/ct-09.seguradora.spec.js` (novo); `tests/e2e/fixtures.js` (`makeSeguradoraToken`).
- Seed: `apps/api/db/seed.sql` (consulta da Luna concluída com documento PDF).
- SRS: acrescentar UC-09.S4 e CT-09.1 a CT-09.6 na próxima entrega.

## Fora do âmbito

- Registo público de seguradora.
- CRUD de animais.
- Gestão de disponibilidades.
- Integração real com seguradora (mantém-se o simulador determinístico).
