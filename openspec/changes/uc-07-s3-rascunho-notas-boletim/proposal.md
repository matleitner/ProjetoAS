# Proposal: uc-07-s3-rascunho-notas-boletim

## Why

O UC-07 (Enviar boletim diário de internamento) foi entregue nos slices UC-07.S1 e UC-07.S2 (capability `boletim-internamento`). Ainda não cumpre o objetivo da SRS, que é um resumo estruturado e validado pelo veterinário:

- a página `/boletim` envia sempre `dataBoletim: '2026-12-08'` e as notas fixas `'Evolução favorável.'`, por isso o veterinário não vê o que vai enviar e não pode escrever as notas;
- a data do boletim vem do cliente, que pode indicar qualquer dia;
- as notas são opcionais, por isso um boletim pode chegar ao tutor sem nenhuma validação clínica (BR-04).

Este slice (UC-07.S3, um slice novo que ainda não consta da Tabela 3 da SRS) é o primeiro de três que completam o UC-07:

- **S3:** rascunho e notas;
- **S4:** consulta dos boletins pelo tutor;
- **S5:** limite de um boletim por dia.

## What Changes

- **Rascunho do boletim:** o veterinário associado obtém um rascunho do boletim do dia, pré-preenchido pelo sistema com a data, o estado, a evolução e os parâmetros do dia com timestamp (BR-03).
- **Notas obrigatórias:** o envio passa a exigir as notas escritas pelo veterinário (BR-04). Um envio sem notas é recusado.
- **Data do servidor:** a data do boletim passa a ser o dia atual em Europe/Lisbon, calculado pelo servidor. O campo `dataBoletim` do pedido fica obsoleto e é ignorado.
- **Página `/boletim`:** mostra o rascunho e um campo de notas, em vez dos valores fixos.
- Novo caso de teste: **CT-07.3**, ainda não presente na Tabela 4 da SRS.
- Contrato `docs/api/openapi.yaml`:
  - `GET /api/v1/animais/{id}/internamento/boletins/rascunho` é novo (veterinário).
  - `POST /api/v1/animais/{id}/internamento/boletins` muda: **BREAKING**, porque o corpo passa a ser obrigatório com `notas`, e `dataBoletim` fica `deprecated`. Os únicos clientes são a página `/boletim` e os testes CT-07.1 e CT-07.2, que este change atualiza.
- Fora do âmbito: a vista do tutor (UC-07.S4), o limite diário (UC-07.S5), o reenvio de boletins `PENDENTE` e a edição de boletins enviados.

## Capabilities

### New Capabilities

- Nenhuma.

### Modified Capabilities

- `boletim-internamento`: o requisito "UC-07 Enviar boletim diário de internamento" passa a exigir as notas do veterinário e a data calculada pelo sistema. Acrescenta-se o requisito do rascunho do boletim. O requisito do UC-07.S2 (tratamento de falha) não muda.

## Impact

- API REST (Node.js): `apps/api/src/modules/boletim-internamento/routes.js` e `service.js`.
- Apresentação (Next.js): `apps/web/pages/boletim.js`.
- Testes: `tests/e2e/ct-07.3.spec.js` é novo; `ct-07.1.spec.js` e `fixtures.js` são ajustados.
- Contrato: `docs/api/openapi.yaml`.
- Persistência: sem alterações ao schema.
- SRS: acrescentar o slice UC-07.S3 e o CT-07.3 na próxima entrega.
