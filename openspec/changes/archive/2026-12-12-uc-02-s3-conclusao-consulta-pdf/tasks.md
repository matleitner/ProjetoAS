## 1. Contrato e dados

- [x] 1.1 Atualizar `docs/api/openapi.yaml` com os endpoints `POST /api/v1/consultas/{consultaId}/concluir`, `GET /api/v1/consultas/{consultaId}/documento` e `GET /api/v1/consultas/{consultaId}/documento/pdf`, schemas de pedido/resposta e erros (400/401/403/404/409); verificar consistência do contrato com os cenários CT-02.3/CT-02.4.
- [x] 1.2 Evoluir `apps/api/db/schema.sql` (e migração aplicável) para suportar conclusão de consulta (`estado`, `concluida_em`, `observacoes_conclusao`) e tabela de documento PDF (metadados, hash, versão de template, conteúdo PDF); verificar criação idempotente em BD limpa.

## 2. Lógica de domínio e persistência

- [x] 2.1 Implementar funções de persistência em `apps/api/src/persistence/mysql.js` para obter consulta por id, concluir consulta com validações de estado e guardar/ler metadados+PDF do documento; verificar com testes unitários/integração de serviço.
- [x] 2.2 Implementar serviço de conclusão em `apps/api/src/modules/consultas/` (autorização VETERINARIO dono da consulta, validação de observações, transição AGENDADA->CONCLUIDA, idempotência/conflito) e verificar casos de erro 400/403/404/409.

## 3. Geração de PDF

- [x] 3.1 Adicionar gerador de PDF MIAU v1 (template fixo) com campos obrigatórios do snapshot (cabeçalho MIAU, id/data emissão, animal, tutor, veterinário, data/hora, motivo, estado Concluída, observações); verificar que o PDF gerado contém os campos esperados.
- [x] 3.2 Integrar geração+persistência do documento no fluxo de conclusão de forma atómica (falha de geração não confirma conclusão); verificar comportamento em caso de falha simulada.

## 4. API e apresentação

- [x] 4.1 Implementar rotas/handlers REST para concluir consulta e obter/descarregar documento (`application/json` e `application/pdf`) e registar no servidor; verificar respostas e códigos HTTP com testes de API.
- [x] 4.2 Atualizar UI de consultas (vet) para permitir concluir com observações e descarregar o PDF gerado; verificar fluxo manual na página de consultas.

## 5. Testes e arquivo

- [x] 5.1 Criar teste E2E `CT-02.3 Conclusão de consulta com geração de PDF` (vet conclui consulta agendada com observações, consulta fica concluída, PDF disponível para descarga com campos do snapshot) e verificar que passa.
- [x] 5.2 Criar teste E2E/API `CT-02.4 Recusa de conclusão inválida` (sem permissão / consulta inexistente / não pertencente / já concluída / observações em falta) e verificar que não altera estado nem cria documento.
- [x] 5.3 Executar a suíte relevante (`npx playwright test tests/e2e/ct-02.*.spec.js` e testes de API afetados) e confirmar que os testes do slice passam antes do arquivo.
