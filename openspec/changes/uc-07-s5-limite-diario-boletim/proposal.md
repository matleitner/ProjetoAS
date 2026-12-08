# Proposal: uc-07-s5-limite-diario-boletim

## Why

O UC-07 chama-se "Enviar boletim **diário**", mas hoje nada impede o veterinário de registar vários boletins do mesmo animal no mesmo dia. Isso pode acontecer por um duplo clique, por repetir o envio depois de um erro ou por dois membros da equipa. O tutor recebe então resumos repetidos ou contraditórios, o que vai contra o objetivo da SRS de dar um resumo único e estruturado. O grupo decidiu que deve haver no máximo um boletim por dia.

Este slice (UC-07.S5, um slice novo que ainda não consta da Tabela 3 da SRS) é o último de três que completam o UC-07:

- **S3:** rascunho e notas;
- **S4:** consulta dos boletins pelo tutor;
- **S5:** limite de um boletim por dia.

## What Changes

- **BR-07 (proposta):** no máximo um boletim por animal internado em cada dia de calendário (Europe/Lisbon). Um segundo envio no mesmo dia é recusado com `409`, sem alterar o boletim registado e sem notificar de novo o tutor. Um boletim `PENDENTE` (UC-07.S2) também conta como o boletim do dia. Usa-se BR-07 porque a SRS já refere uma BR-06 nos UC-05/UC-06.
- **Rascunho:** passa a indicar se o boletim do dia já foi registado (`jaRegistadoHoje`), e a página `/boletim` desativa o envio nesse caso.
- **Testes:** com a BR-07, os testes do UC-07 deixam de poder partilhar o estado da base de dados. Cada um passa a repor o seed antes de correr. Os IDs e o que os testes CT-07.1 a CT-07.4 verificam não mudam.
- Novo caso de teste: **CT-07.5**, ainda não presente na Tabela 4 da SRS.
- Contrato `docs/api/openapi.yaml`: o `409` do `POST /api/v1/animais/{id}/internamento/boletins` passa a incluir a BR-07, e `BoletimRascunho` ganha `jaRegistadoHoje`.
- Fora do âmbito: o reenvio de boletins `PENDENTE` (o endpoint futuro do UC-07.S2) e a substituição ou anulação do boletim do dia.

## Capabilities

### New Capabilities

- Nenhuma.

### Modified Capabilities

- `boletim-internamento`: acrescenta o requisito "BR-07 Um boletim diário por animal internado". Os requisitos existentes não mudam.

## Impact

- Persistência (MySQL na UE): `UNIQUE (animal_id, data_boletim)` na tabela `boletins` (`apps/api/db/schema.sql`), e as funções `findBoletimByAnimalAndDate` e `updateBoletimEstado` em `persistence/mysql.js`.
- Domínio e API: `boletim-internamento/service.js` (verificação da BR-07, ordem gravar → notificar → atualizar, e `jaRegistadoHoje`) e `routes.js` (o `409`).
- Apresentação: `apps/web/pages/boletim.js` (aviso e botão desativado).
- Testes: `tests/e2e/ct-07.5.spec.js` é novo; `fixtures.js` (`resetDatabase()`) e `ct-07.1` a `ct-07.4` são ajustados.
- Contrato: `docs/api/openapi.yaml`.
- Dependências: o UC-07.S3 (o rascunho e `dataHojeClinica()`) e o UC-07.S4 (o CT-07.5 verifica a lista do tutor) têm de estar implementados antes.
- SRS: acrescentar o slice UC-07.S5, a BR-07 e o CT-07.5 na próxima entrega.
