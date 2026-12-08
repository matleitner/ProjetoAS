# Passaporte Clínico Specification

## Purpose

Permitir ao médico veterinário registar novas entradas no passaporte clínico digital do animal, assegurando que ficam visíveis no histórico clínico.

## Requirements

### Requirement: UC-06 Atualizar passaporte clínico digital
O sistema SHALL permitir que um médico veterinário autenticado registe uma nova entrada no passaporte clínico digital de um animal (ex.: vacina, tratamento, observação), associando autor, data/hora e descrição, e SHALL tornar a entrada visível no histórico clínico do animal (BR-01, BR-03, RNF-01).

#### Scenario: CT-06.1 Registo bem-sucedido de entrada no passaporte clínico
**WHEN** um médico veterinário autenticado submete uma entrada válida do passaporte clínico para um animal existente (dado que indica tipo de entrada, data e descrição)
**THEN** o sistema cria o registo clínico, devolve confirmação com identificador e a entrada passa a ser apresentada no histórico clínico do animal (RNF-01)

### Requirement: UC-06 Validação de entrada do passaporte clínico
O sistema SHALL recusar a criação de entrada no passaporte clínico quando faltarem dados obrigatórios, quando o animal não existir, ou quando o utilizador não tiver papel de médico veterinário, devolvendo 400, 404 ou 403 respetivamente e sem criar registo (BR-01, RNF-01).

#### Scenario: CT-06.2 Recusa de entrada inválida no passaporte clínico
**WHEN** um utilizador autenticado tenta registar uma entrada no passaporte clínico com dados obrigatórios em falta, ou para um animal inexistente, ou sem papel de médico veterinário
**THEN** o sistema recusa o pedido com erro 400 (dados inválidos), 404 (animal inexistente) ou 403 (papel/permissão insuficiente), não cria qualquer registo e informa a causa da recusa (RNF-01)
