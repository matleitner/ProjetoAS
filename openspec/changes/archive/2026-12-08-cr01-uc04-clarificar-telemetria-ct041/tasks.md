## 1. Spec

- [ ] 1.1 Confirmar delta MODIFIED de `internamento` (CT-04.1) com redação C1 (“quando disponível”, “telemetria mais recente disponível”) e cenário novo “sem telemetria disponível”.
- [ ] 1.2 Validar o change com `openspec validate cr01-uc04-clarificar-telemetria-ct041 --strict`.

## 2. Contrato (OpenAPI) — se aplicável

- [ ] 2.1 Atualizar `docs/api/openapi.yaml` (descrição do GET `/api/v1/animais/{id}/internamento`) para alinhar redação (“quando disponível”, “telemetria mais recente disponível”).
- [ ] 2.2 Explicitar `telemetriaMaisRecente` como `nullable: true` no schema `Internamento` (coerente com comportamento atual da API/UI; sem mudança de runtime).

## 3. Testes E2E

- [ ] 3.1 Manter `tests/e2e/ct-04.1.spec.js` (happy path) verde e sem alteração de comportamento esperado.
- [ ] 3.2 Adicionar teste E2E para o cenário “sem telemetria disponível” (dado internamento sem leituras, UI/API apresentam estado sem telemetria, sem erro). Preparar fixture/dados necessários.

## 4. Registo CR / fecho

- [ ] 4.1 Registar nota no CR-01 com a clarificação (redação C1 + cenário sem telemetria) e referência ao change/spec.
