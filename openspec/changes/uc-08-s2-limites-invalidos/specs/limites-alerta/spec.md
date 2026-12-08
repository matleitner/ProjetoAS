## ADDED Requirements

### Requirement: UC-08 Validação de limites de alerta clínico
O sistema SHALL recusar a configuração de limites de alerta quando os valores forem inválidos (min >= max, fora do intervalo fisiológico permitido, ou parâmetro inexistente) ou quando o utilizador não tiver papel de médico veterinário, devolvendo erro 400 ou 403 conforme o caso e sem alterar a configuração existente (BR-03, BR-04).

#### Scenario: CT-08.2 Recusa de limites inválidos ou utilizador não médico
- **WHEN** um utilizador autenticado tenta gravar limites de alerta inválidos (dado que min >= max, ou valor fora do intervalo fisiológico, ou parâmetro inexistente) ou um utilizador sem papel de médico tenta configurar limites
- **THEN** o sistema recusa o pedido com erro 400 (dados inválidos) ou 403 (sem permissão/papel inadequado), não altera a configuração existente e informa a causa da recusa (RNF-01)
