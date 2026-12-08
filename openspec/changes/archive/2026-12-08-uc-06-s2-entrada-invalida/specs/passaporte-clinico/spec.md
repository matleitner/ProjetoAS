## ADDED Requirements

### Requirement: UC-06 Validação de entrada do passaporte clínico
O sistema SHALL recusar a criação de entrada no passaporte clínico quando faltarem dados obrigatórios, quando o animal não existir, ou quando o utilizador não tiver papel de médico veterinário, devolvendo 400, 404 ou 403 respetivamente e sem criar registo (BR-01, RNF-01).

#### Scenario: CT-06.2 Recusa de entrada inválida no passaporte clínico
- **WHEN** um utilizador autenticado tenta registar uma entrada no passaporte clínico com dados obrigatórios em falta, ou para um animal inexistente, ou sem papel de médico veterinário
- **THEN** o sistema recusa o pedido com erro 400 (dados inválidos), 404 (animal inexistente) ou 403 (papel/permissão insuficiente), não cria qualquer registo e informa a causa da recusa (RNF-01)
