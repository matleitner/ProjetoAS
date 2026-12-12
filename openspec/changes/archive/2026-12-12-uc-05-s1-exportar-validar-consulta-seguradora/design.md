## Context

O MIAU já suporta marcação/listagem de consultas (UC-02) e mantém tutor, animal e consulta (`tutors`, `animals`, `consultas`) com autenticação por JWT (`TUTOR`/`VETERINARIO`). Não existe conceito de seguradora, apólice, nem pedido de validação; o README confirma que o perfil "Seguradora" não está modelado. A arquitetura (E5) define integração com sistemas externos via adaptadores + simulador e fronteira HTTP única em `docs/api/openapi.yaml` (ADR-003). Ver `proposal.md` (Why/What Changes) para motivação e âmbito.

Restrições relevantes: dados em MySQL na UE (ADR-001/RGPD), sem novos papéis JWT, contrato OpenAPI como fonte de verdade, IDs/cenários estáveis.

## Goals / Non-Goals

**Goals:**
- Permitir que o tutor submeta um pedido de validação de uma sua consulta à seguradora parceira resolvida pelo seu perfil.
- Modelar seguradoras parceiras MIAU e dados de seguro do tutor (email, contacto, seguradora parceira, nº apólice).
- Registar estado/auditoria do pedido (`PENDENTE`/`ACEITE`/`RECUSADA`) e a decisão devolvida pela integração.
- Integrar por adaptador + simulador determinístico (padrão IoT), sem expor credenciais/role de seguradora no MIAU.

**Non-Goals:**
- Portal/login de seguradora no MIAU ou papel JWT `SEGURADORA`.
- Gestão administrativa completa de seguradoras (CRUD/backoffice) além do necessário para catálogo de parceiras (MVP pode ser seed/config).
- Faturação/custos/reembolso, anexos binários, ou integração real com seguradora específica (apenas contrato/adaptador + simulador).
- Alterar o fluxo/requisitos de marcação de consulta (UC-02) ou o conteúdo clínico do passaporte.

## Decisions

- **Seguradora como sistema externo (adaptador + simulador).** 
  - *Racional*: alinhado com E5/ADR-001 (sistemas externos via adaptadores, com simulador) e com o padrão existente (`integrations/iot*.js`); evita novo papel/portal e minimiza superfície RGPD. 
  - *Alternativas*: (a) papel `SEGURADORA` com login no MIAU — rejeitada (mistura fronteiras, não reflete entidade externa, maior superfície de acesso); (b) exportação manual de ficheiro sem integração — rejeitada (não cumpre "aceitar/validar" nem regista decisão).

- **Apólice por tutor; seguradora resolvida pelo perfil.** 
  - *Racional*: confirmado pelo produto ("tutor tem a sua seguradora"; perfil contém seguradora + nº apólice); a consulta já referencia `tutor_id`, logo a resolução é direta e sem passo de seleção.
  - *Alternativa*: apólice por animal — rejeitada pelo produto (mais complexa e desnecessária no contexto atual).

- **Pedido de validação como entidade separada da consulta.** 
  - *Racional*: a decisão da seguradora incide sobre o pedido/reembolso, não sobre a marcação; preserva consulta intacta e permite histórico/auditoria. Estados: `PENDENTE` → `ACEITE` | `RECUSADA` (motivo/data).

- **Resposta síncrona no simulador (MVP), contrato compatível com async.** 
  - *Racional*: simples e determinístico para testes E2E (ADR-002). O adaptador expõe uma interface que pode evoluir para callback/webhook sem mudar o domínio.
  - *Alternativa*: webhook assíncrono desde já — adiado (complexidade desnecessária no MVP).

- **Ator que submete: TUTOR autenticado.** 
  - *Racional*: titular da apólice/consentimento RGPD; perfil do tutor é a fonte da seguradora. Veterinário pode consultar estado (a detalhar em implementação) sem submeter em nome do titular.
  - *Alternativa*: veterinário submete — possível evolução, não no âmbito inicial.

- **Modelo de dados (alto nível).** 
  - `seguradoras_parceiras` (id, nome, ativa, [config integração]).
  - Extensão de `tutors` (ou tabela `tutor_seguro`) com `email`, `contacto`, `seguradora_parceira_id` (FK), `numero_apolice`.
  - `pedidos_validacao_consulta` (id, consulta_id, tutor_id, seguradora_parceira_id, numero_apolice_snapshot, estado, motivo_decisao, decidido_em, submetido_por, criado_em, payload/auditoria conforme necessário).

## Módulos afetados (E5) e endpoints

- **Apresentação (Next.js)**: perfil/área do tutor com dados de seguro; ecrã/ação na consulta para submeter e ver estado do pedido.
- **API REST (Node.js)**: novos handlers/rotas; validação de autenticação (TUTOR) e regras de elegibilidade.
- **Domínio/Serviços**: regras de elegibilidade (tutor dono da consulta, perfil com parceira ativa + apólice), montagem do dossiê, transição de estado do pedido.
- **Persistência (MySQL na UE)**: tabelas/colunas novas + seed de seguradoras parceiras; repositório para pedidos.
- **Integrações/Adaptadores**: `integrations/seguradora.js` (contrato) + `integrations/seguradora-simulator.js` (decisão determinística).

Endpoints (a acrescentar em `docs/api/openapi.yaml`, ADR-003 — contrato como fronteira):
- `GET /api/v1/seguradoras` — listar seguradoras parceiras ativas (para associação ao perfil).
- `GET /api/v1/tutores/me/seguro` — obter dados de seguro do tutor autenticado.
- `PUT /api/v1/tutores/me/seguro` — definir/atualizar dados de seguro do tutor (email, contacto, seguradoraParceiraId, numeroApolice) com validação de parceira ativa.
- `POST /api/v1/consultas/{consultaId}/pedidos-validacao` — submeter pedido de validação da consulta (TUTOR dono); cria pedido, chama adaptador, devolve pedido com estado/decisão.
- `GET /api/v1/consultas/{consultaId}/pedidos-validacao` — listar pedidos de validação da consulta (tutor dono; veterinário conforme regra a definir).

ADR aplicáveis: **ADR-001** (Node.js/Next.js/MySQL UE, integrações por adaptadores+simulador), **ADR-002** (testes E2E Playwright, TDD), **ADR-003** (fronteira RESTful; endpoints só no OpenAPI). Não há desvio de arquitetura previsto; se surgir (p.ex. callback público externo), registar ADR novo.

## Risks / Trade-offs

- [Seguradora do tutor não é parceira / sem apólice] → bloqueio de negócio com mensagem clara; catálogo de parceiras explícito.
- [Dados pessoais no dossiê (RGPD)] → minimização (apenas campos necessários), auditoria de submissão, transporte interno controlado; sem partilha com não-parceiras.
- [Consulta "agendada" vs "realizada"] → modelo atual de `consulta` é agendamento (UC-02); MVP assume submissão da consulta registada existente, mas evidência clínica pode ser limitada → Mitigação: registar decisão em aberto e permitir evolução para anexar registo clínico.
- [Simulador != seguradora real] → contrato de adaptador estável + testes determinísticos; troca de adaptador sem mudar domínio.
- [Mudança de perfil do tutor após submissão] → guardar snapshot do nº apólice/seguradora no pedido para auditoria.

## Migration Plan

- Migração MySQL: criar tabela de seguradoras parceiras e de pedidos de validação; estender `tutors` (ou tabela de seguro do tutor) com campos de contacto/apólice; seed com parceiras de exemplo e dados de seguro para tutores de teste.
- Atualizar `docs/api/openapi.yaml` antes/junto da implementação (ADR-003).
- Implementar adaptador+simulador; depois serviço/persistência/rotas; depois UI.
- Rollback: migração reversível (dropar tabelas novas/colunas adicionadas) se não houver dados dependentes; endpoints novos isolados.

## Open Questions

- A submissão é permitida para qualquer consulta agendada (estado atual UC-02) ou apenas para consulta realizada/associada a evidência clínica (passaporte clínico)?
- O dossiê deve incluir referência/conteúdo de registo do passaporte clínico (`clinical_records`) como evidência, ou apenas dados da consulta?
- O veterinário pode consultar o estado dos pedidos de validação das consultas dos seus animais (além do tutor)?
- O simulador devolve decisão síncrona determinística (p.ex. regra fixa por parceira/id) — qual a regra desejada para testes/demonstração?
