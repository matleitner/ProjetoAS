# Consultas Specification

## Purpose

Define what the system must do for an authenticated tutor to book a veterinary consultation by selecting an available time slot, and what must happen when the selected slot is already occupied or unavailable, as covered by slices UC-02.S1 and UC-02.S2 of UC-02 (Fluxo básico + Exceção E1).

## Requirements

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

### Requirement: UC-02 Concluir consulta
O sistema SHALL permitir que um médico veterinário autenticado conclua uma consulta agendada que lhe pertença, registando as observações/notas de conclusão e o momento da conclusão (BR-01, RNF-01). Ao concluir, o sistema SHALL gerar um documento PDF padrão MIAU (template fixo, versão identificada), imutável, como snapshot dos dados da consulta, contendo no mínimo: cabeçalho MIAU, identificador do documento e data de emissão, dados do animal (nome, espécie/raça, microchip), tutor, veterinário, data/hora da consulta, motivo, estado "Concluída" e observações de conclusão. O sistema SHALL associar o documento à consulta e disponibilizá-lo para descarga a utilizadores autorizados (BR-01, RNF-01).

#### Scenario: CT-02.3 Conclusão de consulta com geração de PDF
**WHEN** um médico veterinário autenticado solicita a conclusão de uma consulta agendada que lhe pertence, fornecendo observações de conclusão válidas
**THEN** o sistema regista a consulta como concluída com data/hora de conclusão e observações, gera o PDF padrão MIAU imutável com os campos obrigatórios do snapshot e disponibiliza o documento para descarga associado à consulta (RNF-01)
**ALÉM DISSO** (UC-09.S4): se o tutor tiver seguradora parceira ativa e nº de apólice, o sistema cria automaticamente um pedido de validação `PENDENTE` na inbox dessa seguradora.

### Requirement: UC-02 Validação da conclusão e do documento de consulta
O sistema SHALL recusar a conclusão da consulta quando o utilizador não for médico veterinário, quando a consulta não existir, quando a consulta não pertencer ao veterinário autenticado, quando a consulta já estiver concluída, ou quando as observações de conclusão estiverem em falta/inválidas. Nesses casos o sistema SHALL devolver erro apropriado (400/403/404/409 conforme o caso), SHALL NOT alterar o estado da consulta e SHALL NOT criar um novo documento (BR-01, RNF-01).

#### Scenario: CT-02.4 Recusa de conclusão inválida
**WHEN** um utilizador autenticado tenta concluir uma consulta sem papel/permissão válida, ou a consulta não existe, ou não pertence ao veterinário, ou já está concluída, ou as observações de conclusão estão em falta
**THEN** o sistema recusa o pedido com erro apropriado, não altera a consulta e não gera documento PDF (RNF-01)

### Requirement: UC-09.S5 Clínica responsável por animal
O sistema SHALL permitir que o tutor autenticado associe uma clínica/estabelecimento responsável a um animal que lhe pertença (máximo 1 por animal), e SHALL permitir listar clínicas para seleção. Apenas o tutor dono do animal pode associar/desassociar.

#### Scenario: CT-09.S5.2 Associação de clínica por animal
- **WHEN** um tutor autenticado seleciona uma clínica para um animal que lhe pertence
- **THEN** o sistema regista a associação (substituindo eventual associação anterior) e a marcação passa a considerar apenas médicos/horários dessa clínica

### Requirement: UC-09.S5 Gestão de disponibilidades pelo médico veterinário
O sistema SHALL permitir que um médico veterinário autenticado crie, liste e remova as suas próprias disponibilidades (slots). O sistema SHALL recusar remoção de disponibilidade com consulta marcada.

#### Scenario: CT-09.S5.1/4 Médico cria disponibilidade
- **WHEN** um médico veterinário autenticado cria um slot de disponibilidade válido
- **THEN** o sistema regista o slot e este fica disponível para marcação pelos tutores dos animais associados à clínica desse médico

### Requirement: UC-09.S5 Marcação filtrada por clínica associada
O sistema SHALL listar horários disponíveis filtrados pelos médicos da clínica associada ao animal quando existir associação. O sistema SHALL manter a validação de conflito de horário (BR-02).

#### Scenario: CT-09.S5.1/3 Tutor vê apenas slots da clínica associada e conflito preservado
- **WHEN** um tutor autenticado consulta disponibilidades para um animal com clínica associada
- **THEN** o sistema devolve apenas slots livres de médicos dessa clínica e recusa marcações em conflito (BR-02)
