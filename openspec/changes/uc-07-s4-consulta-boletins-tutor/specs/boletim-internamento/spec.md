## ADDED Requirements

### Requirement: UC-07 Consulta dos boletins pelo tutor
O sistema SHALL permitir que o tutor autenticado consulte, na área de internamentos, os boletins diários registados para um animal associado à sua conta, ordenados do mais recente para o mais antigo, com a data, o estado de envio, o estado do internamento, os parâmetros do dia com timestamp e as notas do veterinário. O sistema SHALL recusar a consulta a um tutor sem associação ao animal, sem divulgar os boletins (BR-01, RNF-01).

#### Scenario: CT-07.4 Tutor consulta os boletins recebidos
- **WHEN** um tutor autenticado acede à área de internamentos e seleciona o animal internado associado à sua conta, depois de o veterinário ter enviado o boletim do dia
- **THEN** o sistema apresenta o boletim do dia com a data, o estado do internamento, os parâmetros do dia com timestamp e as notas do veterinário (BR-01, BR-03)

#### Scenario: CT-07.4 Tutor sem associação ao animal não vê os boletins
- **WHEN** um tutor autenticado pede os boletins de um animal que não está associado à sua conta
- **THEN** o sistema recusa o pedido com permissão negada e não divulga os boletins (BR-01)
