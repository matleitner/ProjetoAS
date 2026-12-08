# Design: uc-07-s5-limite-diario-boletim

## Context

Ver proposal.md (Why) para a motivação e specs/boletim-internamento/spec.md para os requisitos.

Estado esperado depois do UC-07.S3 e do UC-07.S4:

- `enviarBoletimDiario` valida as notas, usa `dataHojeClinica()` (Europe/Lisbon) e `comporResumoDoDia()`, **notifica primeiro** e só depois grava em `boletins`. Em falha de notificação grava `PENDENTE` e devolve `202` (UC-07.S2).
- A tabela `boletins` não tem chave única por dia.
- Existem `GET /boletins/rascunho` (veterinário) e `GET /boletins` (tutor).
- Os testes E2E correm em série (`workers: 1`) e a base de dados só é reposta no `global-setup`. Os testes CT-07.1 a CT-07.4 criam vários boletins da Luna no mesmo dia (pela API e pela UI).

## Goals / Non-Goals

**Goals:**

- Garantir a BR-07 mesmo com envios concorrentes, sem notificar o tutor duas vezes.
- Manter o resultado observável do UC-07.S2 (`202` com `PENDENTE` e resumo preservado).
- Isolar os testes CT-07.x uns dos outros.

**Non-Goals:**

- O reenvio de boletins `PENDENTE` e a substituição do boletim do dia.

## Decisions

### D1: Verificação prévia mais chave única

- Antes de notificar, o serviço procura `findBoletimByAnimalAndDate(animalId, dataHojeClinica())`. Se existir, lança `ConflictError('O boletim diário deste animal já foi registado hoje.')`, que dá `409`.
- No `CREATE TABLE boletins` do `schema.sql`, acrescenta-se `UNIQUE KEY uq_boletim_animal_dia (animal_id, data_boletim)`. Se dois envios concorrentes passarem a verificação, o `ER_DUP_ENTRY` no `insertBoletim` é convertido em `409`.

Alternativa considerada: só a verificação na aplicação. Foi rejeitada porque não cobre envios concorrentes. Outra alternativa, um lock de linha (`SELECT … FOR UPDATE`), também foi rejeitada: a chave única é mais simples e é a própria base de dados a garantir a regra.

### D2: Gravar antes de notificar

A ordem muda de "notificar e gravar" para "gravar `PENDENTE`, notificar e atualizar para `ENVIADO`" (`updateBoletimEstado`). Se a notificação falhar, o boletim fica `PENDENTE` e a resposta é `202`, o mesmo resultado observável do UC-07.S2, confirmado pelo CT-07.2. Assim, a chave única impede a segunda notificação, porque um envio concorrente falha no `INSERT` antes de chegar a notificar.

### D3: Rascunho e apresentação

- `BoletimRascunho` ganha `jaRegistadoHoje` (boolean), calculado com a mesma função de D1.
- `apps/web/pages/boletim.js`: quando `jaRegistadoHoje` é verdadeiro, mostra o aviso "O boletim de hoje já foi registado." (`data-testid="boletim-ja-registado"`) e desativa o botão. A mensagem do `409` aparece em `boletim-status`.

### D4: Isolamento dos testes

- `tests/e2e/fixtures.js` ganha `resetDatabase()` (`spawnSync('npm', ['run', 'db:reset'])`, o mesmo comando do `global-setup`).
- Os testes CT-07.1 a CT-07.5 chamam `resetDatabase()` em `test.beforeEach`.
- Os testes que enviam um boletim pela API e outro pela UI (CT-07.1 e CT-07.3) chamam `resetDatabase()` entre as duas partes.
- O CT-07.2 não precisa de mais nada: depois do `202`, o boletim `PENDENTE` conta pela BR-07, por isso a parte da UI mostra o aviso ou o `409` em `boletim-status`, que é o que o teste verifica (visível).

Alternativa considerada: datas ou animais diferentes por teste. Foi rejeitada porque a data é do servidor (UC-07.S3) e o seed só tem um animal internado com veterinário associado.

### Módulos E5 e ADRs aplicáveis

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-07.S5 | `POST /api/v1/animais/{id}/internamento/boletins` (409 BR-07) · `GET /api/v1/animais/{id}/internamento/boletins/rascunho` (`jaRegistadoHoje`) | Apresentação (Next.js) · API REST (Node.js, `boletim-internamento`) · Domínio/Serviços · Persistência (MySQL na UE) · Integrações/Adaptadores (notificação, sem alterações) |

- [ADR-001](../../../docs/adr/ADR-001-stack.md): Next.js, Node.js, MySQL na UE e Playwright com seed determinístico.
- [ADR-003](../../../docs/adr/ADR-003-api-restful.md): toda a interação passa por `/api/v1` em `docs/api/openapi.yaml`, com JWT e validação no servidor.
- Não há desvio da arquitetura nem é preciso um ADR novo.

## Risks / Trade-offs

- [Um boletim `PENDENTE` bloqueia o dia até existir reenvio] → É intencional (o conteúdo não se perde, UC-07.S2). O reenvio fica para um slice futuro, registado como dependência conhecida.
- [Repor a base de dados em cada teste torna a suite mais lenta] → Só os testes CT-07.x o fazem (cerca de 7 resets). É aceitável com `workers: 1`.
- [Dados antigos com vários boletins por dia impedem criar a chave única] → O `schema.sql` recria a tabela (`DROP TABLE IF EXISTS boletins`) no `db:setup` e no `db:reset`, por isso não há migração de dados em dev/teste.

## Migration Plan

- Atualizar `apps/api/db/schema.sql` e aplicar com `npm run db:reset`.
- Rollback: reverter o commit. A tabela é recriada pelo `schema.sql` anterior.
