## 1. Spec

- [x] 1.1 Confirmar delta MODIFIED de `internamento` (CT-04.1) com redação C1 (“quando disponível”, “telemetria mais recente disponível”) e cenário novo “sem telemetria disponível”.
- [x] 1.2 Validar o change com `openspec validate cr01-uc04-clarificar-telemetria-ct041 --strict`.

## 2. Contrato (OpenAPI) — se aplicável

- [x] 2.1 Atualizar `docs/api/openapi.yaml` (descrição do GET `/api/v1/animais/{id}/internamento`) para alinhar redação (“quando disponível”, “telemetria mais recente disponível”).
- [x] 2.2 Explicitar `telemetriaMaisRecente` como `nullable: true` no schema `Internamento` (coerente com comportamento atual da API/UI; sem mudança de runtime).

## 3. Testes E2E

- [x] 3.1 Manter `tests/e2e/ct-04.1.spec.js` (happy path) verde e sem alteração de comportamento esperado.
- [x] 3.2 (N/A) Cenário “sem telemetria disponível” removido do spec por coerência: o simulador IoT (`garantirSerieSimulada`) garante leituras quando não existem, pelo que o estado não é alcançável sem mudança de lógica.

## 4. Registo CR / fecho

- [x] 4.1 Registar nota no CR-01 com a clarificação (redação C1 + cenário sem telemetria) e referência ao change/spec.
