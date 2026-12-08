# Tasks: uc-07-s2-envio-falhado

## 1. Requisitos
- [ ] 1.1 Confirmar delta em `specs/boletim-internamento/spec.md` com requisito UC-07 falha e cenário CT-07.2; verificar IDs estáveis.

## 2. Contrato de API
- [ ] 2.1 Atualizar `docs/api/openapi.yaml` no `POST /api/v1/animais/{id}/internamento/boletins` com respostas para pré-condição inválida e falha de envio (estado PENDENTE/reenviável); verificar `$ref`/YAML.

## 3. Design e arquitetura
- [ ] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; alinhar com UC-07.S1.

## 4. Implementação (após aprovação)
- [ ] 4.1 Implementar validações (internamento ativo, contacto tutor) e estados de boletim (ENVIADO/PENDENTE).
- [ ] 4.2 Implementar tratamento de falha do adaptador de notificação com persistência pendente/reenviável.
- [ ] 4.3 UI: mostrar estado pendente e ação de reenvio (se definida).

## 5. Teste automático do slice
- [ ] 5.1 CT-07.2 Envio falhado com boletim pendente/reenviável — criar teste E2E Playwright `tests/e2e/ct-07.2.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then; verificar que o teste passa quando implementado.

## 6. Validação final
- [ ] 6.1 Executar `openspec validate uc-07-s2-envio-falhado --strict` e confirmar que o change valida.
