# Design: uc-07-s3-rascunho-notas-boletim

## Context

Ver proposal.md (Why) para a motivação e specs/boletim-internamento/spec.md para os requisitos.

Estado atual (UC-07.S1 e UC-07.S2, já arquivados):

- `apps/api/src/modules/boletim-internamento/routes.js` só aceita `POST` em `/api/v1/animais/{id}/internamento/boletins`. Qualquer outro método devolve `404`. Um corpo JSON inválido é tratado como `{}`.
- `service.js` (`enviarBoletimDiario`) exige o papel `VETERINARIO` com associação, um internamento ativo e um tutor. Compõe o `resumo` (estado, responsável, últimos 3 registos de evolução e até 10 leituras via `iot.js`), notifica através de `integrations/notificacao.js` (simulador em memória) e grava em `boletins`. A data vem de `body.dataBoletim` ou, na falta dela, do dia UTC. As notas são opcionais. A falha de envio está simulada com `notas === 'SIMULAR_FALHA_ENVIO'`.
- `apps/web/pages/boletim.js` só tem o botão "Enviar boletim diário", com a data e as notas fixas.

## Goals / Non-Goals

**Goals:**

- Rascunho, notas obrigatórias e data do servidor, sem alterar o comportamento de falha do UC-07.S2.
- Manter o ID e a intenção do CT-07.1 e do CT-07.2.

**Non-Goals:**

- A vista do tutor (S4), a BR-07 e o indicador "já enviado hoje" (S5).
- Substituir o gatilho de teste `SIMULAR_FALHA_ENVIO`. Fica como dívida técnica.

## Decisions

### D1: Endpoints

- `GET /api/v1/animais/{id}/internamento/boletins/rascunho` (só `VETERINARIO` com associação). Devolve `200` com `BoletimRascunho`: `{ animalId, dataBoletim, resumo }`, em que `resumo` tem a mesma forma do do `BoletimResponse`, sem notas. Respostas de erro: `401`, `403`, `404`, `409` (sem internamento ativo, como no POST) e `500`.
- `POST` (já existe): `requestBody.required: true`, `BoletimRequest.required: [notas]` (aparado, entre 1 e 2000 caracteres). Notas em falta ou inválidas devolvem `400` com `ValidationError`. `dataBoletim` fica `deprecated: true` e é ignorado. Não é removido, para que clientes antigos que o enviem não recebam `400`.
- A regex da rota passa a aceitar o sufixo opcional `/rascunho`. A rota `/rascunho` só aceita `GET`. Em `/boletins`, um `GET` continua a dar `404` até ao S4.

Alternativa considerada: gerar o rascunho no cliente a partir de `GET /internamento` e `GET /telemetria`. Foi rejeitada porque duplicaria no cliente a composição do resumo (a evolução e os parâmetros do dia), e porque o `GET /telemetria` exige outras permissões.

### D2: Composição partilhada e snapshot montado no servidor

A composição do `resumo` sai de `enviarBoletimDiario` para `comporResumoDoDia(animalId)`, usada pelo rascunho e pelo envio. No envio, o servidor recompõe sempre o resumo e do cliente só aceita `notas`. Assim, o rascunho é apenas uma pré-visualização e o cliente não pode alterar os dados clínicos (BR-03).

### D3: Data do servidor

A função `dataHojeClinica()` usa `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' })`, que dá `YYYY-MM-DD` sem dependência nova. É usada no rascunho e no envio. Alternativa considerada: o dia UTC, como hoje. Foi rejeitada porque, perto da meia-noite em Lisboa, o boletim ficaria com o dia errado. O S5 também depende desta data para a BR-07.

### D4: Apresentação (`apps/web/pages/boletim.js`)

- O `getServerSideProps` carrega o rascunho com o token do cookie `miau_token`. A página mostra `rascunho-data`, `rascunho-estado`, a evolução e os parâmetros (`rascunho-parametro`, com o `recolhidaEm`).
- Tem um campo `<textarea aria-label="Notas">`. A validação de notas vazias é feita no cliente e repetida no servidor. A mensagem do `400` aparece em `boletim-status`.
- Mantêm-se o nome do botão "Enviar boletim diário" e os test ids `boletim-status`, `boletim-confirmacao`, `boletim-estado`, `boletim-id` e `boletim-data`, para não partir o CT-07.2.

### D5: Testes

- `tests/e2e/fixtures.js` ganha `hojeClinica()`, a mesma regra de D3.
- O CT-07.1 passa a enviar notas pela API, a esperar `dataBoletim === hojeClinica()` e, na UI, a escrever as notas antes de enviar.
- O CT-07.2 não precisa de alterações: a API já envia notas (`SIMULAR_FALHA_ENVIO`), e na UI o clique sem notas mostra a validação em `boletim-status`, que é o que o teste verifica.
- O CT-07.3 é novo (ver tasks).

### Módulos E5 e ADRs aplicáveis

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-07.S3 | `GET /api/v1/animais/{id}/internamento/boletins/rascunho` · `POST /api/v1/animais/{id}/internamento/boletins` (alterado) | Apresentação (Next.js) · API REST (Node.js, `boletim-internamento`) · Domínio/Serviços · Integrações/Adaptadores (IoT, sem alterações) |

- [ADR-001](../../../docs/adr/ADR-001-stack.md): Next.js, Node.js, MySQL na UE e Playwright com seed determinístico.
- [ADR-003](../../../docs/adr/ADR-003-api-restful.md): toda a interação passa por `/api/v1` em `docs/api/openapi.yaml`, com JWT e validação no servidor.
- Não há desvio da arquitetura nem é preciso um ADR novo.

## Risks / Trade-offs

- [`POST` com notas obrigatórias é **BREAKING**] → Os únicos clientes (`/boletim`, CT-07.1 e CT-07.2) são atualizados ou confirmados neste change. `dataBoletim` fica `deprecated` em vez de ser removido.
- [O rascunho e o envio podem diferir se chegar uma leitura nova entretanto] → É aceitável: o boletim regista o snapshot do momento do envio (D2), e é esse que fica para o tutor.
- [Até ao S5 continua a ser possível enviar vários boletins no mesmo dia] → É conhecido e intencional: a BR-07 fica no UC-07.S5.

## Migration Plan

Não há alterações à base de dados. Rollback: reverter o commit.
