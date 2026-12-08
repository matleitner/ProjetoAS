# Proposal: uc-08-s2-limites-invalidos

## Why

Complementa o UC-08.S1 (configuração de limites) com o tratamento de exceções: valores inválidos (min >= max, fora do intervalo fisiológico, parâmetro inexistente) ou utilizador sem papel de médico devem ser recusados com erro claro, sem corromper a configuração existente.

## What Changes

- Formalizar o delta de requisitos (ADDED) da capability `limites-alerta` para o UC-08 – Exceção, com o cenário CT-08.2.
- Atualizar contrato `docs/api/openapi.yaml` (quando aprovado) para respostas 400/403 no `PUT /api/v1/animais/{id}/limites-alerta`.
- Não iniciar implementação de código.

## Capabilities

### New Capabilities

- (nenhuma — usa a capability `limites-alerta` introduzida no UC-08.S1)

### Modified Capabilities

- `limites-alerta`: acrescentar requisito de validação/recusa para limites inválidos e acesso não médico.

## Impact

- Artefactos: `openspec/changes/uc-08-s2-limites-invalidos/specs/limites-alerta/spec.md`, `design.md`, `tasks.md`.
- Código futuro: validação no módulo de limites-alerta/monitorizacao.
- Dependência: UC-08.S1; UC-03.S2 consome limites válidos.
