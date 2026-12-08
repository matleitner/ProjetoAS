## ADDED Requirements

### Requirement: UC-07 Tratamento de falha no envio de boletim
O sistema SHALL recusar o envio quando o animal não tiver internamento ativo ou quando não existir contacto do tutor, e SHALL marcar o boletim como pendente/reenviável quando ocorrer falha no canal de envio, sem perder o conteúdo gerado (BR-01, RNF-01).

#### Scenario: CT-07.2 Envio falhado com boletim pendente/reenviável
- **WHEN** um médico veterinário autenticado tenta enviar o boletim diário mas o animal não tem internamento ativo, ou o tutor não tem contacto válido, ou ocorre falha no envio pelo canal de notificação
- **THEN** o sistema informa a causa (404/409 para pré-condição inválida; falha de envio registada) e, no caso de falha de envio após geração, mantém o boletim com estado pendente/reenviável sem perda de dados (RNF-01)
