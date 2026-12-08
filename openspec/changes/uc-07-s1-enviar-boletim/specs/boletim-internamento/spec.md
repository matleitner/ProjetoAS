## Purpose

Permitir ao médico veterinário gerar e enviar ao tutor um boletim diário com o estado, evolução e parâmetros do animal internado.

## ADDED Requirements

### Requirement: UC-07 Enviar boletim diário de internamento
O sistema SHALL permitir que um médico veterinário autenticado gere e envie o boletim diário de um animal internado ao tutor associado, incluindo estado, evolução e parâmetros do dia (BR-01, BR-03, RNF-01).

#### Scenario: CT-07.1 Envio bem-sucedido de boletim diário
- **WHEN** um médico veterinário autenticado solicita o envio do boletim diário de um animal com internamento ativo (dado que existe tutor associado com contacto válido e dados de UC-03/UC-04 disponíveis)
- **THEN** o sistema gera o boletim com estado, evolução e parâmetros do dia, regista o envio e confirma o envio ao médico (RNF-01)
