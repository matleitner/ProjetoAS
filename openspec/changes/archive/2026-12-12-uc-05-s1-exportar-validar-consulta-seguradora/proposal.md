## Why

O MIAU não suporta a comunicação de dados de consultas a seguradoras, impedindo que um tutor submeta uma consulta para comparticipação/validação pela sua seguradora. É necessário permitir que a clínica partilhe, de forma controlada e auditável, o dossiê de uma consulta do tutor com a seguradora respetiva, e que a decisão da seguradora (aceitação/recusa) fique registada no sistema.

## What Changes

- Introduzir o conceito de **seguradora parceira** do MIAU: apenas seguradoras com parceria ativa são elegíveis para integração/submissão (catálogo controlado).
- Estender o **perfil do tutor** com dados de seguro: `email`, `número de contacto`, `seguradora parceira` (referência) e `nº de apólice`. A seguradora do tutor é resolvida pelo perfil (sem seleção no momento do envio).
- Permitir submeter um **pedido de validação** de uma consulta à seguradora parceira do tutor, construindo um dossiê com: identificação do titular/apólice (nome, email, contacto, nº apólice), identificação do animal (nome, espécie, raça, microchip, data de nascimento), identificação da consulta (id, data/hora, veterinário, motivo) e metadados de auditoria (quem submeteu, quando).
- Integrar com a seguradora como **sistema externo** através de adaptador + simulador (sem papel de utilizador SEGURADORA no MIAU): o MIAU envia o dossiê e regista a decisão devolvida.
- Registar o **estado do pedido** de validação (`PENDENTE`, `ACEITE`, `RECUSADA`) e o motivo da decisão, sem alterar a consulta original.
- Aplicar regras de elegibilidade: submissão recusada (erro de negócio, mensagem clara) quando o tutor não tem apólice/seguradora parceira configurada ou quando a seguradora não é parceira ativa.
- Expor ao tutor (e, a confirmar, ao veterinário) o estado do pedido de validação da consulta.

## Capabilities

### New Capabilities
- `seguro-consulta`: submissão do dossiê de consulta à seguradora parceira do tutor e registo da decisão de validação (aceite/recusada) via integração externa.

### Modified Capabilities
- (nenhuma — os requisitos existentes de `consultas` não mudam; a consulta permanece inalterada, sendo criado um pedido de validação associado.)

## Impact

- **Domínio/dados (Persistência/MySQL)**: novas entidades/atributos para seguradora parceira, dados de seguro no perfil do tutor (email, contacto, seguradora, nº apólice) e pedido de validação de consulta (estado, decisão, auditoria, ligação a consulta/tutor/seguradora). Requer migração de schema/seed.
- **API (OpenAPI/Node.js)**: novos endpoints para gerir/consultar dados de seguro do perfil do tutor (ou extensão do modelo de tutor), submeter pedido de validação e consultar estado/decisão; contrato `docs/api/openapi.yaml` deve ser atualizado (ADR-003). Sem novos papéis JWT (mantém TUTOR/VETERINARIO).
- **Integrações**: novo adaptador `seguradora` + `seguradora-simulator` (padrão dos adaptadores IoT existentes), com contrato determinístico para testes.
- **Apresentação (Next.js)**: evolução do perfil/login do tutor para mostrar dados de seguradora; ação de submissão e visualização do estado de validação no contexto da consulta.
- **Segurança/RGPD**: minimização de dados no dossiê, auditoria de quem submeteu/quando, dados em MySQL UE (ADR-001).
- **Testes**: novos casos E2E (Playwright) e validação de contrato conforme ADR-002.
- **Decisões em aberto**: (1) submissão de consulta agendada vs. apenas consulta realizada/associada a registo clínico; (2) inclusão de evidência clínica (passaporte clínico) no dossiê; (3) resposta síncrona (simulador MVP) vs. assíncrona/callback; (4) custos/fatura fora de âmbito atual.
