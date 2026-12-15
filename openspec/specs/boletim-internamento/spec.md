# Boletim Internamento Specification

## Purpose

Permitir ao médico veterinário gerar e enviar ao tutor um boletim diário com o estado, evolução e parâmetros do animal internado, e ao tutor consultar os boletins recebidos.

## Requirements

### Requirement: UC-07 Enviar boletim diário de internamento
O sistema SHALL permitir que um médico veterinário autenticado gere e envie o boletim diário de um animal internado ao tutor associado, incluindo estado, evolução e parâmetros do dia (BR-01, BR-03, RNF-01).

#### Scenario: CT-07.1 Envio bem-sucedido de boletim diário
**WHEN** um médico veterinário autenticado solicita o envio do boletim diário de um animal com internamento ativo (dado que existe tutor associado com contacto válido e dados de UC-03/UC-04 disponíveis)
**THEN** o sistema gera o boletim com estado, evolução e parâmetros do dia, regista o envio e confirma o envio ao médico (RNF-01)

### Requirement: UC-07 Tratamento de falha no envio de boletim
O sistema SHALL recusar o envio quando o animal não tiver internamento ativo ou quando não existir contacto do tutor, e SHALL marcar o boletim como pendente/reenviável quando ocorrer falha no canal de envio, sem perder o conteúdo gerado (BR-01, RNF-01).

#### Scenario: CT-07.2 Envio falhado com boletim pendente/reenviável
**WHEN** um médico veterinário autenticado tenta enviar o boletim diário mas o animal não tem internamento ativo, ou o tutor não tem contacto válido, ou ocorre falha no envio pelo canal de notificação
**THEN** o sistema informa a causa (404/409 para pré-condição inválida; falha de envio registada) e, no caso de falha de envio após geração, mantém o boletim com estado pendente/reenviável sem perda de dados (RNF-01)

### Requirement: UC-07 Consulta dos boletins pelo tutor
O sistema SHALL permitir que o tutor autenticado consulte, na área de internamentos, os boletins diários registados para um animal associado à sua conta, ordenados do mais recente para o mais antigo, com a data, o estado do internamento, as notas do veterinário, quando existirem, e os sinais vitais da leitura mais recente do boletim com o respetivo timestamp. O sistema SHALL NOT mostrar ao tutor o estado de envio do boletim. O sistema SHALL recusar a consulta a um tutor sem associação ao animal, sem divulgar os boletins (BR-01, RNF-01).

#### Scenario: CT-07.3 Tutor consulta os boletins recebidos
**WHEN** um tutor autenticado acede à área de internamentos e seleciona o animal internado associado à sua conta, depois de o veterinário ter enviado o boletim do dia
**THEN** o sistema apresenta o boletim do dia com a data, o estado do internamento, as notas do veterinário e os sinais vitais da leitura mais recente com timestamp, sem o estado de envio (BR-01, BR-03)

#### Scenario: CT-07.3 Tutor sem associação ao animal não vê os boletins
**WHEN** um tutor autenticado pede os boletins de um animal que não está associado à sua conta
**THEN** o sistema recusa o pedido com permissão negada e não divulga os boletins (BR-01)
