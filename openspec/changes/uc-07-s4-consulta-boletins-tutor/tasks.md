# Tasks: uc-07-s4-consulta-boletins-tutor

## 1. Contrato da API

- [ ] 1.1 Em `docs/api/openapi.yaml`, acrescentar o `get` em `/api/v1/animais/{id}/internamento/boletins` (schema `BoletimLista`; respostas 200/401/403/404/500; `bearerAuth`; tag `internamento`; `operationId` único) e o UC-07.S4 à descrição do contrato. Verificar que o YAML é válido, que os `$ref` resolvem e que o `post` existente não mudou.

## 2. Persistência e domínio

- [ ] 2.1 Acrescentar `listBoletinsByAnimal(animalId)` a `persistence/mysql.js` (ordenada por `data_boletim` e `criado_em` descendentes, com mapeamento para `BoletimResponse`). Verificar através da rota da tarefa 3.1.
- [ ] 2.2 Implementar `listarBoletinsTutor` em `boletim-internamento/service.js` (papel `TUTOR` e `hasTutorAnimalAssociation`, ou `403`; animal inexistente, `404`). Verificar `200` para `TUTOR_ID` e `403` para `OTHER_TUTOR_ID` e para o token de veterinário.

## 3. API REST

- [ ] 3.1 Em `boletim-internamento/routes.js`, encaminhar `GET /boletins` para `listarBoletinsTutor`, mantendo o `POST` e o `GET /rascunho`. Verificar com `curl` os códigos 200/401/403/404.

## 4. Apresentação

- [ ] 4.1 Acrescentar a secção "Boletins diários" a `apps/web/pages/internamentos.js`, com o pedido em paralelo no `getServerSideProps`, `data-testid="boletim-diario"` por boletim (data, estado, parâmetros com `recolhidaEm` e notas) e a mensagem para a lista vazia. Verificar que o CT-04.1 continua a passar.

## 5. Teste automático do slice

- [ ] 5.1 Criar `tests/e2e/ct-07.4.spec.js` com o teste `CT-07.4 Tutor consulta os boletins recebidos`. Cobre: o veterinário envia um boletim com notas únicas; o tutor recebe `200` e a lista contém esse boletim (data, estado, parâmetros com timestamp e notas), ordenada por data descendente; `OTHER_TUTOR_ID` recebe `403`; sem token, `401`; na UI `/internamentos`, um `boletim-diario` com essas notas. Acrescentar o script `test:e2e:ct-07.4` ao `package.json`. Verificar que passa.
- [ ] 5.2 Correr `npm run test:e2e` e verificar que a suite completa passa sem regressões.

## 6. Validação final

- [ ] 6.1 Correr `openspec validate uc-07-s4-consulta-boletins-tutor --strict` e confirmar que o change valida.
