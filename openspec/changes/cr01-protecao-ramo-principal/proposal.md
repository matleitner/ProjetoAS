## Why

O CR-01 (ponto 3) exige proteção do ramo principal para garantir qualidade e rastreabilidade das alterações ao MIAU. Atualmente o repositório não tem workflow de CI em `.github/workflows/` nem regra de proteção de ramo versionada/configurada, o que permite alterações diretas no `main` sem revisão nem verificações automáticas.

## What Changes

- Definir a política de proteção do ramo principal (`main`): integração apenas por pull request, com **push direto proibido**.
- Exigir **1 aprovação** obrigatória antes de merge.
- Exigir **verificações do pipeline como required checks** (lint, build, testes) antes de merge.
- Exigir que a regra **não seja contornável**, incluindo administradores.
- Documentar os passos de configuração (GitHub/GitLab) e o modo de verificação de que a regra está ativa (entregue no `tasks.md`; execução/configuração fora deste artefacto de planeamento).

## Capabilities

### New Capabilities
- `governanca-repositorio`: política de proteção do ramo principal e verificações obrigatórias de pipeline para integração de alterações.

### Modified Capabilities
- (nenhuma)

## Impact

- Código/aplicação: nenhum impacto funcional direto no código do MIAU (API/web/BD).
- CI/CD: requer workflow de pipeline com jobs nomeados estáveis (lint, build, testes) a publicar status checks; `.github/workflows/` não existe atualmente.
- Configuração do repositório (GitHub/GitLab): regra de proteção/branch ruleset no `main` (PR obrigatório, 1 aprovação, required checks, sem bypass para admins) — configuração administrativa fora do git.
- ADR/processo: alinha com o CR-01 (ponto 3) e depende da estratégia de teste/pipeline definida no CR-01 (ponto 2) para o nome dos checks; sem desvio da arquitetura de produto (ADR-001/003).
