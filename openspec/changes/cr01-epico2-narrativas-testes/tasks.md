## 1. ADR-002 (estratégia de teste)

- [x] 1.1 Criar `docs/adr/ADR-002-estrategia-teste.md` (formato dos ADR-001/003: Estado, Data, Contexto, Decisão, Alternativas, Consequências) a descrever E2E Playwright por slice, IDs CT-XX.Y, seed determinístico e job CI `e2e`; verificar que o ficheiro existe e que `docs/adr/ADR-001-stack.md` ("ADR-002 reservado") é atualizado para o referenciar.

## 2. README

- [x] 2.1 Atualizar `README.md` com secção do 2.º épico (UC-03, UC-06, UC-07, UC-08: estado, CTs `ct-03.*`, `ct-06.*`, `ct-07.*`, `ct-08.*`) e link para o ADR-002; verificar que todos os `tests/e2e/ct-*.spec.js` listados existem (`ls tests/e2e`).

## 3. Specs

- [x] 3.1 Sincronizar o delta `monitorizacao` (limites UC-08 no alerta anómalo) para `openspec/specs/`; o delta `passaporte-clinico` foi removido por estar desatualizado face ao CT-06.2 arquivado; verificado com `openspec validate --specs`.

## Workflow follow-up

- Arquivar com `openspec-archive-change` depois de 1–3.
