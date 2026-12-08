# Design: uc-07-s2-envio-falhado

## Context

See proposal.md - Why. Complementa UC-07.S1.

## Goals / Non-Goals

**Goals:** Falhas previsíveis tratadas; boletim não perdido em falha de canal.
**Non-Goals:** Não implementar.

## Decisions

- D1: Sem internamento ativo → 404/409 (conforme contrato).
- D2: Sem contacto do tutor → 409/422 com erro de negócio.
- D3: Falha no adaptador de notificação após gerar boletim → persistir boletim com estado `PENDENTE` e devolver 202/200 com estado pendente (a definir no OpenAPI) ou 503 com referência reenvio; preferência por 202 + estado PENDENTE.
- D4: Endpoint de reenvio (futuro) pode ser `POST /api/v1/boletins/{id}/reenviar` (a confirmar).

### Módulos E5 e endpoints
- API REST/Domínio/Persistência/Integrações (adaptador notificação).

ADRs: ADR-001, ADR-003. Sem desvio.

## Risks / Trade-offs
- [Risco] Semântica HTTP para "pendente". → Mitigação: fixar no OpenAPI (202 Accepted recomendado).

## Migration Plan
Não aplicável.
