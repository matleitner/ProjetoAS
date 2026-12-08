# Design: uc-06-s2-entrada-invalida

## Context

See proposal.md - Why. Complementa UC-06.S1 no endpoint `POST /api/v1/animais/{id}/passaporte-clinico`.

## Goals / Non-Goals

**Goals:** Erros 400/403/404 claros; sem criação de registo em falha.
**Non-Goals:** Não implementar código.

## Decisions

- D1: Validar campos obrigatórios (tipo, data, descrição) → 400.
- D2: Verificar existência do animal → 404.
- D3: Verificar role VETERINARIO/permissão → 403.
- D4: Sem escrita parcial.

### Módulos E5 e endpoints
- API REST (Node.js): `POST /api/v1/animais/{id}/passaporte-clinico`.
- Domínio/Serviços + Persistência MySQL.
ADRs: ADR-001, ADR-003. Sem desvio.

## Risks / Trade-offs
- [Risco] Mensagens expõem existência de animal. → Mitigação: seguir padrão UC-01 (403 quando não associado; 404 quando não existe).

## Migration Plan
Não aplicável.
