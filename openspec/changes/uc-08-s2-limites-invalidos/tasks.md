# Tasks: uc-08-s2-limites-invalidos

## 1. Requisitos

- [ ] 1.1 Confirmar delta em `specs/limites-alerta/spec.md` com requisito UC-08 validação e cenário CT-08.2; verificar IDs estáveis.

## 2. Contrato de API

- [ ] 2.1 Atualizar `docs/api/openapi.yaml` no `PUT /api/v1/animais/{id}/limites-alerta` com respostas 400/403 (`Error`), exemplos de validação; verificar `$ref`/YAML.

## 3. Design e arquitetura

- [ ] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; verificar alinhamento com UC-08.S1.

## 4. Implementação (após aprovação)

- [ ] 4.1 Implementar validações (min<max, range fisiológico, parâmetro existente) e controlo de role VETERINARIO; verificar 400/403.
- [ ] 4.2 Garantir atomicidade (sem escrita parcial); verificar configuração inalterada em erro.

## 5. Teste automático do slice

- [ ] 5.1 CT-08.2 Recusa de limites inválidos ou utilizador não médico — criar teste E2E Playwright `tests/e2e/ct-08.2.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then; verificar que o teste passa quando implementado.

## 6. Validação final

- [ ] 6.1 Executar `openspec validate uc-08-s2-limites-invalidos --strict` e confirmar que o change valida.
