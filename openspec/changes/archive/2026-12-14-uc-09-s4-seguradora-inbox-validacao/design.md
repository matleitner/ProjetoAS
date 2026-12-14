# Design: uc-09-s4-seguradora-inbox-validacao

## Context

Ver proposal.md (Why) para a motivação e specs/ para os requisitos.

Estado atual relevante:

- O JWT `signToken` hardcodes `role: 'TUTOR'`; não há suporte a `SEGURADORA`.
- A tabela `pedidos_validacao_consulta` já existe (UC-05.S1/S2) com `estado ENUM('PENDENTE','ACEITE','RECUSADA')` e FK para `seguradoras_parceiras`.
- A tabela `consulta_documentos` já existe (UC-02.S3) com `pdf_blob`.
- O tutor submete pedidos via `POST /api/v1/consultas/{consultaId}/pedidos-validacao` (UC-05), que decide imediatamente pelo simulador.
- A página `/login` tem um perfil demo de seguradora que não funciona no backend.

## Goals / Non-Goals

**Goals:**

- Autenticação de seguradora com papel `SEGURADORA` no JWT.
- Auto-criação de pedido `PENDENTE` na inbox da seguradora quando a consulta é concluída (PDF já existe).
- Endpoints da seguradora: listar, detalhe/dossiê, PDF, registar decisão.
- Página web "Inbox Seguradora" só visível a `SEGURADORA`.
- Isolamento: seguradora só vê pedidos da sua própria seguradora parceira.

**Non-Goals:**

- Registo público de seguradora.
- CRUD de animais.
- Gestão de disponibilidades.
- Integração real com seguradora (mantém-se o simulador).

## Decisions

### D1: Autenticação de seguradora

O papel `SEGURADORA` usa o mesmo JWT, com `sub = seguradora_parceira.id` e `role = 'SEGURADORA'`. A função `signToken` passa a aceitar `role` nas opções. Não é criada uma tabela nova de utilizadores de seguradora; reusa-se `seguradoras_parceiras` como fonte de identidade.

### D2: Auto-criação de pedido na conclusão

Em `concluirConsulta` (consultas/service.js), após a conclusão bem-sucedida e criação do documento PDF, tenta-se criar um pedido `PENDENTE` para a seguradora parceira do tutor (se o tutor tiver perfil de seguro com seguradora ativa e nº de apólice). Erros nesta etapa são engolidos (não invalidam a conclusão).

### D3: Endpoints da seguradora

Todos os novos endpoints estão sob `/api/v1/seguradoras/me/pedidos-validacao*`:

| Método | Path | Descrição |
|--------|------|-----------|
| GET | `/api/v1/seguradoras/me/pedidos-validacao` | Lista pedidos da seguradora autenticada |
| GET | `/api/v1/seguradoras/me/pedidos-validacao/{pedidoId}` | Detalhe/dossiê do pedido |
| GET | `/api/v1/seguradoras/me/pedidos-validacao/{pedidoId}/documento/pdf` | PDF da consulta associada |
| POST | `/api/v1/seguradoras/me/pedidos-validacao/{pedidoId}/decisao` | Regista decisão ACEITE/RECUSADA com motivo |

Todos exigem `viewer.role === 'SEGURADORA'` e verificam `pedido.seguradora.id === viewer.userId`.

### D4: Dossiê

O dossiê inclui dados da consulta (estado, data/hora, motivo, concluída em), animal, tutor, veterinário e o documento (se existir) com `documentoId`, `versaoTemplate`, `emitidoEm`, `hashSha256` e `downloadUrl`.

### D5: Apresentação

Nova página Next.js `/seguradora` com SSR que carrega os pedidos da API. A lista mostra consulta, animal, tutor, apólice, estado e data. Clicar num pedido abre o dossiê com botão para descarregar PDF e (se PENDENTE) formulário para aceitar/recusar.

## Módulos E5 e ADRs aplicáveis

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-09.S4 | `GET/POST /api/v1/seguradoras/me/pedidos-validacao*` | Apresentação (Next.js) · API REST (Node.js, `seguro`) · Domínio/Serviços · Persistência (MySQL na UE) · Auth (JWT) |

- [ADR-001](../../../docs/adr/ADR-001-stack.md): Next.js, Node.js, MySQL na UE e Playwright com seed determinístico.
- [ADR-002](../../../docs/adr/ADR-002-estrategia-teste.md): Testes E2E com seed determinístico e globalSetup.
- [ADR-003](../../../docs/adr/ADR-003-api-restful.md): Toda a interação passa por `/api/v1` em `docs/api/openapi.yaml`, com JWT e validação no servidor.
- Não há desvio da arquitetura nem é preciso um ADR novo.

## Risks / Trade-offs

- [O auto-criar pedido na conclusão pode gerar pedido duplicado se o tutor também submeter manualmente] → São pedidos distintos na tabela; não há unique constraint a impedir. O fluxo principal (S4) é o auto-criar.
- [A página SSR da inbox falha se o utilizador não for SEGURADORA] → A API devolve 403 e o `getServerSideProps` mostra erro de sessão.

## Migration Plan

Não há alterações ao schema da base de dados. Rollback: reverter o commit.
