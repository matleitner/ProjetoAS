# Tasks: uc-07-s5-limite-diario-boletim

## 1. Contrato da API

- [ ] 1.1 Em `docs/api/openapi.yaml`, acrescentar a BR-07 à descrição do `409` do `post` de `/boletins`, `jaRegistadoHoje` (boolean, obrigatório) a `BoletimRascunho` e o UC-07.S5 à descrição do contrato. Verificar que o YAML é válido e que os `$ref` resolvem.

## 2. Persistência

- [ ] 2.1 Acrescentar `UNIQUE KEY uq_boletim_animal_dia (animal_id, data_boletim)` ao `CREATE TABLE boletins` em `apps/api/db/schema.sql`. Verificar que `npm run db:reset` corre sem erros.
- [ ] 2.2 Acrescentar `findBoletimByAnimalAndDate` e `updateBoletimEstado` a `persistence/mysql.js`. Verificar através das tarefas 3.1 e 3.2.

## 3. Domínio e API REST

- [ ] 3.1 Em `enviarBoletimDiario`, verificar a BR-07 antes de notificar (`ConflictError`, ou `409`) e converter `ER_DUP_ENTRY` em `409`. Verificar `201` no primeiro envio e `409` no segundo, com a mensagem da BR-07.
- [ ] 3.2 Mudar a ordem para gravar `PENDENTE`, notificar e atualizar para `ENVIADO` (design D2). Verificar que o CT-07.1 devolve `ENVIADO` e o CT-07.2 devolve `202` com `PENDENTE`.
- [ ] 3.3 Acrescentar `jaRegistadoHoje` ao rascunho. Verificar `false` antes do envio e `true` depois.

## 4. Apresentação

- [ ] 4.1 Em `apps/web/pages/boletim.js`, mostrar `boletim-ja-registado` e desativar o botão quando `jaRegistadoHoje`, e mostrar a mensagem do `409` em `boletim-status`. Verificar manualmente com o token de veterinário depois de um envio.

## 5. Testes automáticos do slice

- [ ] 5.1 Acrescentar `resetDatabase()` a `tests/e2e/fixtures.js` e verificar que, depois de a chamar, `GET /boletins` do tutor devolve uma lista vazia.
- [ ] 5.2 Acrescentar `test.beforeEach(resetDatabase)` aos testes `ct-07.1` a `ct-07.4`, e `resetDatabase()` entre a parte da API e a da UI no CT-07.1 e no CT-07.3, sem mudar os nomes dos testes nem as verificações. Verificar que os quatro passam isoladamente e em conjunto.
- [ ] 5.3 Criar `tests/e2e/ct-07.5.spec.js` com o teste `CT-07.5 Segundo boletim no mesmo dia é recusado`. Cobre: `beforeEach` com `resetDatabase()`; primeiro envio `201`; segundo envio, com outras notas, `409`; o tutor vê exatamente 1 boletim com as notas originais; o rascunho devolve `jaRegistadoHoje: true`; na UI `/boletim`, `boletim-ja-registado` visível e botão desativado. Acrescentar o script `test:e2e:ct-07.5` ao `package.json`. Verificar que passa.
- [ ] 5.4 Correr `npm run test:e2e` e verificar que a suite completa passa sem regressões (CT-01.1 a CT-08.2).

## 6. Validação final

- [ ] 6.1 Correr `openspec validate uc-07-s5-limite-diario-boletim --strict` e confirmar que o change valida.
