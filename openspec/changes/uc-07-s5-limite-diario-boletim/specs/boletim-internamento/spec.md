## ADDED Requirements

### Requirement: BR-07 Um boletim diário por animal internado
O sistema SHALL registar no máximo um boletim por animal internado em cada dia de calendário, contado no fuso horário da clínica (Europe/Lisbon). Um boletim em estado pendente/reenviável SHALL contar como o boletim desse dia. Um segundo envio no mesmo dia SHALL ser recusado sem alterar o boletim já registado e sem notificar de novo o tutor. O rascunho do boletim SHALL indicar ao veterinário se o boletim do dia já foi registado.

#### Scenario: CT-07.5 Segundo boletim no mesmo dia é recusado
- **WHEN** o médico veterinário associado tenta enviar um segundo boletim para o mesmo animal num dia em que já foi registado um boletim
- **THEN** o sistema informa que o boletim desse dia já foi registado, mantém o boletim original sem alterações, não envia nova notificação ao tutor e o rascunho indica que o boletim do dia já foi registado (BR-07)
