## Why

O CR-01 (ponto 3) exige proteção do ramo principal para garantir qualidade e rastreabilidade das alterações ao MIAU. O pipeline do CR-01 (ponto 2) já existe em `.github/workflows/tests.yml` e corre em cada pull request e push para `main`, mas o `main` não tem regra de proteção: continuam a ser possíveis alterações diretas sem revisão e merges com verificações falhadas.

## What Changes

- Definir a política de proteção do ramo principal (`main`): integração apenas por pull request, com **push direto proibido**.
- Exigir **1 aprovação** obrigatória antes de merge.
- Exigir **verificações do pipeline como required checks** antes de merge: `lint-build` (lint com ESLint e build da web) e `e2e` (testes Playwright).
- Exigir que a regra **não seja contornável**, incluindo administradores.
- Documentar os passos de configuração no GitHub e o modo de verificação de que a regra está ativa (entregue no `tasks.md`; execução/configuração fora deste artefacto de planeamento).

## Capabilities

### New Capabilities
- `governanca-repositorio`: política de proteção do ramo principal e verificações obrigatórias de pipeline para integração de alterações.

### Modified Capabilities
- (nenhuma)

## Impact

- Código/aplicação: nenhum impacto funcional direto no código do MIAU (API/web/BD).
- CI/CD: usa o workflow existente `.github/workflows/tests.yml`, cujos jobs `lint-build` e `e2e` publicam os status checks a tornar obrigatórios; os nomes dos jobs passam a ser parte do contrato da regra.
- Configuração do repositório (GitHub): regra de proteção/branch ruleset no `main` (PR obrigatório, 1 aprovação, required checks, sem bypass para admins) — configuração administrativa fora do git.
- ADR/processo: alinha com o CR-01 (ponto 3) e depende da estratégia de teste/pipeline definida no CR-01 (ponto 2) para o nome dos checks; sem desvio da arquitetura de produto (ADR-001/003).
