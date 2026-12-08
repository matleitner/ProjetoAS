## Context

CR-01 clarifica o CT-04.1 (UC-04.S1, capability `internamento`) já implementada/arquivada. O comportamento atual da API/UI já trata ausência de telemetria (`null` → “Sem telemetria recente.”) e previsão de alta ausente (`null` → “Não disponível”). A mudança é editorial no spec, com explicitação de cenário e alinhamento documental.

## Goals / Non-Goals

**Goals:**
- Clarificar redação do CT-04.1 (“quando disponível”, “telemetria mais recente disponível”).
- Tornar explícito o cenário “sem telemetria disponível”.
- Alinhar OpenAPI (redação + nulabilidade de `telemetriaMaisRecente`) e planejar cobertura E2E.

**Non-Goals:**
- Não alterar comportamento da aplicação/API/UI.
- Não alterar UC-03 (monitorização) nem a fonte IoT.

## Decisions

- **D1: Redação apenas.** Não há mudança funcional; código atual já compatível.
- **D2: Contrato explícito.** Marcar `telemetriaMaisRecente` como nullable no OpenAPI para refletir comportamento real (sem alterar runtime).
- **D3: Teste dedicado para ausência de telemetria.** Manter CT-04.1 happy-path; adicionar caso E2E separado para “sem telemetria disponível” (fixture/seed ou setup controlado).

## Risks / Trade-offs

- [Ambiguidade residual sobre “recente”] → Mitigação: definir como “última leitura disponível na fonte de telemetria; ausência => null/indisponível” (nota na spec/proposal).
- [Teste novo pode exigir fixture] → Mitigação: tarefa explícita para preparar dados sem leituras.

## Migration Plan

1. Atualizar spec delta (MODIFIED) e validar.
2. Alinhar OpenAPI (redação/nulabilidade) — documentação/contrato.
3. Adicionar teste E2E do cenário sem telemetria; confirmar CT-04.1 existente permanece verde.
4. Registar nota no CR.
Rollback: reverter alteração documental/spec.
