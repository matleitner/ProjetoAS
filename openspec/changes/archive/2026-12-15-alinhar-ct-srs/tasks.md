# Tasks: alinhar-ct-srs

## 1. Requisitos e contrato

- [x] 1.1 Confirmar que o delta `specs/consultas/spec.md` contém os requisitos "UC-02 Marcar consulta" (CT-02.1) e "UC-02 Conflito de horário" (CT-02.2) alinhados com a Tabela 4 da SRS, e que os cabeçalhos coincidem com `openspec/specs/consultas/spec.md`; verificar com `openspec validate alinhar-ct-srs --strict`
- [x] 1.2 Confirmar que `docs/api/openapi.yaml` não precisa de alterações (`GET/POST /api/v1/consultas`, `GET /api/v1/veterinarios/me/consultas`, `GET /api/v1/animais/{id}/telemetria`) e verificar com `git diff --stat docs/api/openapi.yaml` sem alterações no fim da change

## 2. Domínio/Serviços e API — conflito de horário (UC-02.S2)

- [x] 2.1 Alterar as duas mensagens `409` de `createConsulta` em `apps/api/src/modules/consultas/service.js` para começarem por "O horário selecionado já não está disponível", mantendo `details` (`veterinarioId`, `dataHora`, `conflictsWith`); verificar com um `POST` duplicado que devolve `409` com a nova mensagem
- [x] 2.2 Extrair a regra de sobreposição de intervalos (30 min) para uma função do serviço `consultas`, usada por `assertNoScheduleConflict`, e verificar que o comportamento de `POST /api/v1/consultas` não muda (os CT-02.1 e CT-02.3 continuam a passar)
- [x] 2.3 Filtrar em `listConsultas` os horários livres que se sobrepõem a consultas marcadas do mesmo veterinário (D3), e verificar que, depois de marcar as 15:00 de 2026-12-13 da veterinária `cccc…`, o `GET /api/v1/consultas` deixa de listar as 15:00 e as 15:15

## 3. Apresentação

- [x] 3.1 Confirmar em `apps/web/pages/consultas.js` que, após `409`, a página mostra a mensagem da API em `conflito-horario`, limpa a seleção, recarrega os horários e lista alternativas selecionáveis (D4); corrigir só se o CT-02.2 o revelar e verificar com o teste 4.2
- [x] 3.2 Criar em `apps/web/components/` um componente de gráfico temporal em SVG (D5), com um gráfico por sinal vital (temperatura, frequência cardíaca e frequência respiratória), pontos em ordem cronológica com `data-recolhida-em` e `data-valor`, e `<time dateTime>` do início e do fim da série; verificar com `npm run build:web`
- [x] 3.3 Incluir o gráfico na secção "Série temporal" de `apps/web/pages/monitorizacao.js`, mantendo a tabela, e verificar visualmente em `/monitorizacao` com token de veterinário

## 4. Testes automáticos

- [x] 4.1 CT-02.1 Agendamento bem-sucedido de consulta: reforçar `tests/e2e/ct-02.1.spec.js` para, depois da confirmação, verificar que a consulta criada aparece em `GET /api/v1/veterinarios/me/consultas` com `animal.id` Luna e `tutor.id` Tutor Ana, aparece no `GET /api/v1/consultas` da Ana e não aparece no do Bruno (D1); verificar que o teste passa
- [x] 4.2 CT-02.2 Conflito de horário no agendamento: reescrever `tests/e2e/ct-02.2.spec.js` segundo a D6 (Ana abre a página, Bruno marca as 15:00 entretanto, Ana submete, recebe `409` com "já não está disponível" e `conflictsWith`, nada é registado, as 15:00 e as 15:15 saem da lista, Ana escolhe uma alternativa e recebe `201`); verificar que o teste passa
- [x] 4.3 CT-03.1 Visualização de telemetria: reforçar `tests/e2e/ct-03.1.spec.js` para verificar os três gráficos, um ponto por leitura com o valor e o timestamp da API em ordem cronológica, e o `<time dateTime>` do início e do fim; verificar que o teste passa

## 5. Validação final

- [x] 5.1 Executar a suite E2E completa (`npm run test:e2e`) e confirmar que não há regressões nos outros CT
- [x] 5.2 Executar `openspec validate alinhar-ct-srs --strict` e confirmar que a change valida
