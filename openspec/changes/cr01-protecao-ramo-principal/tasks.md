## 1. Pré-requisitos (pipeline / checks)

- [ ] 1.1 Confirmar que o pipeline CI do CR-01 (ponto 2) existe em `.github/workflows/` (ou equivalente) e publica status checks com nomes estáveis para `lint`, `build` e `testes` (ou `e2e`); verificar com uma execução verde no ramo de trabalho/PR e registar os nomes exatos dos checks.
- [ ] 1.2 Confirmar que os checks correm em eventos de `pull_request` (e `push` se aplicável) para o ramo `main`; verificar no histórico de execuções do CI que o PR recebe os status checks esperados.

## 2. Configuração da proteção do ramo principal (GitHub)

- [ ] 2.1 (GitHub) Em **Settings → Branches → Add branch protection rule** (ou **Settings → Rules → Rulesets**) para `main`, ativar “Require a pull request before merging”; verificar que a regra aparece ativa para o pattern `main`.
- [ ] 2.2 (GitHub) Na mesma regra, definir “Required approvals” = 1 e desativar bypass/allowances que permitam merge sem aprovação; verificar que o campo de aprovações obrigatórias mostra `1`.
- [ ] 2.3 (GitHub) Ativar “Require status checks to pass before merging” e selecionar os checks obrigatórios do pipeline (`lint`, `build`, `testes`/`e2e` — nomes confirmados na tarefa 1.1); opcionalmente ativar “Require branches to be up to date”; verificar que os checks selecionados ficam listados como required.
- [ ] 2.4 (GitHub) Ativar “Do not allow bypassing the above settings” / “Enforce for admins” (e remover bypass para administradores no ruleset); verificar que a opção de bypass para administradores está desativada.
- [ ] 2.5 (GitHub) Confirmar que “Allow force pushes” e “Allow deletions” permanecem desativados para `main`; verificar o estado final da regra.

## 3. Configuração da proteção do ramo principal (GitLab) — alternativa

- [ ] 3.1 (GitLab) Em **Settings → Repository → Protected branches**, proteger `main` com “Allowed to merge” restrito e “Allowed to push and merge” = ninguém/role mínimo que impeça push direto; verificar que `main` aparece como protected.
- [ ] 3.2 (GitLab) Em **Settings → Merge requests**, configurar “Approvals required” = 1 (e regra de aprovação aplicável a `main`); verificar que o MR mostra requisito de 1 aprovação.
- [ ] 3.3 (GitLab) Em **Settings → Merge requests** / CI, ativar “Pipelines must succeed” (e “All discussions must be resolved” se adotado) para que o merge dependa do pipeline; verificar que um MR com pipeline falhado não permite merge.
- [ ] 3.4 (GitLab) Garantir que não existe permissão de bypass para administradores nas regras de aprovação/proteção aplicáveis; verificar com uma conta administrativa que o merge continua bloqueado quando os requisitos não estão cumpridos.

## 4. Verificação de que a regra está ativa (evidência)

- [ ] 4.1 Verificar bloqueio de push direto: executar `git push origin main` (ou push de um commit direto para `main`) a partir de uma conta autorizada e confirmar que o remoto rejeita o push; registar a mensagem de erro como evidência.
- [ ] 4.2 Verificar bloqueio sem aprovação: abrir um PR/MR para `main` com checks verdes e confirmar que o botão de merge está bloqueado até existir 1 aprovação; registar evidência (screenshot/estado do PR).
- [ ] 4.3 Verificar bloqueio por check falhado/pendente: abrir um PR/MR com um required check falhado ou pendente e confirmar que o merge está bloqueado; registar evidência.
- [ ] 4.4 Verificar ausência de bypass para administradores: com uma conta admin, repetir o cenário 4.1 ou 4.2 e confirmar que o bloqueio se mantém; registar evidência.
- [ ] 4.5 Verificar caminho feliz: num PR/MR com required checks verdes e 1 aprovação, confirmar que o merge passa a ser permitido; registar evidência e fechar a verificação.
