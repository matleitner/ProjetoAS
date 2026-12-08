## Context

CR-01 clarifica o CT-04.1 (UC-04.S1, capability `internamento`) já implementada/arquivada. O comportamento atual da API/UI já trata ausência de telemetria (`null` → “Sem telemetria recente.”) e previsão de alta ausente (`null` → “Não disponível”). A mudança é editorial no spec, com explicitação de cenário e alinhamento documental.

## Goals / Non-Goals

**Goals:**
- Clarificar redação do CT-04.1 (“quando disponível”, “telemetria mais recente disponível”).
- (Descartado) Cenário “sem telemetria disponível”: incoerente com o simulador IoT que garante leituras.
- Alinhar OpenAPI (redação + nulabilidade de `telemetriaMaisRecente`) e planejar cobertura E2E.

**Non-Goals:**
- Não alterar comportamento da aplicação/API/UI.
- Não alterar UC-03 (monitorização) nem a fonte IoT.

## Decisions

- **D1: Redação apenas.** Não há mudança funcional; código atual já compatível.
- **D2: Contrato explícito.** Marcar `telemetriaMaisRecente` como nullable no OpenAPI para refletir comportamento real (sem alterar runtime).
- **D3: Sem teste de ausência de telemetria.** Estado não alcançável sem mudança de lógica (simulador garante leituras); manter CT-04.1 happy-path.

## Risks / Trade-offs

- [Ambiguidade residual sobre “recente”] → Mitigação: redação “mais recente disponível” no spec/contrato; na prática o simulador garante leitura.
- [Teste novo pode exigir fixture] → N/A (cenário removido).

## Migration Plan

1. Atualizar spec delta (MODIFIED) e validar.
2. Alinhar OpenAPI (redação/nulabilidade) — documentação/contrato.
3. Adicionar teste E2E do cenário sem telemetria; confirmar CT-04.1 existente permanece verde.
4. Registar nota no CR.
Rollback: reverter alteração documental/spec.
