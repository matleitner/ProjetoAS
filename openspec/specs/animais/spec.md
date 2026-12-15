# Animais Specification

## Purpose

Define what the system must do for an authenticated tutor to centrally consult the clinical history and detailed data of an animal associated with their account, as covered by slice UC-01.S1 of UC-01 (Fluxo básico).

## Requirements

### Requirement: UC-01 Consultar dados dos animais
O sistema SHALL apresentar ao utilizador autenticado a lista dos animais que pode consultar — os associados à sua conta, se for tutor, ou todos os animais registados, se for médico veterinário — e SHALL permitir-lhe escolher um desses animais e consultar o seu perfil, dados de identificação e histórico clínico (BR-01, RNF-01). Quando um tutor não tiver animais associados, o sistema SHALL informá-lo de que não existem animais na sua conta.

#### Scenario: CT-01.1 Consulta bem-sucedida de dados do animal
- **WHEN** um tutor autenticado seleciona um animal associado ao seu perfil para consulta de dados
- **THEN** o sistema apresenta o perfil, dados de identificação e histórico clínico do animal de forma clara e segura (RNF-01)

#### Scenario: Lista de animais do tutor
- **WHEN** um tutor autenticado pede a lista dos animais que pode consultar
- **THEN** o sistema devolve apenas os animais associados à sua conta, e uma lista vazia com a indicação de que não existem animais se não tiver nenhum

### Requirement: UC-01 Restrição de acesso a dados de animais
O sistema SHALL impedir que um tutor autenticado aceda aos dados de animais que não estejam associados à sua conta autenticada, recusando o acesso com permissão insuficiente (BR-01). Esta restrição SHALL aplicar-se tanto a um animal pedido diretamente pelo seu identificador como à lista de animais apresentada ao tutor.

#### Scenario: CT-01.2 Acesso não autorizado a animal de terceiros
- **WHEN** um tutor autenticado tenta aceder aos dados de um animal que não pertence ao seu perfil
- **THEN** o acesso é recusado com indicação de permissão insuficiente e os dados clínicos permanecem confidenciais (RNF-01)

### Requirement: UC-01 Consulta de animais pelo médico veterinário
O sistema SHALL permitir que um médico veterinário autenticado consulte, apenas em leitura, o perfil, os dados de identificação e o histórico clínico de qualquer animal registado, e SHALL indicar, para cada animal da lista, o tutor associado e se o veterinário pode acrescentar entradas ao passaporte clínico desse animal (BR-01, RNF-01). Um utilizador sem papel de tutor nem de médico veterinário SHALL ver apenas os animais associados à sua conta.

#### Scenario: CT-01.3 Consulta de animal pelo médico veterinário
- **WHEN** um médico veterinário autenticado escolhe na lista um animal com o qual não tem nenhuma consulta concluída
- **THEN** o sistema apresenta o perfil, os dados de identificação e o histórico clínico do animal, identifica o respetivo tutor e indica que o veterinário não pode acrescentar entradas ao passaporte clínico desse animal (RNF-01)
