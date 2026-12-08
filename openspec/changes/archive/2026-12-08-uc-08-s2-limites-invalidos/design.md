# Design: uc-08-s2-limites-invalidos

## Context

See proposal.md - Why. Complementa UC-08.S1 no mesmo endpoint `PUT /api/v1/animais/{id}/limites-alerta`.

## Goals / Non-Goals

**Goals:**
- Definir respostas de erro para limites inválidos (400) e utilizador sem papel de médico (403).
- Garantir que configuração existente não é alterada em caso de erro.

**Non-Goals:**
- Não implementar código.

## Decisions

- D1: Validação no servidor (Domínio/Serviços) antes de persistir: `min < max`, dentro de intervalo fisiológico por parâmetro, parâmetro conhecido.
- D2: 400 `Bad Request` com `Error` para payload inválido; 403 `Forbidden` para role diferente de VETERINARIO.
- D3: Operação atómica — nenhuma escrita parcial.

### Módulos E5 e endpoints

- API REST (Node.js): `PUT /api/v1/animais/{id}/limites-alerta` (400/403).
- Domínio/Serviços: regras de validação.
- Persistência (MySQL na UE): sem alteração em falha.
- Apresentação: mostra erro.

ADRs: ADR-001, ADR-003. Sem desvio.

## Risks / Trade-offs

- [Risco] Intervalos fisiológicos mal definidos. → Mitigação: tabela de ranges por parâmetro no design de implementação, validada clinicamente.

## Migration Plan

Não aplicável.

## Open Questions

- Tabela oficial de intervalos fisiológicos por espécie/parâmetro (confirmar com domínio).
