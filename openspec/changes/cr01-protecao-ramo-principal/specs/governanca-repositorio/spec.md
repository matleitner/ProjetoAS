## Purpose

Definir a política de proteção do ramo principal do repositório MIAU, garantindo que alterações só são integradas por pull request com revisão e verificações de pipeline obrigatórias.

## ADDED Requirements

### Requirement: Integração no ramo principal apenas por pull request
O sistema de controlo de versões SHALL impedir pushes diretos no ramo principal (`main`) e SHALL exigir que toda a alteração seja integrada através de pull request.

#### Scenario: Push direto ao ramo principal é rejeitado
- **WHEN** um colaborador tenta fazer push de commits diretamente para `main` (dado que a proteção do ramo principal está ativa)
- **THEN** o sistema de controlo de versões recusa o push e a alteração não é integrada em `main`

#### Scenario: Alteração integrada por pull request
- **WHEN** um colaborador submete uma alteração através de pull request direcionado a `main` (dado que não existem pushes diretos permitidos)
- **THEN** o sistema de controlo de versões aceita a submissão do pull request para avaliação, sem integração imediata em `main`

### Requirement: Aprovação obrigatória antes de merge
O sistema de controlo de versões SHALL exigir pelo menos 1 aprovação válida num pull request antes de permitir o merge para `main`.

#### Scenario: Merge bloqueado sem aprovação
- **WHEN** um pull request para `main` não tem aprovações (dado que a regra de proteção exige 1 aprovação)
- **THEN** o sistema de controlo de versões bloqueia o merge

#### Scenario: Merge permitido após aprovação
- **WHEN** um pull request para `main` recebe pelo menos 1 aprovação válida e as restantes condições de proteção estão satisfeitas
- **THEN** o sistema de controlo de versões permite o merge

### Requirement: Verificações do pipeline obrigatórias
O sistema de controlo de versões SHALL exigir que as verificações do pipeline configuradas como required checks (lint, build, testes) concluam com sucesso antes de permitir o merge para `main`.

#### Scenario: Merge bloqueado com verificação falhada
- **WHEN** um pull request para `main` tem uma verificação obrigatória do pipeline (lint, build ou testes) em falha ou pendente (dado que os checks são required)
- **THEN** o sistema de controlo de versões bloqueia o merge

#### Scenario: Merge bloqueado sem execução das verificações
- **WHEN** um pull request para `main` não apresenta resultados das verificações obrigatórias do pipeline
- **THEN** o sistema de controlo de versões bloqueia o merge até que os required checks sejam executados com sucesso

### Requirement: Regra de proteção não contornável
A regra de proteção do ramo principal SHALL aplicar-se a todos os utilizadores, incluindo administradores, sem mecanismo de bypass.

#### Scenario: Administrador não contorna a proteção
- **WHEN** um utilizador com privilégios de administrador tenta fazer merge de um pull request que não cumpre as condições de proteção (dado que o bypass para administradores está desativado)
- **THEN** o sistema de controlo de versões bloqueia o merge nas mesmas condições aplicadas aos restantes utilizadores

#### Scenario: Administrador não faz push direto
- **WHEN** um utilizador com privilégios de administrador tenta fazer push direto para `main` (dado que a proteção não admite bypass)
- **THEN** o sistema de controlo de versões recusa o push
