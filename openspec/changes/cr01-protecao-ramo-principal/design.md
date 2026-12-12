## Context

See proposal.md - Why.

Estado atual do repositório (GitHub): o ramo `main` não tem regra de proteção. O pipeline do CR-01 (ponto 2) existe em `.github/workflows/tests.yml`, corre em `pull_request` e `push` para `main` e tem dois jobs: `lint-build` (`npm run lint`, ESLint, e `npm run build:web`) e `e2e` (MySQL de serviço, seed determinístico e `npm run test:e2e`). A estratégia de teste está no ADR-002.

## Goals / Non-Goals

**Goals:**
- Definir a política de proteção do `main` (PR obrigatório, 1 aprovação, required checks de lint/build/testes, sem bypass para administradores).
- Definir os passos de configuração e verificação no GitHub como tarefas verificáveis.
- Tornar explícita a dependência dos required checks em relação ao pipeline CI (jobs com nomes estáveis).

**Non-Goals:**
- Não implementar o workflow de CI nem alterar código da aplicação nesta change (ponto 2 do CR-01 / changes próprias).
- Não criar/alterar endpoints de `docs/api/openapi.yaml`.
- Não alterar módulos de runtime (Apresentação, API REST, Domínio, Persistência, Integrações).

## Decisions

- **D1: Proteção aplicada na plataforma de hosting (GitHub), não no código.**
  - Racional: regras de branch protection/ruleset são configuração do repositório; o repo versiona apenas o pipeline que emite os status checks.
  - Alternativa considerada: hooks locais (`pre-push`) — rejeitada porque é contornável localmente e não garante enforcement no remoto.

- **D2: Required checks com os nomes dos jobs do pipeline: `lint-build` e `e2e`.**
  - Racional: a proteção referencia nomes de checks; nomes instáveis quebram o gate.
  - Alternativa considerada: exigir apenas "pipeline passou" sem checks nomeados — rejeitada por não garantir cobertura explícita de lint/build/testes.

- **D3: Sem bypass para administradores (`enforce_admins` / equivalente).**
  - Racional: o CR-01 exige que ninguém contorne a regra; reduz risco de integração não verificada.
  - Alternativa considerada: permitir bypass a administradores para emergências — rejeitada por conflituar com o requisito do CR-01; exceções devem ser tratadas por processo explícito fora desta regra.

- **D4: Dependência explícita do pipeline (CR-01 ponto 2).**
  - Racional: os status checks só aparecem para seleção depois de o workflow ter corrido pelo menos uma vez num PR. A configuração da proteção fica concluída quando `lint-build` e `e2e` estão selecionados como required.

### Módulos E5 e endpoints afetados

- Módulos E5 afetados: **nenhum** (mudança de processo/governança de repositório; não altera Apresentação, API REST, Domínio/Serviços, Persistência ou Integrações/Adaptadores).
- Endpoints `docs/api/openapi.yaml` envolvidos: **nenhum**.

### ADRs aplicáveis

- [ADR-001 — Stack tecnológica do MIAU](../../../docs/adr/ADR-001-stack.md): contexto de Playwright/testes; sem desvio.
- [ADR-003 — Fronteira estrita via API RESTful](../../../docs/adr/ADR-003-api-restful.md): sem impacto (nenhum endpoint/contrato alterado).
- ADR-002 (estratégia de teste, ponto 2 do CR-01): dependência direta para definir os checks obrigatórios; esta change não o cria.

Não há desvio da arquitetura definida; não é necessário um novo ADR.

## Risks / Trade-offs

- [Renomear jobs em `tests.yml`] → A regra deixa de encontrar o check e bloqueia todos os merges; mitigar tratando os nomes `lint-build` e `e2e` como estáveis e atualizando a regra no mesmo PR que os renomear.
- [Configuração fora do git] → A regra não é auditável apenas pelo repo; mitigar documentando passos e verificação em `tasks.md` e capturando evidência (screenshot/registo) no PR.
- [Bloqueio por checks pendentes] → Nomes de jobs errados bloqueiam merges; mitigar com nomes estáveis e verificação pós-configuração.
- [Sem bypass admin] → Pode atrasar correções urgentes; mitigar por processo de hotfix via PR prioritário (não por bypass).

## Migration Plan

1. Confirmar que os jobs `lint-build` e `e2e` ficam verdes num PR para `main`.
2. Configurar a regra de proteção no `main` (GitHub branch protection ou ruleset).
3. Ativar: PR obrigatório, 1 aprovação, required checks selecionados, bypass de administradores desativado.
4. Verificar com teste real: push direto (deve falhar), PR sem aprovação (merge bloqueado), PR com check falhado (bloqueado), PR válido (permitido).
5. Rollback: apenas por alteração administrativa explícita na plataforma, com registo da justificação (não recomendado; conflui com o requisito do CR-01).
