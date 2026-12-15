## 1. Dados de teste

- [x] 1.1 Acrescentar ao `apps/api/db/seed.sql` as consultas concluídas (`estado = 'CONCLUIDA'`, com `concluida_em` e observações) Dra. Marta–Luna (2026-01-10 09:30) e Dra. Marta–Milo (2026-02-20 16:45), sem `disponibilidade_id`; verificar com `npm run db:reset` que o seed aplica sem erros e que `SELECT COUNT(*) FROM consultas WHERE estado = 'CONCLUIDA'` devolve 2.
- [x] 1.2 Confirmar que as consultas acrescentadas não interferem com os CT-02.x (marcação, conflito e conclusão) nem com os CT-05/CT-09 da seguradora; verificar correndo esses testes.

## 2. API — leitura por papel (UC-01)

- [x] 2.1 Na persistência, criar o predicado "veterinário teve consulta com o animal" (`consultas` com `veterinario_id`, `animal_id` e `estado = 'CONCLUIDA'`); verificar por chamada direta que devolve verdadeiro para Marta–Luna e falso para Pedro–Milo.
- [x] 2.2 Confirmar que o serviço de animais aceita `{ userId, role }` (já existia no ramo principal): veterinário lê qualquer animal existente; outros papéis seguem a associação tutor–animal; verificar com `curl` que o Dr. Pedro obtém 200 em `GET /api/v1/animais/{Milo}` e `/historico-clinico`, e que o tutor Bruno continua a obter 403 na Luna.
- [x] 2.3 Em `GET /api/v1/animais`, devolver para o veterinário todos os animais com `tutorName` e `podeRegistarPassaporte` (predicado da 2.1), mantendo `associado`; para o tutor, só os seus animais; verificar com `curl` para Marta (Luna e Milo com `podeRegistarPassaporte: true`), Pedro (ambos `false`) e Ana (só Luna).

## 3. API — escrita no passaporte (UC-06)

- [x] 3.1 Substituir, em `passaporte-clinico/service.js`, a verificação pela clínica do animal (UC-09.S5) pelo predicado da 2.1, com a mensagem de 403 definida no design; verificar com `curl` que o Dr. Pedro recebe 403 ao escrever no Milo e que a Dra. Marta recebe 201 na Luna.
- [x] 3.2 Garantir que a ordem das validações mantém 404 para animal inexistente e 400 para dados em falta (pedido de veterinário com consulta anterior); verificar correndo `ct-06.2`.

## 4. Contrato

- [x] 4.1 Atualizar `docs/api/openapi.yaml`: descrição de `GET /api/v1/animais` por papel, campo `podeRegistarPassaporte` em `AnimalSummary`, leitura pelo veterinário em `GET /api/v1/animais/{animalId}` e `/historico-clinico`, e o novo motivo de 403 em `POST .../passaporte-clinico`; verificar que o YAML é válido (parse sem erros) e que nenhum endpoint novo foi criado.

## 5. Interface

- [x] 5.1 Na página Animais, apresentar a lista de animais visíveis (com o tutor, para o veterinário) e o fluxo A1 "sem animais"; verificar abrindo `/` como Ana, Bruno, Marta e Pedro.
- [x] 5.2 Na página Passaporte Clínico, mostrar o formulário só quando `podeRegistarPassaporte` for verdadeiro e, caso contrário, explicar que é necessária uma consulta anterior; verificar abrindo `/passaporte-clinico` como Marta (Luna: formulário) e Pedro (Milo: aviso).

## 6. Testes E2E

- [x] 6.1 Criar `CT-01.3 Consulta de animal pelo médico veterinário` em `tests/e2e/ct-01.3.spec.js` (Dr. Pedro consulta o Milo: 200 na API, perfil e histórico visíveis na UI, aviso de que não pode registar); verificar que passa.
- [x] 6.2 Criar `CT-06.3 Recusa por falta de consulta anterior com o animal` em `tests/e2e/ct-06.3.spec.js` (Dr. Pedro → Milo: 403 com a mensagem definida, nenhum registo criado no histórico); verificar que passa.
- [x] 6.3 Rever `CT-06.1 Registo bem-sucedido de entrada no passaporte clínico` para depender da consulta concluída Marta–Luna em vez da clínica; verificar que passa.
- [x] 6.4 Correr a suite E2E completa (`npm run test:e2e`) e confirmar que CT-01.1, CT-01.2, CT-01.3, CT-06.1, CT-06.2 e CT-06.3 passam, sem regressões nos restantes; condição para arquivar a change.
