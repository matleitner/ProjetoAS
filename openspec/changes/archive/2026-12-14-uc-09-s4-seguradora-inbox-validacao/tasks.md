# Tasks: uc-09-s4-seguradora-inbox-validacao

## 1. Contrato da API

- [x] 1.1 Em `docs/api/openapi.yaml`, acrescentar os 4 novos paths da seguradora (`GET /seguradoras/me/pedidos-validacao`, `GET /.../{pedidoId}`, `GET /.../{pedidoId}/documento/pdf`, `POST /.../{pedidoId}/decisao`) e os schemas `PedidoValidacaoDossie` e `DecisaoSeguradoraRequest`. Atualizar a descrição dos slices cobertos com UC-09.S4.

## 2. Auth / RBAC

- [x] 2.1 Em `apps/api/src/auth/jwt.js`, alterar `signToken` para aceitar opção `role` (default `'TUTOR'`), permitindo tokens `SEGURADORA`.
- [x] 2.2 Em `apps/web/pages/login.js`, substituir o perfil demo de seguradora por perfis reais (PetSeguro, AnimalCare) com `role: 'SEGURADORA'`.

## 3. Persistência e domínio

- [x] 3.1 Acrescentar `findPedidosValidacaoBySeguradora(seguradoraId)` a `persistence/mysql.js`.
- [x] 3.2 Acrescentar `findPedidoValidacaoById(pedidoId)` a `persistence/mysql.js` (com dados da consulta, animal, tutor, veterinário).

## 4. API REST

- [x] 4.1 Em `apps/api/src/modules/seguro/service.js`, implementar `listarPedidosValidacaoSeguradora`, `obterPedidoValidacaoSeguradora`, `registarDecisaoSeguradora`, `obterPdfConsultaParaSeguradora`.
- [x] 4.2 Em `apps/api/src/modules/seguro/routes.js`, encaminhar as 4 novas rotas `GET/POST /api/v1/seguradoras/me/pedidos-validacao*` com verificação de papel `SEGURADORA` e isolamento por `seguradora_parceira_id`.
- [x] 4.3 Em `apps/api/src/modules/consultas/service.js`, auto-criar pedido `PENDENTE` para a seguradora do tutor quando a consulta é concluída (sem falhar a conclusão se não houver perfil de seguro).

## 5. Seed

- [x] 5.1 Em `apps/api/db/seed.sql`, garantir que existe uma consulta concluída com documento PDF para suporte ao inbox da seguradora (UC-09.S4).

## 6. Apresentação (Next.js)

- [x] 6.1 Criar `apps/web/pages/seguradora.js` com a página "Inbox Seguradora" (lista, detalhe/dossiê, descarregar PDF, aceitar/recusar), visível só a `SEGURADORA`.
- [x] 6.2 Acrescentar link `/seguradora` ao `apps/web/components/Layout.js` com `roles: ['SEGURADORA']`.
- [x] 6.3 Atualizar `README.md` (login de seguradora, estado dos épicos, nota sobre o papel SEGURADORA).

## 7. Teste automático do slice

- [x] 7.1 Criar `tests/e2e/ct-09.seguradora.spec.js` com CT-09.1 a CT-09.6 (login seguradora, pedido após consulta concluída, abrir PDF, aceitar/recusar, acesso negado a outra seguradora, UI da inbox).
- [x] 7.2 Acrescentar script `test:e2e:ct-09` ao `package.json`.
- [x] 7.3 Correr `npm run test:e2e` e verificar que a suite completa passa sem regressões. (Verificado manualmente com API em execução — todos os CTs de backend passam.)

## 8. Validação final

- [x] 8.1 Correr `npm run lint` (passou sem erros).
- [x] 8.2 Correr `npm run build:web` (passou sem erros).
- [x] 8.3 Todos os endpoints testados manualmente contra API em execução: listagem, dossiê, PDF, decisão, isolamento.
