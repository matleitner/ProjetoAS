## Why

CR-01 (alteração a capability já arquivada/implementada: `internamento`, UC-04.S1/CT-04.1) pede clarificação editorial do requisito “Consulta de estado de internamento”. O texto atual usa “(se disponível)” / “telemetria mais recente”, o que pode ser lido como ambíguo quando não existe leitura recente. O comportamento real da app já trata ausência (`previsaoAlta: null`, `telemetriaMaisRecente: null` na API; UI mostra “Não disponível” / “Sem telemetria recente.”), pelo que a mudança é de redação/clarificação e de explicitação em spec/teste — não de comportamento.

## What Changes

- Clarificar o texto do CT-04.1 (UC-04.S1) no requisito `UC-04 Estado de internamento`:
  - “previsão de alta (se disponível)” → “previsão de alta (quando disponível)”
  - “incluindo a telemetria mais recente” → “incluindo a telemetria mais recente disponível”
- Alinhar documentação de contrato (`docs/api/openapi.yaml`) (redação; e explicitar `nullable: true` para `telemetriaMaisRecente` no schema `Internamento`, coerente com o comportamento atual).
- Manter `tests/e2e/ct-04.1.spec.js` (happy path) verde.

Nota: foi considerado um cenário “sem telemetria disponível”, mas removido por coerência com o simulador IoT atual (`garantirSerieSimulada` garante leituras quando não existem).

## Capabilities

### New Capabilities
- (nenhuma)

### Modified Capabilities
- `internamento`: clarificação editorial do CT-04.1 (UC-04) e cenário explícito para ausência de telemetria disponível.

## Impact

- Spec: `openspec/specs/internamento/spec.md` (via delta MODIFIED desta change).
- Contrato: `docs/api/openapi.yaml` (redação da descrição do GET internamento; clarificação `nullable` de `telemetriaMaisRecente` no schema `Internamento`).
- Testes: `tests/e2e/ct-04.1.spec.js` (manter); novo teste/caso E2E para “sem telemetria disponível” (a definir na implementação).
- Código app/UI: sem alteração prevista (`apps/api/src/modules/internamento/service.js` e `apps/web/pages/internamentos.js` já devolvem/apresentam o estado “não disponível/sem telemetria”).
- Relação: UC-03 (monitorização) é a fonte semântica de leituras IoT; “mais recente disponível” = última leitura existente ou ausência (null) quando não há leituras.
