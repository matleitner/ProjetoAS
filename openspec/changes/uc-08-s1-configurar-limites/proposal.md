# Proposal: uc-08-s1-configurar-limites

## Why

O Épico #2 "O médico monitoriza os parâmetros vitais do animal" inclui o UC-08 "Configurar limites de alerta clínico (thresholds)". Atualmente o UC-03.S2 deteta anomalias com um limite hardcoded (temperatura > 39.0°C em `apps/api/src/modules/monitorizacao/anomalias.js`), sem configuração por animal/parâmetro. Formalizar o UC-08.S1 cria o baseline para limites configuráveis usados pelo UC-03.S2.

## What Changes

- Formalizar o delta de requisitos (ADDED) da capability `limites-alerta` para o UC-08 – Fluxo básico, com o cenário CT-08.1 (definir/alterar limites min/max por parâmetro vital de um animal).
- Definir endpoints no contrato `docs/api/openapi.yaml` (quando aprovado para implementação): `GET /api/v1/animais/{id}/limites-alerta` e `PUT /api/v1/animais/{id}/limites-alerta` (auth `bearerAuth`, role VETERINARIO).
- Não iniciar implementação de código.

## Capabilities

### New Capabilities

- `limites-alerta`: UC-08 — configurar limites de alerta clínico (thresholds) por parâmetro vital de um animal.

### Modified Capabilities

- Nenhuma no spec principal nesta change (a ligação de consumo é tratada no UC-03.S2/monitorizacao).

## Impact

- Artefactos: `openspec/changes/uc-08-s1-configurar-limites/specs/limites-alerta/spec.md`, `design.md`, `tasks.md`, `docs/api/openapi.yaml` (futuro).
- Código futuro: `apps/api/src/modules/monitorizacao/` (ou módulo `limites-alerta`), persistência MySQL, página web de configuração.
- Dependência: **UC-03.S2** passa a obter limites desta configuração; sem configuração, aplicam-se valores por defeito.
