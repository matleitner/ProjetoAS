## Context

See proposal.md - Why.

Estado atual do repositório (`/home/leitner/LeitnerShits/Projetos/ProjetoAS`): o ramo `main` existe sem configuração de proteção versionada no repo; não existe `.github/workflows/` (nenhum pipeline/CI); existem scripts locais (`npm run test:e2e`, Playwright em `playwright.config.js`, `tests/e2e/ct-*.spec.js`) e contrato `docs/api/openapi.yaml`. O CR-01 (ponto 3) define a proteção do ramo principal; o ponto 2 do CR-01 define a estratégia de teste/pipeline que produzirá os checks concretos.

## Goals / Non-Goals

**Goals:**
- Definir a política de proteção do `main` (PR obrigatório, 1 aprovação, required checks de lint/build/testes, sem bypass para administradores).
- Definir os passos de configuração e verificação (GitHub/GitLab) como tarefas verificáveis.
- Tornar explícita a dependência dos required checks em relação ao pipeline CI (jobs com nomes estáveis).

**Non-Goals:**
- Não implementar o workflow de CI nem alterar código da aplicação nesta change (ponto 2 do CR-01 / changes próprias).
- Não criar/alterar endpoints de `docs/api/openapi.yaml`.
- Não alterar módulos de runtime (Apresentação, API REST, Domínio, Persistência, Integrações).

## Decisions

- **D1: Proteção aplicada na plataforma de hosting (GitHub/GitLab), não no código.**
  - Racional: regras de branch protection/ruleset são configuração do repositório; o repo versiona apenas o pipeline que emite os status checks.
  - Alternativa considerada: hooks locais (`pre-push`) — rejeitada porque é contornável localmente e não garante enforcement no remoto.

- **D2: Required checks nomeados de forma estável (`lint`, `build`, `test`/`e2e` conforme pipeline).**
  - Racional: a proteção referencia nomes de checks; nomes instáveis quebram o gate.
  - Alternativa considerada: exigir apenas "pipeline passou" sem checks nomeados — rejeitada por não garantir cobertura explícita de lint/build/testes.

- **D3: Sem bypass para administradores (`enforce_admins` / equivalente).**
  - Racional: o CR-01 exige que ninguém contorne a regra; reduz risco de integração não verificada.
  - Alternativa considerada: permitir bypass a administradores para emergências — rejeitada por conflituar com o requisito do CR-01; exceções devem ser tratadas por processo explícito fora desta regra.

- **D4: Dependência explícita do pipeline (CR-01 ponto 2).**
  - Racional: sem workflow CI não existem status checks para marcar como required. A configuração da proteção fica concluída quando os checks existem e estão selecionados.

### Módulos E5 e endpoints afetados

- Módulos E5 afetados: **nenhum** (mudança de processo/governança de repositório; não altera Apresentação, API REST, Domínio/Serviços, Persistência ou Integrações/Adaptadores).
- Endpoints `docs/api/openapi.yaml` envolvidos: **nenhum**.

### ADRs aplicáveis

- [ADR-001 — Stack tecnológica do MIAU](../../../docs/adr/ADR-001-stack.md): contexto de Playwright/testes; sem desvio.
- [ADR-003 — Fronteira estrita via API RESTful](../../../docs/adr/ADR-003-api-restful.md): sem impacto (nenhum endpoint/contrato alterado).
- ADR-002 (estratégia de teste, ponto 2 do CR-01): dependência direta para definir os checks obrigatórios; esta change não o cria.

Não há desvio da arquitetura definida; não é necessário um novo ADR.

## Risks / Trade-offs

- [Sem CI existente] → A proteção por required checks só pode ser ativada depois de o pipeline existir e publicar os nomes de checks; mitigar executando CR-01 ponto 2 antes/ em conjunto.
- [Configuração fora do git] → A regra não é auditável apenas pelo repo; mitigar documentando passos e verificação em `tasks.md` e capturando evidência (screenshot/registo) no PR.
- [Bloqueio por checks pendentes] → Nomes de jobs errados bloqueiam merges; mitigar com nomes estáveis e verificação pós-configuração.
- [Sem bypass admin] → Pode atrasar correções urgentes; mitigar por processo de hotfix via PR prioritário (não por bypass).

## Migration Plan

1. Criar/confirmar pipeline CI com jobs `lint`, `build`, `test` (ou nomes acordados) verdes no `main`.
2. Configurar regra de proteção no `main` (GitHub branch protection/ruleset ou GitLab protected branch + merge request approvals/pipelines).
3. Ativar: PR obrigatório, 1 aprovação, required checks selecionados, bypass de administradores desativado.
4. Verificar com teste real: push direto (deve falhar), PR sem aprovação (merge bloqueado), PR com check falhado (bloqueado), PR válido (permitido).
5. Rollback: apenas por alteração administrativa explícita na plataforma, com registo da justificação (não recomendado; conflui com o requisito do CR-01).

## Open Questions

- Nome final dos status checks (depende do workflow do CR-01 ponto 2): assumir `lint`, `build`, `test` até o pipeline ser definido.
- Plataforma efetiva (GitHub vs GitLab): passos documentados para ambas; aplicar na plataforma em uso.
