# Limites Alerta Specification

## Purpose

Permitir ao médico veterinário configurar limites de alerta clínico por parâmetro vital de um animal, para suportar a deteção de anomalias na monitorização.

## Requirements

### Requirement: UC-08 Configurar limites de alerta clínico
O sistema SHALL permitir que um médico veterinário autenticado defina e altere os limites mínimo e máximo de cada parâmetro vital monitorizado para um animal internado, persistindo a configuração para uso pela monitorização (BR-03, BR-04).

#### Scenario: CT-08.1 Configuração bem-sucedida de limites
**WHEN** um médico veterinário autenticado submete novos limites (min/max) válidos para os parâmetros vitais de um animal internado (dado que o animal existe e o médico tem permissão)
**THEN** o sistema guarda a configuração de limites para o animal, devolve a configuração atualizada e passa a usar esses limites na avaliação de anomalias (BR-03, BR-04, RNF-02)

### Requirement: UC-08 Validação de limites de alerta clínico
O sistema SHALL recusar a configuração de limites de alerta quando os valores forem inválidos (min >= max, fora do intervalo fisiológico permitido, ou parâmetro inexistente) ou quando o utilizador não tiver papel de médico veterinário, devolvendo erro 400 ou 403 conforme o caso e sem alterar a configuração existente (BR-03, BR-04).

#### Scenario: CT-08.2 Recusa de limites inválidos ou utilizador não médico
**WHEN** um utilizador autenticado tenta gravar limites de alerta inválidos (dado que min >= max, ou valor fora do intervalo fisiológico, ou parâmetro inexistente) ou um utilizador sem papel de médico tenta configurar limites
**THEN** o sistema recusa o pedido com erro 400 (dados inválidos) ou 403 (sem permissão/papel inadequado), não altera a configuração existente e informa a causa da recusa (RNF-01)
