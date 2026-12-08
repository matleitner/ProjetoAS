## Why

O CR-01 (ponto 1) exige formalizar o 2.º épico — "O médico monitoriza os parâmetros vitais do animal" (ator principal: médico veterinário) — com narrativas completas, casos de teste dos slices selecionados e atualização do contrato de serviços. O UC-03 já existe no repositório (spec, OpenAPI, testes e implementação), mas UC-06, UC-07 e UC-08 ainda não têm especificação nem contrato, e o limite de anomalia do UC-03.S2 está hardcoded (`39.0°C`) sem ligação ao UC-08.

## What Changes

- Completar as narrativas do **UC-03 Monitorizar dados do animal** (S1 telemetria em tempo real, CT-03.1; S2 alerta visual por parâmetro fora de limites, CT-03.2) no formato da capability `animais` (ator, objetivo, pré/pós-condições, fluxo básico, alternativos/exceções, regras de negócio), mantendo IDs CT-03.1/CT-03.2 estáveis.
- Especificar narrativas completas e slices/CT candidatos para **UC-06 Atualizar passaporte clínico digital**, **UC-07 Enviar boletim diário de internamento** e **UC-08 Configurar limites de alerta clínico (thresholds)** (sem implementação; sem testes E2E até aprovação).
- Definir/atualizar endpoints em `docs/api/openapi.yaml` para UC-06/UC-07/UC-08 (paths, schemas, erros 400/401/403/404), mantendo os endpoints UC-03 existentes; não criar endpoints fora do contrato.
- Alinhar os testes E2E existentes `ct-03.1.spec.js` e `ct-03.2.spec.js` com a estratégia de teste (ADR-002, quando definido); slices não implementados (UC-06/07/08) ficam como `@pending`/`fixme` apenas após aprovação.
- Registar a dependência UC-03.S2 → UC-08: os limites de alerta passam a ser configuráveis por UC-08; UC-03.S2 usa os limites configurados (com fallback/valor por defeito definido na spec).
- Atualizar `README.md` para refletir o 2.º épico e o estado real.

## Capabilities

### New Capabilities
- `passaporte-clinico`: UC-06 — atualização dos registos do Passaporte Clínico Digital do animal pelo médico veterinário.
- `boletim-internamento`: UC-07 — envio/consulta de boletim diário de internamento do animal pelo médico veterinário.
- `limites-alerta`: UC-08 — configuração de limites (thresholds) de alerta clínico por parâmetro, usados pela monitorização.

### Modified Capabilities
- `monitorizacao`: UC-03 — completar narrativa (S1/S2) e ligar UC-03.S2 aos limites configurados (UC-08), mantendo CT-03.1/CT-03.2 e o contrato existente.

## Impact

- Specs: `openspec/specs/monitorizacao/spec.md` (delta), novas specs `passaporte-clinico`, `boletim-internamento`, `limites-alerta` (via deltas desta change).
- Contrato: `docs/api/openapi.yaml` (novos paths/schemas para UC-06/07/08; confirmação dos paths UC-03 existentes).
- Código (implementação futura, não nesta change): `apps/api/src/modules/monitorizacao/*` (fonte de limites), novos módulos/routes para UC-06/07/08, `apps/web/pages/monitorizacao.js` e novas páginas.
- Testes: `tests/e2e/ct-03.1.spec.js`, `tests/e2e/ct-03.2.spec.js` (já existentes/passam) — alinhar com ADR; novos ct-06/07/08 só após aprovação.
- Dependências: UC-03.S2 depende de UC-08 para limites configuráveis; UC-07 relaciona-se com internamento (UC-04).
- ADRs: ADR-002 (estratégia de teste, CR-01 ponto 2) aplicável; ADR-001/003 a rever para coerência.
