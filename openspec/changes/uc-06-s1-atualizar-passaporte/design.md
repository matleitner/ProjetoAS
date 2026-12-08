# Design: uc-06-s1-atualizar-passaporte

## Context

See proposal.md - Why. O UC-01 já expõe `GET /api/v1/animais/{id}/historico-clinico` e o schema `ClinicalRecord` em `docs/api/openapi.yaml`. O UC-06 adiciona a criação de entradas por médico veterinário.

## Goals / Non-Goals

**Goals:**
- Definir contrato para criação de entrada no passaporte clínico.
- Garantir visibilidade da entrada no histórico clínico existente.

**Non-Goals:**
- Não implementar código.
- Não cobrir edição/remoção de entradas existentes.

## Decisions

- D1: `POST /api/v1/animais/{id}/passaporte-clinico` cria uma entrada (201) com body `PassaporteEntryRequest` (tipo: vacina/tratamento/observação/outro, data, descrição, metadados opcionais).
- D2: A entrada criada é um `ClinicalRecord`/registo equivalente visível no `GET /api/v1/animais/{id}/historico-clinico`.
- D3: Apenas role VETERINARIO; autorização por associação clínica.

### Módulos E5 e endpoints

- Apresentação (Next.js): formulário de nova entrada.
- API REST (Node.js): módulo `passaporte-clinico` (ou extensão `animais`), `POST /api/v1/animais/{id}/passaporte-clinico`.
- Domínio/Serviços: validação e autoria.
- Persistência (MySQL na UE): registo clínico.
- Integrações: nenhuma.

Endpoints: `POST /api/v1/animais/{id}/passaporte-clinico` (201/400/401/403/404/500).

ADRs: ADR-001, ADR-003. Sem desvio.

## Risks / Trade-offs

- [Risco] Duplicação com histórico clínico. → Mitigação: reutilizar/estender modelo `ClinicalRecord`.

## Migration Plan

Não aplicável.

## Open Questions

- Enum final de tipos de entrada (vacina, tratamento, observação, ...).
