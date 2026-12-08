# Proposal: uc-06-s2-entrada-invalida

## Why

Complementa o UC-06.S1 com tratamento de exceções: dados obrigatórios em falta, animal inexistente ou utilizador sem papel de médico devem ser recusados sem criar registos.

## What Changes

- Formalizar delta (ADDED) da capability `passaporte-clinico` para UC-06 – Exceção, cenário CT-06.2.
- Atualizar contrato `docs/api/openapi.yaml` (quando aprovado) para 400/403/404 no `POST /api/v1/animais/{id}/passaporte-clinico`.
- Não iniciar implementação.

## Capabilities

### New Capabilities
- (nenhuma — usa `passaporte-clinico` do UC-06.S1)

### Modified Capabilities
- `passaporte-clinico`: validação/recusa de entradas inválidas ou acesso indevido.

## Impact

- Artefactos: change UC-06.S2 (spec/design/tasks).
- Código futuro: validação no endpoint de passaporte clínico.
