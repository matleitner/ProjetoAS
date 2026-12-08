# Proposal: uc-06-s1-atualizar-passaporte

## Why

O Épico #2 "O médico monitoriza os parâmetros vitais do animal" inclui o UC-06 "Atualizar passaporte clínico digital". O UC-01 já permite consultar o histórico clínico (ClinicalRecord), mas não existe forma de registar novas entradas clínicas pelo médico. Formalizar o UC-06.S1 cria o baseline para atualização do passaporte/histórico clínico.

## What Changes

- Formalizar o delta de requisitos (ADDED) da capability `passaporte-clinico` para o UC-06 – Fluxo básico, com o cenário CT-06.1 (registo de nova entrada: vacina, tratamento, observação).
- Definir endpoint no contrato `docs/api/openapi.yaml` (quando aprovado): `POST /api/v1/animais/{id}/passaporte-clinico` (auth `bearerAuth`, role VETERINARIO), com resposta 201 e o registo criado; a entrada fica visível em `GET /api/v1/animais/{id}/historico-clinico`.
- Não iniciar implementação de código.

## Capabilities

### New Capabilities

- `passaporte-clinico`: UC-06 — atualizar passaporte clínico digital do animal (novas entradas clínicas).

### Modified Capabilities

- Nenhuma (relaciona-se com `animais`/ClinicalRecord do UC-01 por referência de domínio, sem alterar requisitos UC-01).

## Impact

- Artefactos: `openspec/changes/uc-06-s1-atualizar-passaporte/specs/passaporte-clinico/spec.md`, `design.md`, `tasks.md`, `docs/api/openapi.yaml` (futuro).
- Código futuro: `apps/api/src/modules/passaporte-clinico/` (ou extensão de animais), persistência MySQL, UI Next.js.
- Dependência/relação: `ClinicalRecord`/histórico clínico do UC-01 (`GET /api/v1/animais/{id}/historico-clinico`).
