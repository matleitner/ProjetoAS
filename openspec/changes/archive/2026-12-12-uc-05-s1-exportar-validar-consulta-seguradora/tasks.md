## 1. Dados e contrato (base)

- [x] 1.1 Atualizar `docs/api/openapi.yaml` (ADR-003) com os endpoints do design (`GET /api/v1/seguradoras`, `GET/PUT /api/v1/tutores/me/seguro`, `POST/GET /api/v1/consultas/{consultaId}/pedidos-validacao`) e schemas (perfil seguro, pedido validação, estados, erros) e verificar que o contrato cobre os cenários CT-05.1–CT-05.8.
- [x] 1.2 Criar migração/schema MySQL para seguradoras parceiras, dados de seguro do tutor (email, contacto, seguradora_parceira_id, numero_apolice) e pedidos de validação (estado, decisão, auditoria, snapshot apólice/seguradora, ligação a consulta/tutor) e verificar que o schema aplica em BD limpa.
- [x] 1.3 Atualizar seed com seguradoras parceiras de exemplo e tutores com perfil de seguro (um elegível, um sem apólice/sem parceira) e verificar `npm run db:reset` concluído com dados consistentes.

## 2. Integração seguradora (adaptador + simulador)

- [x] 2.1 Implementar contrato do adaptador `apps/api/src/integrations/seguradora.js` e simulador determinístico `apps/api/src/integrations/seguradora-simulator.js` (devolve ACEITE/RECUSADA com motivo/data) e verificar teste unitário/integração do simulador com resultado determinístico.

## 3. Perfil de seguro do tutor (CT-05.1, CT-05.2)

- [x] 3.1 Implementar persistência/serviço de perfil de seguro do tutor (ler/atualizar; validar seguradora parceira ativa) e verificar testes que cobrem CT-05.1 (perfil válido exposto) e CT-05.2 (associação a não parceira recusada).
- [x] 3.2 Implementar rotas `GET/PUT /api/v1/tutores/me/seguro` e `GET /api/v1/seguradoras` (auth TUTOR) e verificar respostas/erros conforme OpenAPI.

## 4. Submissão e decisão do pedido (CT-05.3, CT-05.4, CT-05.5, CT-05.6, CT-05.7)

- [x] 4.1 Implementar serviço de submissão: resolver perfil+parceira, validar elegibilidade (dono da consulta, apólice/parceira ativa), montar dossiê (titular/apólice, animal, consulta, auditoria), criar pedido `PENDENTE`, invocar adaptador e persistir decisão; verificar testes de serviço para CT-05.3, CT-05.4, CT-05.5.
- [x] 4.2 Implementar regras de recusa de negócio (sem apólice/parceira ativa; consulta de outro tutor) sem criar pedido e verificar testes para CT-05.6 e CT-05.7.
- [x] 4.3 Implementar rotas `POST/GET /api/v1/consultas/{consultaId}/pedidos-validacao` e verificar contrato (códigos/payloads) e controlo de acesso.

## 5. UI tutor (consulta/estado)

- [x] 5.1 Apresentar dados de seguro no perfil/área do tutor (email, contacto, seguradora, nº apólice) com origem no endpoint e verificar renderização/estados de erro.
- [x] 5.2 Adicionar ação "Submeter à seguradora" no contexto da consulta e vista do estado do pedido (PENDENTE/ACEITE/RECUSADA + motivo/data) e verificar fluxo manual ponta-a-ponta em ambiente local.

## 6. Verificação E2E e regressão

- [x] 6.1 Criar testes Playwright `tests/e2e/ct-05.*.spec.js` cobrindo CT-05.1–CT-05.8 (nomes dos testes começam por `CT-05.x`) e verificar que passam com `npx playwright test`.
- [x] 6.2 Executar regressão dos testes E2E existentes relevantes (consultas/animais) e verificar que não há regressões.

## Notas de assunção (confirmar antes de implementar)

- MVP assume submissão de consulta registada existente (agendada) — confirmar se deve limitar a "realizada".
- Dossiê inclui dados da consulta + identificação clínica base; evidência de passaporte clínico detalhada fica como evolução salvo indicação contrária.
- Simulador devolve decisão síncrona determinística para teste/demo.
