# Design: uc-07-s3-consulta-boletins-tutor

## Context

Ver proposal.md (Why) para a motivação e specs/boletim-internamento/spec.md para os requisitos.

Estado atual relevante:

- A tabela `boletins` (`id`, `animal_id`, `tutor_id`, `data_boletim`, `estado`, `resumo JSON`, `criado_em`) já guarda tudo o que o tutor precisa de ver. O `resumo` inclui o estado, a evolução, `parametrosDoDia` e `notas`.
- `boletim-internamento/routes.js` só trata o `POST` em `/boletins`.
- `apps/web/pages/internamentos.js` (UC-04.S1) carrega o internamento no `getServerSideProps` com o cookie `miau_token` e mostra os dados com test ids próprios.
- `hasTutorAnimalAssociation` já existe em `persistence/mysql.js` e é usada pelo UC-04.S1.

## Goals / Non-Goals

**Goals:**

- Listagem dos boletins para o tutor associado, na API e na área de internamentos.

**Non-Goals:**

- Paginação. Um internamento dura poucos dias e tem poucos boletins.
- Listagem para o veterinário e marcação de "lido".

## Decisions

### D1: Endpoint

`GET /api/v1/animais/{id}/internamento/boletins` (só `TUTOR`). Devolve `200` com `BoletimLista`: `{ animalId, boletins: BoletimResponse[] }`, ordenado por `dataBoletim` descendente e, em caso de empate, por `criado_em` descendente. Respostas de erro: `401`, `403`, `404` e `500`. Um animal sem boletins devolve `boletins: []`.

Alternativa considerada: incluir os boletins no `GET /api/v1/animais/{id}/internamento` (UC-04.S1). Foi rejeitada porque alteraria o payload e o teste de outro slice. O sub-recurso `/boletins` já existe no contrato.

### D2: Autorização

O endpoint exige o papel `TUTOR` e `hasTutorAnimalAssociation`. Sem associação devolve `403` (BR-01, o mesmo padrão do UC-04.S1). Um animal inexistente devolve `404`. Um token de veterinário recebe `403`, porque neste slice a lista é a vista do tutor. O `tutor_id` do boletim não é usado para filtrar: a associação em `tutor_animals` é a fonte de verdade, como nos outros UC.

### D3: Persistência

A função `listBoletinsByAnimal(animalId)` faz um `SELECT` ordenado e converte cada linha para a forma do `BoletimResponse` (`boletimId`, `animalId`, `tutorId`, `dataBoletim` como `YYYY-MM-DD`, `status` e `resumo` já interpretado do JSON).

### D4: Apresentação (`apps/web/pages/internamentos.js`)

O `getServerSideProps` faz o segundo pedido (`GET /boletins`) em paralelo com o do internamento. Uma falha na lista não esconde os dados do UC-04.S1: mostra-se uma mensagem só na secção. A secção "Boletins diários" mostra cada boletim em `data-testid="boletim-diario"`, com `boletim-diario-data`, `boletim-diario-internamento` (estado do internamento e equipa responsável), `boletim-diario-notas` e `boletim-diario-sinais` (temperatura, frequência cardíaca e respiratória da leitura mais recente de `parametrosDoDia`, com a hora em `<time dateTime=recolhidaEm>`). Não mostra o `status` de envio nem a lista de leituras nem a evolução: o tutor já vê os sinais vitais atuais e a evolução noutras secções da mesma página. A API devolve o `BoletimResponse` completo; a simplificação é só da vista. Um boletim sem notas mostra "Sem notas do veterinário." em `boletim-diario-notas`. Sem boletins, mostra "Ainda não há boletins para este internamento."

### Módulos E5 e ADRs aplicáveis

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-07.S3 | `GET /api/v1/animais/{id}/internamento/boletins` | Apresentação (Next.js) · API REST (Node.js, `boletim-internamento`) · Domínio/Serviços · Persistência (MySQL na UE) |

- [ADR-001](../../../docs/adr/ADR-001-stack.md): Next.js, Node.js, MySQL na UE e Playwright com seed determinístico.
- [ADR-003](../../../docs/adr/ADR-003-api-restful.md): toda a interação passa por `/api/v1` em `docs/api/openapi.yaml`, com JWT e validação no servidor.
- Não há desvio da arquitetura nem é preciso um ADR novo.

## Risks / Trade-offs

- [O CT-07.3 depende do estado deixado pelos testes anteriores (CT-07.1 e CT-07.2 também criam boletins da Luna)] → O teste verifica que existe pelo menos o boletim que ele próprio envia, identificado pelas notas, e não um número exato.
- [Uma segunda chamada à API torna a página de internamentos mais lenta] → Os dois pedidos correm em paralelo.

## Migration Plan

Não há alterações à base de dados. Rollback: reverter o commit.
