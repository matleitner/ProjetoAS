## Context

Ver `proposal.md`. Estado real do repositório: UC-06/07/08 já foram implementados e arquivados (`openspec/specs/{passaporte-clinico,boletim-internamento,limites-alerta}`), os endpoints existem em `docs/api/openapi.yaml`, e o UC-03.S2 já lê os limites do UC-08 (`apps/api/src/modules/monitorizacao/anomalias.js`, fallback 39.0°C). Falta fechar o CR-01 (ponto 1/2) em documentação: o ADR-002 (estratégia de teste) está reservado mas não existe, o `README` não descreve o 2.º épico, e a narrativa completa do UC-03 ainda só existe como delta desta change.

## Goals / Non-Goals

**Goals:**
- Escrever o ADR-002 com a estratégia de teste efetivamente em uso (Playwright E2E contra API+web+MySQL seed, CI `e2e`).
- Sincronizar o delta de spec do UC-03 (limites do UC-08) para `openspec/specs/`.
- Atualizar o `README` com o 2.º épico e o estado real.

**Non-Goals:**
- Nenhuma alteração de código de produto ou de testes E2E.
- Não adicionar script `lint` (o job `lint-build` usa `--if-present`; fica registado como dívida no ADR).

## Decisions

- **ADR-002 descreve o que existe, não um ideal:** E2E Playwright por slice (`ct-XX.Y.spec.js`, ID estável = cenário da spec), seed determinístico via `db:reset`, simulador IoT para não depender de serviços externos (ADR-001). Alternativa (testes unitários/contrato dedicados) fica como consequência/evolução, para não prometer o que não há.
- **Sync em vez de editar specs à mão:** usar `openspec-sync-specs` para manter deltas e specs coerentes.

## Risks / Trade-offs

- [ADR descreve CI com lint inexistente] → registar explicitamente que `lint` é no-op até haver linter.
