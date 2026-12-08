# Proposal: uc-07-s4-consulta-boletins-tutor

## Why

O objetivo do UC-07, segundo a SRS, é que o tutor receba um resumo estruturado e deixe de ligar para a receção. Hoje o boletim é gerado e "enviado" (UC-07.S1), mas o tutor não tem onde o ler: não há nenhum endpoint nem ecrã de consulta, e o simulador de notificações só guarda o envio em memória. Sem esta vista, o boletim não chega efetivamente ao tutor.

Este slice (UC-07.S4, um slice novo que ainda não consta da Tabela 3 da SRS) é o segundo de três que completam o UC-07:

- **S3:** rascunho e notas;
- **S4:** consulta dos boletins pelo tutor;
- **S5:** limite de um boletim por dia.

## What Changes

- **Consulta pelo tutor:** o tutor autenticado consulta, na área de internamentos, os boletins diários de um animal associado à sua conta, do mais recente para o mais antigo. Cada boletim mostra a data, o estado de envio, o estado do internamento, os parâmetros do dia com timestamp e as notas do veterinário (BR-01, BR-03).
- **Acesso:** um tutor sem associação ao animal recebe permissão negada e os boletins não são divulgados (BR-01).
- Novo caso de teste: **CT-07.4**, ainda não presente na Tabela 4 da SRS.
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
- Testes: `tests/e2e/ct-07.4.spec.js` é novo.
- Contrato: `docs/api/openapi.yaml`.
- Dependência: é independente do UC-07.S3, mas recomenda-se implementá-lo depois, para que os boletins já tenham as notas do veterinário.
- SRS: acrescentar o slice UC-07.S4 e o CT-07.4 na próxima entrega.
