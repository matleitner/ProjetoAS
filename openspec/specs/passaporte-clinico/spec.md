# Passaporte Clínico Specification

## Purpose

Permitir ao médico veterinário registar novas entradas no passaporte clínico digital do animal, assegurando que ficam visíveis no histórico clínico.

## Requirements

### Requirement: UC-06 Atualizar passaporte clínico digital
O sistema SHALL permitir que um médico veterinário autenticado registe uma nova entrada no passaporte clínico digital de um animal (ex.: vacina, tratamento, observação), associando autor, data/hora e descrição, desde que esse veterinário já tenha tido uma consulta com o animal — isto é, exista uma consulta do animal com esse veterinário já concluída — e SHALL tornar a entrada visível no histórico clínico do animal (BR-01, BR-03, RNF-01). Quando o pedido não indicar o autor, o sistema SHALL usar o nome do veterinário autenticado.

#### Scenario: CT-06.1 Registo bem-sucedido de entrada no passaporte clínico
- **WHEN** um médico veterinário autenticado, que já teve uma consulta com o animal, submete uma entrada válida do passaporte clínico para esse animal (dado que indica tipo de entrada, data e descrição)
- **THEN** o sistema cria o registo clínico, devolve confirmação com identificador e a entrada passa a ser apresentada no histórico clínico do animal (RNF-01)

### Requirement: UC-06 Validação de entrada do passaporte clínico
O sistema SHALL recusar a criação de entrada no passaporte clínico quando faltarem dados obrigatórios, quando o animal não existir, quando o utilizador não tiver papel de médico veterinário, ou quando o veterinário não tiver tido nenhuma consulta com o animal, devolvendo 400, 404, 403 e 403 respetivamente e sem criar registo (BR-01, RNF-01). Uma consulta apenas agendada, e não concluída, SHALL não contar como consulta anterior.

#### Scenario: CT-06.2 Recusa de entrada inválida no passaporte clínico
- **WHEN** um utilizador autenticado tenta registar uma entrada no passaporte clínico com dados obrigatórios em falta, ou para um animal inexistente, ou sem papel de médico veterinário
- **THEN** o sistema recusa o pedido com erro 400 (dados inválidos), 404 (animal inexistente) ou 403 (papel/permissão insuficiente), não cria qualquer registo e informa a causa da recusa (RNF-01)

#### Scenario: CT-06.3 Recusa por falta de consulta anterior com o animal
- **WHEN** um médico veterinário autenticado tenta registar uma entrada válida no passaporte clínico de um animal com o qual não teve nenhuma consulta concluída (apenas consultas agendadas, ou nenhuma)
- **THEN** o sistema recusa o pedido com erro 403, indicando que é necessária uma consulta anterior com o animal, e não cria qualquer registo (BR-01, RNF-01)
