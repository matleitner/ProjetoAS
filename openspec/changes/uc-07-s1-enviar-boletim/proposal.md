# Proposal: uc-07-s1-enviar-boletim

## Why

O Épico #2 inclui o UC-07 "Enviar boletim diário de internamento". O UC-04 já expõe estado/evolução do internamento e o UC-03 expõe telemetria/parâmetros; falta formalizar o envio do boletim diário ao tutor com resumo clínico do dia.

## What Changes

- Formalizar delta (ADDED) da capability `boletim-internamento` para UC-07 – Fluxo básico, cenário CT-07.1 (gerar e enviar boletim diário ao tutor).
- Definir endpoint no contrato `docs/api/openapi.yaml` (quando aprovado): `POST /api/v1/animais/{id}/internamento/boletins` (auth `bearerAuth`, role VETERINARIO), resposta 201 com boletim criado/enviado.
- Não iniciar implementação.

## Capabilities

### New Capabilities
- `boletim-internamento`: UC-07 — gerar e enviar boletim diário de internamento ao tutor.

### Modified Capabilities
- Nenhuma.

## Impact

- Artefactos: change UC-07.S1 (spec/design/tasks), futuro `docs/api/openapi.yaml`.
- Código futuro: módulo boletim-internamento, integração notificação/email, persistência MySQL.
- Relações: UC-04 (estado/evolução internamento), UC-03 (parâmetros do dia), BR-01 (tutor associado).
