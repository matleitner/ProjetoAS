## Why

As consultas (UC-02) apenas suportam agendamento/listagem, sem estado de conclusão nem produção de um comprovativo clínico padronizado. Para suportar documentação rígida e fixa da MIAU (contexto RNF-03), é necessário que o veterinário possa concluir uma consulta e que o sistema gere, nesse momento, um documento PDF padrão e imutável com os dados da consulta.

## What Changes

- Adicionar o fluxo de **conclusão de consulta** pelo médico veterinário autenticado, marcando a consulta como concluída e registando a data/hora de conclusão.
- Exigir **observações/notas de conclusão** fornecidas pelo veterinário no momento da conclusão.
- Gerar automaticamente um **PDF padrão MIAU (template fixo, versão identificada)** no momento da conclusão, como snapshot imutável dos dados da consulta.
- Incluir no PDF: cabeçalho MIAU, identificador do documento e data de emissão, dados do animal (nome, espécie/raça, microchip), tutor, veterinário, data/hora da consulta, motivo, estado "Concluída" e observações de conclusão.
- Persistir os metadados do documento (e referência/conteúdo do PDF) associados à consulta e permitir a sua descarga pela aplicação.
- Definir comportamento de erro/idempotência (não concluir silenciosamente sem documento; não duplicar conclusão/documento de forma inconsistente).
- A interação/partilha com seguradoras fica explicitamente **fora de escopo** desta mudança (será tratada separadamente).

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `consultas`: acrescentar requisitos para conclusão de consulta por veterinário e geração/armazenamento/descarga de um documento PDF padrão e imutável associado à consulta concluída.

## Impact

- **Spec/delta**: `openspec/changes/uc-02-s3-conclusao-consulta-pdf/specs/consultas/spec.md`.
- **API (ADR-003)**: novos endpoints no contrato `docs/api/openapi.yaml` para concluir consulta e obter/descarregar o documento PDF; sem endpoints fora do contrato.
- **Domínio/Serviços**: lógica de conclusão, validação de autorização (VETERINARIO/associação), geração de PDF e gestão de estado do documento.
- **Persistência (MySQL, ADR-001)**: evolução do modelo de `consultas` (estado/conclusão/notas) e armazenamento de metadados/documento PDF (tabela ou colunas a definir no design).
- **Apresentação (Next.js)**: ação de concluir consulta e acesso ao download do PDF (UI mínima associada ao fluxo do veterinário).
- **Dependências**: biblioteca de geração de PDF no servidor (a selecionar no design), mantendo a stack Node.js.
- **Segurança/RGPD**: documento contém dados clínicos/pessoais; acesso limitado a perfis autorizados (tutor/veterinário com regra existente), sem exposição a seguradora nesta mudança.
