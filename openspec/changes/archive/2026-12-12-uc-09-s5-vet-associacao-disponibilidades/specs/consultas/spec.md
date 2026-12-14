# Delta Spec: consultas (UC-09.S5)

## ADDED Requirements

### Requirement: UC-09.S5 Clínica responsável por animal
O sistema SHALL permitir que o tutor autenticado associe uma clínica/estabelecimento responsável a um animal que lhe pertença (máximo 1 por animal), e SHALL permitir listar clínicas para seleção. Apenas o tutor dono do animal pode associar/desassociar.

#### Scenario: Tutor associa clínica ao seu animal
- **WHEN** um tutor autenticado seleciona uma clínica para um animal que lhe pertence
- **THEN** o sistema regista a associação (substituindo eventual associação anterior) e a marcação passa a considerar apenas médicos/horários dessa clínica

### Requirement: UC-09.S5 Gestão de disponibilidades pelo médico veterinário
O sistema SHALL permitir que um médico veterinário autenticado crie, liste e remova as suas próprias disponibilidades (slots). O sistema SHALL recusar remoção de disponibilidade com consulta marcada.

#### Scenario: Médico cria disponibilidade
- **WHEN** um médico veterinário autenticado cria um slot de disponibilidade válido
- **THEN** o sistema regista o slot e este fica disponível para marcação pelos tutores dos animais associados à clínica desse médico

## MODIFIED Requirements

### Requirement: UC-02 Marcar consulta (filtro por clínica associada)
O sistema SHALL listar horários disponíveis filtrados pelos médicos da clínica associada ao animal quando existir associação. O sistema SHALL manter a validação de conflito de horário (BR-02).

#### Scenario: Tutor vê apenas slots da clínica associada
- **WHEN** um tutor autenticado consulta disponibilidades para um animal com clínica associada
- **THEN** o sistema devolve apenas slots livres de médicos dessa clínica
