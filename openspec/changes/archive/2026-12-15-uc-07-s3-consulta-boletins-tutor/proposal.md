# Proposal: uc-07-s3-consulta-boletins-tutor

## Why

O objetivo do UC-07, segundo a SRS, é que o tutor receba um resumo estruturado e deixe de ligar para a receção. Hoje o boletim é gerado e "enviado" (UC-07.S1), mas o tutor não tem onde o ler: não há nenhum endpoint nem ecrã de consulta, e o simulador de notificações só guarda o envio em memória. Sem esta vista, o boletim não chega efetivamente ao tutor.

Este slice (UC-07.S3, ainda não consta da Tabela 3 da SRS) completa o UC-07, depois do S1 (envio) e do S2 (falha no envio): dá ao tutor a vista dos boletins.

## What Changes

- **Consulta pelo tutor:** o tutor autenticado consulta, na área de internamentos, os boletins diários de um animal associado à sua conta, do mais recente para o mais antigo. Cada boletim mostra a data, o estado do internamento e a equipa responsável, as notas do veterinário, quando existirem, e um resumo dos sinais vitais (a leitura mais recente do boletim, com a hora) (BR-01, BR-03). O estado de envio (`ENVIADO`/`PENDENTE`) é informação interna da clínica e não é mostrado ao tutor; a lista completa de leituras e a evolução também não, para manter a vista simples.
- **Acesso:** um tutor sem associação ao animal recebe permissão negada e os boletins não são divulgados (BR-01).
- Novo caso de teste: **CT-07.3**, ainda não presente na Tabela 4 da SRS.
- Contrato `docs/api/openapi.yaml`: `GET /api/v1/animais/{id}/internamento/boletins` é novo (tutor), no path que já existe para o `POST`.
- Fora do âmbito: as notificações por e-mail, SMS ou push reais, a marcação de "lido" e a consulta dos boletins pelo veterinário.

## Capabilities

### New Capabilities

- Nenhuma.

### Modified Capabilities

- `boletim-internamento`: acrescenta o requisito da consulta dos boletins pelo tutor. Os requisitos existentes não mudam.

## Impact

- API REST (Node.js): `apps/api/src/modules/boletim-internamento/routes.js` e `service.js` (o `GET` da lista).
- Persistência (MySQL na UE): a função `listBoletinsByAnimal` em `persistence/mysql.js`. Sem alterações ao schema.
- Apresentação (Next.js): secção "Boletins diários" em `apps/web/pages/internamentos.js`.
- Testes: `tests/e2e/ct-07.3.spec.js` é novo.
- Contrato: `docs/api/openapi.yaml`.
- Dependência: nenhuma. As notas continuam opcionais no envio (UC-07.S1), por isso a vista mostra também boletins sem notas.
- SRS: acrescentar o slice UC-07.S3 e o CT-07.3 na próxima entrega.
