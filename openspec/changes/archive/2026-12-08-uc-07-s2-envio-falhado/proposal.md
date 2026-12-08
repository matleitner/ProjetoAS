# Proposal: uc-07-s2-envio-falhado

## Why

Complementa o UC-07.S1 com tratamento de exceções: quando o animal não tem internamento ativo, o tutor não tem contacto, ou ocorre falha de envio, o sistema deve responder de forma segura e deixar o boletim pendente/reenviável quando aplicável.

## What Changes

- Formalizar delta (ADDED) da capability `boletim-internamento` para UC-07 – Exceção, cenário CT-07.2.
- Atualizar contrato `docs/api/openapi.yaml` (quando aprovado) para respostas de erro/estado pendente no `POST /api/v1/animais/{id}/internamento/boletins`.
- Não iniciar implementação.

## Capabilities

### New Capabilities
- (nenhuma — usa `boletim-internamento` do UC-07.S1)

### Modified Capabilities
- `boletim-internamento`: tratamento de falhas e estado pendente/reenviável.

## Impact

- Artefactos: change UC-07.S2 (spec/design/tasks).
- Código futuro: gestão de estado de envio, reenvio, validações pré-condição.
