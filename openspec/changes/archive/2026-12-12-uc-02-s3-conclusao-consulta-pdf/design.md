## Context

Ver `proposal.md` (Why/What). Hoje as consultas (`apps/api/src/modules/consultas/`) suportam apenas agendamento/listagem (UC-02.S1/S2) e a tabela `consultas` não tem estado nem notas de conclusão. Não existe geração de PDF no projeto. O boletim (`boletins`) já usa um padrão de snapshot (`resumo` JSON), mas este caso exige um documento PDF padrão, fixo e imutável para conclusão de consulta (interação com seguradora fora de escopo).

## Goals / Non-Goals

**Goals:**
- Permitir ao veterinário concluir uma consulta com observações e gerar um PDF MIAU padrão (snapshot imutável) no mesmo fluxo.
- Persistir estado da conclusão e documento associado, com download por utilizadores autorizados.
- Manter contrato OpenAPI como fronteira (ADR-003) e consistência com RBAC/BR-01.

**Non-Goals:**
- Partilha/envio/verificação externa para seguradoras (fase seguinte).
- Assinatura digital qualificada/PKI (pode ser evolução futura; opcional guardar hash).
- Reabertura/edição de consulta concluída ou re-geração do PDF emitido.
- Alterar os fluxos UC-02.S1/S2 existentes.

## Decisions

### 1) Modelo de estado da consulta
- **Decisão**: acrescentar estado explícito à consulta (`AGENDADA` por defeito, `CONCLUIDA`), com `concluida_em` e `observacoes_conclusao` (texto obrigatório na conclusão).
- **Racional**: "concluída" precisa de representação persistente e auditável; observações fazem parte do snapshot clínico.
- **Alternativas**: inferir conclusão por data passada (ambíguo, sem notas); criar registo separado sem estado na consulta (duplica fonte de verdade).

### 2) Documento PDF como snapshot imutável
- **Decisão**: gerar PDF no servidor no momento da conclusão e guardar metadados + conteúdo (BLOB) numa tabela de documentos de consulta (ex.: `consulta_documentos`: consulta_id, documento_id, versao_template, emitido_em, emitido_por, hash_sha256, pdf_blob, mime_type). O PDF é o artefacto oficial; não é regerado.
- **Racional**: imutabilidade/confiança básica; transação local simples (MySQL); evita dependência de ficheiro externo. Hash SHA-256 prepara verificação futura.
- **Alternativas**: guardar só JSON e gerar PDF on-demand (não é fixo/imutável se template mudar); guardar ficheiro em disco (gestão operacional maior).

### 3) Template PDF fixo versionado
- **Decisão**: template MIAU v1 em código (módulo dedicado de geração), com campos fixos: cabeçalho MIAU, identificador do documento, data de emissão, animal (nome, espécie/raça, microchip), tutor, veterinário, data/hora da consulta, motivo, estado "Concluída", observações de conclusão.
- **Racional**: formato rígido e repetível; versão explícita permite evolução controlada.
- **Alternativas**: HTML->PDF via browser (dependência pesada); PDF externo. Biblioteca concreta (ex.: PDFKit) a confirmar na implementação, desde que gere PDF server-side em Node.js.

### 4) API (contrato primeiro, ADR-003)
- **Decisão**: adicionar ao `docs/api/openapi.yaml` (e implementar) endpoints:
  - `POST /api/v1/consultas/{consultaId}/concluir` — corpo com `observacoes` (obrigatório); autenticação bearer; apenas VETERINARIO dono da consulta; devolve consulta concluída + metadados do documento.
  - `GET /api/v1/consultas/{consultaId}/documento` — devolve metadados do documento (JSON) para utilizador autorizado.
  - `GET /api/v1/consultas/{consultaId}/documento/pdf` — devolve `application/pdf` para descarga (utilizador autorizado).
- **Racional**: separa ação de conclusão, metadata e binário; mantém REST/contrato explícito.
- **Alternativas**: endpoint único com content negotiation (mais ambíguo para clientes); embutir PDF em base64 no JSON (ineficiente).

### 5) Autorização e atomicidade
- **Decisão**: apenas VETERINARIO autenticado pode concluir, e só a consulta associada a esse veterinário. Download/metadata: veterinário da consulta e tutor associado ao animal (BR-01), alinhado com regras existentes; seguradora não incluída. A conclusão+geração+persistência do documento devem ser atómicas a nível de serviço (falha na geração => não confirmar conclusão).
- **Racional**: evita estado "concluída sem PDF"; preserva confidencialidade.
- **Alternativas**: concluir e gerar async com retry (mais complexo; útil depois, mas desnecessário agora).

## Módulos Afetados (E5)

- **Apresentação (Next.js)**: UI do veterinário para concluir consulta e descarregar PDF (área de consultas/agenda).
- **API REST (Node.js)**: novos handlers em `apps/api/src/modules/consultas/` (ou módulo de documento adjacente) e registo em `apps/api/src/server.js`.
- **Domínio/Serviços**: regras de transição de estado, validação, montagem do snapshot e orquestração da geração.
- **Persistência (MySQL)**: `apps/api/db/schema.sql` (estado/colunas em `consultas` + tabela de documento), funções em `apps/api/src/persistence/mysql.js`.
- **Integrações/Adaptadores**: nenhum sistema externo; gerador PDF é componente interno (sem adaptador IoT/notificação).

## Endpoints OpenAPI Envolvidos (`docs/api/openapi.yaml`)

- Existentes (contexto): `GET /api/v1/consultas`, `POST /api/v1/consultas`, `GET /api/v1/veterinarios/me/consultas`.
- **Novos (a adicionar ao contrato)**: `POST /api/v1/consultas/{consultaId}/concluir`, `GET /api/v1/consultas/{consultaId}/documento`, `GET /api/v1/consultas/{consultaId}/documento/pdf`.

## ADR Aplicáveis

- **ADR-001** (Node.js + MySQL na UE + Playwright): mantém stack; PDF gerado no backend Node; dados/documentos persistidos em MySQL.
- **ADR-002** (estratégia de teste): novos cenários E2E/API devem seguir CT-xx.y e serem rastreáveis.
- **ADR-003** (fronteira RESTful): novos endpoints apenas via OpenAPI; sem acesso direto a BD por clientes.
- Sem desvio arquitetural previsto; não requer ADR novo.

## Risks / Trade-offs

- [PDF/depêndencia nova] -> escolher lib pequena e estável; cobrir com teste de geração (PDF válido, campos presentes).
- [Atomicidade parcial em falha] -> envolver conclusão+insert documento na mesma transação/fluxo controlado; em erro devolver falha e não persistir estado concluído.
- [Crescimento de BLOB na BD] -> aceitável para volume académico/MVP; monitorizar e evoluir para storage externo se necessário.
- [Dados sensíveis no PDF] -> aplicar mesmas regras de autorização (BR-01/RNF-01), sem exposição a seguradora nesta fase.
- [Template "fixo" evolui] -> versionar `versao_template` no documento emitido para preservar significado histórico.

## Migration Plan

1. Migração de BD: adicionar colunas de conclusão a `consultas` e criar tabela de documentos (idempotente).
2. Atualizar `docs/api/openapi.yaml` com schemas/endpoints novos.
3. Implementar serviço/repositório/rotas e gerador PDF.
4. Adicionar UI de conclusão/download.
5. Testes (CT-02.3/CT-02.4 e download autorizado/não autorizado) antes de arquivo.
- **Rollback**: reverter código; dados novos (consultas concluídas/documentos) permanecem, mas sem exposição se endpoint removido. Migração de colunas é aditiva.

## Open Questions

- Nome final do endpoint de conclusão no OpenAPI (`/concluir` vs `/conclusao`) — decisão de detalhe de contrato, sem impacto no comportamento especificado.
- Política de retenção/expurgo de PDFs (RGPD) — deferrível, mas deve ser definida antes de produção.
