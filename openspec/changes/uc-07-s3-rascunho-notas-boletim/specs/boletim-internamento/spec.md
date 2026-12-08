## MODIFIED Requirements

### Requirement: UC-07 Enviar boletim diário de internamento
O sistema SHALL permitir que um médico veterinário autenticado gere e envie o boletim diário de um animal internado ao tutor associado, incluindo estado, evolução e parâmetros do dia (BR-01, BR-03, RNF-01). O boletim SHALL incluir as notas escritas pelo veterinário, que são obrigatórias porque a validação clínica do conteúdo cabe ao veterinário (BR-04). A data do boletim SHALL ser o dia atual, calculado pelo sistema no fuso horário da clínica (Europe/Lisbon), e não uma data indicada pelo cliente.

#### Scenario: CT-07.1 Envio bem-sucedido de boletim diário
- **WHEN** um médico veterinário autenticado solicita, com notas, o envio do boletim diário de um animal com internamento ativo (dado que existe tutor associado com contacto válido e dados de UC-03/UC-04 disponíveis)
- **THEN** o sistema gera o boletim com a data do dia, o estado, a evolução, os parâmetros do dia e as notas do veterinário, regista o envio e confirma o envio ao médico (BR-04, RNF-01)

## ADDED Requirements

### Requirement: UC-07 Rascunho do boletim diário
O sistema SHALL disponibilizar ao médico veterinário associado a um animal internado um rascunho do boletim do dia, pré-preenchido com a data do dia, o estado, a evolução e os parâmetros do dia com a data e hora de recolha de cada leitura (BR-03). O sistema SHALL recusar o envio de um boletim sem notas, sem gerar o boletim e sem notificar o tutor (BR-04).

#### Scenario: CT-07.3 Rascunho pré-preenchido e envio com notas do veterinário
- **WHEN** um médico veterinário autenticado e associado a um animal internado abre o boletim do dia, escreve as notas e confirma o envio
- **THEN** o sistema apresenta antes do envio o rascunho com a data do dia, o estado, a evolução e os parâmetros do dia com timestamp, e depois do envio regista o boletim com as notas escritas e apresenta a confirmação (BR-03, BR-04)

#### Scenario: CT-07.3 Envio sem notas é recusado
- **WHEN** um médico veterinário autenticado e associado a um animal internado tenta enviar o boletim do dia sem notas
- **THEN** o sistema recusa o envio com uma mensagem de validação, e não regista o boletim nem notifica o tutor (BR-04)
