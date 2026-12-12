## ADDED Requirements

### Requirement: UC-02 Concluir consulta
O sistema SHALL permitir que um médico veterinário autenticado conclua uma consulta agendada que lhe pertença, registando as observações/notas de conclusão e o momento da conclusão (BR-01, RNF-01). Ao concluir, o sistema SHALL gerar um documento PDF padrão MIAU (template fixo, versão identificada), imutável, como snapshot dos dados da consulta, contendo no mínimo: cabeçalho MIAU, identificador do documento e data de emissão, dados do animal (nome, espécie/raça, microchip), tutor, veterinário, data/hora da consulta, motivo, estado "Concluída" e observações de conclusão. O sistema SHALL associar o documento à consulta e disponibilizá-lo para descarga a utilizadores autorizados (BR-01, RNF-01).

#### Scenario: CT-02.3 Conclusão de consulta com geração de PDF
- **WHEN** um médico veterinário autenticado solicita a conclusão de uma consulta agendada que lhe pertence, fornecendo observações de conclusão válidas
- **THEN** o sistema regista a consulta como concluída com data/hora de conclusão e observações, gera o PDF padrão MIAU imutável com os campos obrigatórios do snapshot e disponibiliza o documento para descarga associado à consulta (RNF-01)

### Requirement: UC-02 Validação da conclusão e do documento de consulta
O sistema SHALL recusar a conclusão da consulta quando o utilizador não for médico veterinário, quando a consulta não existir, quando a consulta não pertencer ao veterinário autenticado, quando a consulta já estiver concluída, ou quando as observações de conclusão estiverem em falta/inválidas. Nesses casos o sistema SHALL devolver erro apropriado (400/403/404/409 conforme o caso), SHALL NOT alterar o estado da consulta e SHALL NOT criar um novo documento (BR-01, RNF-01).

#### Scenario: CT-02.4 Recusa de conclusão inválida
- **WHEN** um utilizador autenticado tenta concluir uma consulta sem papel/permissão válida, ou a consulta não existe, ou não pertence ao veterinário, ou já está concluída, ou as observações de conclusão estão em falta
- **THEN** o sistema recusa o pedido com erro apropriado, não altera a consulta e não gera documento PDF (RNF-01)
