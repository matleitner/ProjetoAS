# Design: uc-08-s1-configurar-limites

## Context

See proposal.md - Why. O UC-03.S2 (`apps/api/src/modules/monitorizacao/anomalias.js`) usa atualmente `FEVER_LIMIT_C = 39.0` hardcoded. Não existe endpoint/configuração de thresholds em `docs/api/openapi.yaml`. O contrato existente usa `/api/v1/animais/{id}/...` e `bearerAuth` (ADR-003).

## Goals / Non-Goals

**Goals:**
- Definir contrato para leitura/atualização de limites por animal e por parâmetro (temperatura, frequência cardíaca, frequência respiratória).
- Estabelecer que UC-03.S2 consome estes limites.

**Non-Goals:**
- Não implementar código nesta change.
- Não cobrir validações de exceção detalhadas (UC-08.S2).

## Decisions

- D1: Recurso REST sob o animal: `GET /api/v1/animais/{id}/limites-alerta` (consulta) e `PUT /api/v1/animais/{id}/limites-alerta` (substitui configuração), role VETERINARIO.
- D2: Payload inclui lista de limites por parâmetro (`parameter`, `min`, `max`, unidade/metadata conforme necessário), identificado por `animalId`.
- D3: Persistência MySQL na UE; UC-03.S2 lê limites antes de detetar anomalias (fallback para defaults quando ausente).

### Módulos E5 e endpoints

- Apresentação (Next.js): ecrã de configuração de limites.
- API REST (Node.js): módulo `limites-alerta`/`monitorizacao`, `GET/PUT /api/v1/animais/{id}/limites-alerta`.
- Domínio/Serviços: validação de autorização (médico) e aplicação de limites.
- Persistência (MySQL na UE): tabela de limites por animal/parâmetro.
- Integrações/Adaptadores: não afetado.

Endpoints (a adicionar ao OpenAPI quando aprovado): `GET /api/v1/animais/{id}/limites-alerta` (200/401/403/404/500), `PUT /api/v1/animais/{id}/limites-alerta` (200/400/401/403/404/500).

ADRs: ADR-001 (stack), ADR-003 (fronteira REST/JWT, sem endpoints fora do contrato). Sem desvio; sem novo ADR.

## Risks / Trade-offs

- [Risco] Defaults quando não há configuração podem divergir do comportamento atual. → Mitigação: definir defaults explícitos (temperatura max 39.0°C, etc.) na implementação/spec.
- [Risco] Modelo de parâmetros incompleto. → Mitigação: começar por temperatura/FC/FR (alinhado ao UC-03).

## Migration Plan

Não aplicável (planeamento). Implementação futura: migração BD + endpoint + consumo no UC-03.S2.

## Open Questions

- Defaults exatos para FC/FR (temperatura já tem precedente 39.0°C no código).
