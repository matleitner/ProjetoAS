# Tasks: uc-06-s2-entrada-invalida

## 1. Requisitos
- [x] 1.1 Confirmar delta em `specs/passaporte-clinico/spec.md` com requisito UC-06 validação e cenário CT-06.2; verificar IDs estáveis.

## 2. Contrato de API
- [x] 2.1 Atualizar `docs/api/openapi.yaml` no `POST /api/v1/animais/{id}/passaporte-clinico` com 400/403/404; verificar `$ref`/YAML.

## 3. Design e arquitetura
- [x] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; alinhamento com UC-06.S1 e UC-01.

## 4. Implementação (após aprovação)
- [x] 4.1 Implementar validações (campos obrigatórios, animal existente, role VETERINARIO); verificar 400/403/404.
- [x] 4.2 Garantir que nenhum registo é criado em erro; verificar BD inalterada.

## 5. Teste automático do slice
- [x] 5.1 CT-06.2 Recusa de entrada inválida no passaporte clínico — criar teste E2E Playwright `tests/e2e/ct-06.2.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then; verificar que o teste passa quando implementado.

## 6. Validação final
- [x] 6.1 Executar `openspec validate uc-06-s2-entrada-invalida --strict` e confirmar que o change valida.
