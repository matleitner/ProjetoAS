## Purpose

Permitir ao médico veterinário registar novas entradas no passaporte clínico digital do animal, assegurando que ficam visíveis no histórico clínico.

## ADDED Requirements

### Requirement: UC-06 Atualizar passaporte clínico digital
O sistema SHALL permitir que um médico veterinário autenticado registe uma nova entrada no passaporte clínico digital de um animal (ex.: vacina, tratamento, observação), associando autor, data/hora e descrição, e SHALL tornar a entrada visível no histórico clínico do animal (BR-01, BR-03, RNF-01).

#### Scenario: CT-06.1 Registo bem-sucedido de entrada no passaporte clínico
- **WHEN** um médico veterinário autenticado submete uma entrada válida do passaporte clínico para um animal existente (dado que indica tipo de entrada, data e descrição)
- **THEN** o sistema cria o registo clínico, devolve confirmação com identificador e a entrada passa a ser apresentada no histórico clínico do animal (RNF-01)
