## MODIFIED Requirements

### Requirement: UC-02 Marcar consulta
O sistema SHALL permitir que o tutor autenticado marque uma consulta veterinária para um animal associado à sua conta, selecionando um horário disponível (BR-02). A consulta registada SHALL ficar associada a exatamente um animal, ao tutor autenticado que a marcou e a um veterinário/clínica (BR-01, BR-02), e SHALL ser visível apenas nas consultas desse tutor e na agenda desse veterinário.

#### Scenario: CT-02.1 Agendamento bem-sucedido de consulta
**WHEN** um tutor autenticado, com animal registado, seleciona um animal, um serviço veterinário e um horário livre na clínica e submete a marcação
**THEN** o sistema reserva o horário, regista a consulta associada ao animal e ao tutor autenticado (visível nas consultas desse tutor e na agenda do veterinário, e não nas de outro tutor) e apresenta ao tutor a confirmação do agendamento (BR-01, BR-02, RNF-02)

### Requirement: UC-02 Conflito de horário
O sistema SHALL impedir a marcação de uma consulta veterinária se o horário selecionado estiver ocupado, indisponível ou se sobrepuser a uma consulta já marcada para o mesmo veterinário, incluindo quando o horário deixou de estar disponível entre a sua apresentação ao tutor e a submissão do formulário (UC-02, exceção E1), devolvendo o respetivo conflito e sem registar a marcação (BR-02). O sistema SHALL informar o tutor de que o horário já não está disponível e SHALL regressar à escolha de horário, sugerindo apenas horários alternativos disponíveis e sem sobreposição a consultas já marcadas (BR-02, RNF-03).

#### Scenario: CT-02.2 Conflito de horário no agendamento
**WHEN** um tutor autenticado escolhe um horário apresentado como livre que entretanto deixou de estar disponível (por exemplo, porque outro tutor o marcou ou marcou um horário sobreposto do mesmo veterinário) e submete o formulário de marcação
**THEN** o sistema recusa o agendamento sem registar a consulta, informa o tutor de que o horário já não está disponível, retira esse horário da lista e redireciona o tutor para escolher outro entre alternativas disponíveis e sem sobreposição, permitindo concluir a marcação com uma delas (BR-02, RNF-03)
