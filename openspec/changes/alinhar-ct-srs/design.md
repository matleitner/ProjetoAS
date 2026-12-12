# Design: alinhar-ct-srs

## Context

Ver proposal.md (Why). Estado atual observado no código:

- `POST /api/v1/consultas` grava `tutor_id` na consulta, mas a resposta (`ConsultaResponse`) não devolve o tutor. O tutor de cada consulta já é exposto por `GET /api/v1/veterinarios/me/consultas` (esquema `AgendaConsulta`, campo `tutor`). Também é exposto indiretamente por `GET /api/v1/consultas`, que só devolve as consultas marcadas do tutor autenticado.
- `apps/api/src/modules/consultas/service.js` deteta a sobreposição (duração fixa de 30 min) antes de verificar o horário. As mensagens de conflito são "…entra em conflito com uma consulta já agendada." e "…já se encontra ocupado.", e nenhuma diz que o horário "já não está disponível" (SRS, CT-02.2).
- `findAvailableSlots` (`apps/api/src/persistence/mysql.js`) só exclui as disponibilidades que já têm uma consulta própria. Uma disponibilidade que se sobrepõe a uma consulta marcada noutra disponibilidade do mesmo veterinário (por exemplo, 15:15 com consulta às 15:00) continua a ser listada e sugerida como alternativa, o que contradiz a BR-02.
- `apps/web/pages/consultas.js` já trata o `409`: mostra a mensagem, limpa a seleção, volta a carregar os horários livres e lista até 4 alternativas.
- `apps/web/pages/monitorizacao.js` apresenta a última leitura e uma tabela da série, mas nenhum gráfico, apesar de o CT-03.1 da spec `monitorizacao` exigir gráficos temporais.

## Goals / Non-Goals

**Goals:**

- Os testes CT-02.1, CT-02.2 e CT-03.1 passam a verificar os valores e os resultados observáveis da Tabela 4 da SRS.
- As alternativas sugeridas ao tutor respeitam a BR-02 (sem sobreposição).

**Non-Goals:**

- Alterar `docs/api/openapi.yaml`, ou criar endpoints ou campos novos.
- Introduzir a ingestão de telemetria por HTTP (CT-03.2): exigiria um endpoint novo fora do contrato.
- Filtrar horários passados, horários de funcionamento ou durações variáveis de consulta.
- Atualizar o PDF da SRS (é responsabilidade do grupo).

## Decisions

- **D1: verificar a associação ao tutor pelos endpoints existentes.** No CT-02.1, o teste confirma a consulta criada em `GET /api/v1/veterinarios/me/consultas` (com `tutor.id` e `animal.id`) e em `GET /api/v1/consultas` do próprio tutor, e confirma que não aparece no de outro tutor.
  *Alternativa rejeitada:* acrescentar `tutorId` ao `ConsultaResponse`, porque obriga a mudar o contrato.
- **D2: mensagem de conflito alinhada com a SRS.** As duas mensagens `409` de `createConsulta` passam a começar por "O horário selecionado já não está disponível", mantendo a causa ("entra em conflito com uma consulta já agendada" ou "já se encontra ocupado"). O `message` do esquema `Error` é texto livre, por isso o contrato não muda, e o `details` (`veterinarioId`, `dataHora`, `conflictsWith`) mantém-se.
- **D3: horários livres sem sobreposição, com uma única regra.** A regra de sobreposição (intervalos `[início, início + 30 min)`) é extraída para uma função do Domínio/Serviços em `consultas/service.js`, usada tanto por `assertNoScheduleConflict` como por `listConsultas`. Esta última filtra os horários livres que intersetam consultas marcadas do mesmo veterinário (`findBookedSlotsForVeterinario`).
  *Alternativa rejeitada:* reproduzir a regra em SQL em `findAvailableSlots`, porque duplica a duração e a regra em dois sítios.
- **D4: regresso à escolha de horário na Apresentação.** Mantém-se o fluxo atual de `consultas.js` após `409` (mensagem, seleção limpa, horários recarregados, alternativas). Com a D3, o horário perdido e os horários sobrepostos deixam de aparecer. Não há alterações de interface, além das necessárias se os testes revelarem falhas.
- **D5: gráfico temporal em SVG renderizado no servidor.** É um componente novo em `apps/web/components/`, com um gráfico por sinal vital (temperatura, frequência cardíaca e frequência respiratória), em ordem cronológica, com um ponto por leitura e o timestamp (`<time dateTime>`) do início e do fim da série. Os pontos expõem `data-recolhida-em` e `data-valor` para o teste E2E verificar valores e timestamps sem depender de píxeis. A tabela mantém-se, como alternativa acessível.
  *Alternativa rejeitada:* uma biblioteca de gráficos (Recharts ou Chart.js), porque é uma dependência nova e é renderizada só no cliente.
- **D6: teste do caso "entretanto" no CT-02.2.**
  1. O tutor Ana abre `/consultas` e seleciona as 15:00 (veterinária `cccc…`).
  2. O tutor Bruno marca esse horário pela API para o animal Milo.
  3. Ana submete e recebe `409`, com `details.conflictsWith` igual à consulta do Bruno e a mensagem "já não está disponível".
  4. Nada é registado para Ana. O horário das 15:00 e o das 15:15 (sobreposto) desaparecem da lista.
  5. Ana escolhe uma alternativa e a marcação devolve `201`.
  Tudo usa o seed determinístico, com 1 worker.

### Módulos E5 e ADRs aplicáveis

- **Apresentação (Next.js):** `pages/consultas.js` (alternativas após conflito); `pages/monitorizacao.js` e o componente novo de gráfico.
- **API REST (Node.js):** módulo `consultas` (`GET` e `POST /api/v1/consultas`); sem alterações nas rotas.
- **Domínio/Serviços:** regra de sobreposição partilhada, mensagens de conflito.
- **Persistência (MySQL na UE):** reutiliza `findBookedSlotsForVeterinario`; sem alterações de schema.
- **Integrações/Adaptadores:** não afetados.

ADRs aplicáveis:
- **ADR-001:** stack e Playwright com seed determinístico.
- **ADR-002:** um teste E2E por cenário, com o ID CT no nome do teste.
- **ADR-003:** fronteira estrita via `/api/v1` publicada em `docs/api/openapi.yaml`.

Não há desvio da arquitetura, por isso não é preciso um ADR novo.

### Slice | Endpoint(s) | Módulo(s)

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-02.S1 (CT-02.1) | `POST /api/v1/consultas` · `GET /api/v1/consultas` · `GET /api/v1/veterinarios/me/consultas` | Apresentação · API REST (`consultas`, `agenda`) · Persistência |
| UC-02.S2 (CT-02.2) | `POST /api/v1/consultas` · `GET /api/v1/consultas` | Apresentação · API REST (`consultas`) · Domínio/Serviços · Persistência |
| UC-03.S1 (CT-03.1) | `GET /api/v1/animais/{id}/telemetria` | Apresentação |

## Risks / Trade-offs

- **[Risco]** Há testes que dependem de a 15:15 aparecer como livre depois de uma consulta às 15:00. → É o caso do `ct-02.2` atual, que é reescrito nesta change. Mais nenhum teste marca horários (só os CT-02.1 e CT-02.2).
- **[Risco]** O CT-02.2 marca uma consulta extra (a alternativa), o que muda o estado partilhado para os testes seguintes. → Os testes posteriores usam as consultas do seed, e o `globalSetup` repõe o seed em cada execução.
- **[Trade-off]** A filtragem da D3 faz uma consulta por veterinário com horários livres. → O volume é pequeno (seed e clínica única). Pode ser otimizado mais tarde sem mudar o comportamento.
- **[Trade-off]** O gráfico SVG é estático, sem zoom nem tooltip interativo além do `<title>`. → Cumpre a visualização com timestamp. A interatividade fica fora do âmbito.
