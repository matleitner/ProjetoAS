## Purpose

Permitir ao médico veterinário configurar limites de alerta clínico por parâmetro vital de um animal, para suportar a deteção de anomalias na monitorização.

## ADDED Requirements

### Requirement: UC-08 Configurar limites de alerta clínico
O sistema SHALL permitir que um médico veterinário autenticado defina e altere os limites mínimo e máximo de cada parâmetro vital monitorizado para um animal internado, persistindo a configuração para uso pela monitorização (BR-03, BR-04).

#### Scenario: CT-08.1 Configuração bem-sucedida de limites
- **WHEN** um médico veterinário autenticado submete novos limites (min/max) válidos para os parâmetros vitais de um animal internado (dado que o animal existe e o médico tem permissão)
- **THEN** o sistema guarda a configuração de limites para o animal, devolve a configuração atualizada e passa a usar esses limites na avaliação de anomalias (BR-03, BR-04, RNF-02)
