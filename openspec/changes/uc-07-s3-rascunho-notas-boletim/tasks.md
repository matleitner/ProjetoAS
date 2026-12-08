# Tasks: uc-07-s3-rascunho-notas-boletim

## 1. Contrato da API

- [ ] 1.1 Em `docs/api/openapi.yaml`, acrescentar `GET /api/v1/animais/{id}/internamento/boletins/rascunho` (schema `BoletimRascunho`; respostas 200/401/403/404/409/500; `bearerAuth`; tag `internamento`; `operationId` único). Verificar que o YAML é válido e que os `$ref` resolvem.
- [ ] 1.2 Alterar o `post` de `/boletins`: `requestBody.required: true`, `BoletimRequest.required: [notas]` (`minLength: 1`, `maxLength: 2000`), `dataBoletim` com `deprecated: true` e a descrição do `400` com as notas em falta. Acrescentar o UC-07.S3 à descrição do contrato. Verificar que nenhum path existente foi removido.

## 2. Domínio (boletim-internamento/service.js)

- [ ] 2.1 Extrair `comporResumoDoDia(animalId)` e `dataHojeClinica()` (Europe/Lisbon) de `enviarBoletimDiario`, sem mudar a forma do `resumo`. Verificar que o CT-07.2 continua a passar.
- [ ] 2.2 Implementar `obterRascunhoBoletim` (papel `VETERINARIO` com associação; internamento ativo, ou `409`). Verificar `200` para a Dra. Marta e a Luna, e `403` com token de tutor.
- [ ] 2.3 No envio, validar as notas (aparadas, entre 1 e 2000 caracteres; caso contrário, `ValidationError`) antes de notificar, e ignorar `dataBoletim` em favor de `dataHojeClinica()`. Verificar `400` sem notas e `201` com `dataBoletim` igual ao dia de hoje em Lisboa.

## 3. API REST (boletim-internamento/routes.js)

- [ ] 3.1 Alargar a regex para o sufixo opcional `/rascunho`, encaminhar `GET /rascunho` e mapear `ValidationError` para `400`, mantendo `OPTIONS`/CORS, `401` sem token e `404` para um UUID inválido. Verificar com `curl` os códigos 200/400/401/403/404 dos dois endpoints.

## 4. Apresentação

- [ ] 4.1 Em `apps/web/pages/boletim.js`, carregar o rascunho no `getServerSideProps`, mostrar `rascunho-data`, `rascunho-estado`, a evolução e `rascunho-parametro` (com o `recolhidaEm`), acrescentar `<textarea aria-label="Notas">` com validação de notas vazias e remover a data e as notas fixas. Manter o botão "Enviar boletim diário" e os test ids existentes. Verificar manualmente com o token de veterinário.

## 5. Testes automáticos do slice

- [ ] 5.1 Acrescentar `hojeClinica()` a `tests/e2e/fixtures.js`. Verificar que devolve `YYYY-MM-DD` em Europe/Lisbon.
- [ ] 5.2 Ajustar `tests/e2e/ct-07.1.spec.js`, mantendo o nome `CT-07.1 Envio bem-sucedido de boletim diário`: esperar `dataBoletim === hojeClinica()` e `resumo.notas` igual às notas enviadas, e na UI preencher as notas antes de enviar. Verificar que passa.
- [ ] 5.3 Criar `tests/e2e/ct-07.3.spec.js` com o teste `CT-07.3 Rascunho pré-preenchido e envio com notas do veterinário`. Cobre: rascunho `200` com `dataBoletim === hojeClinica()`, estado, evolução e parâmetros com timestamp; envio sem notas `400`; rascunho com token de tutor `403`; na UI, o veterinário vê o rascunho, escreve as notas, envia, e vê `boletim-confirmacao`. Acrescentar o script `test:e2e:ct-07.3` ao `package.json`. Verificar que passa.
- [ ] 5.4 Correr `npm run test:e2e` e verificar que a suite completa passa sem regressões (incluindo o CT-07.2).

## 6. Validação final

- [ ] 6.1 Correr `openspec validate uc-07-s3-rascunho-notas-boletim --strict` e confirmar que o change valida.
