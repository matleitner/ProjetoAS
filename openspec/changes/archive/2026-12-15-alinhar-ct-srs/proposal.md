# Proposal: alinhar-ct-srs

## Why

A comparação dos testes E2E com a SRS (`assets/E4a-SRS/E4_SRS.pdf`, Tabela 4) mostrou que três casos de teste estão verdes sem validar o que a SRS pede:

- **CT-02.1** — a SRS exige que "a consulta fica associada ao animal e tutor"; a spec `consultas` e o teste só verificam o animal, o veterinário e a confirmação.
- **CT-02.2** — a SRS descreve um horário que **entretanto deixou de estar disponível** (UC-02, exceção E1: no passo 8 o horário deixa de estar disponível, o sistema informa o tutor e regressa ao passo 4); o sistema "informa que o horário já não está disponível e redireciona para escolher outro". A spec reduziu isto a "horário ocupado ou indisponível" e o teste não reproduz a corrida entre dois tutores nem a escolha de outro horário. A mensagem devolvida também não corresponde à da SRS.
- **CT-03.1** — a spec `monitorizacao` já exige "os gráficos temporais (temperatura, frequência cardíaca e respiratória), com o respetivo timestamp" (RNF-02), mas o dashboard só apresenta uma tabela e o teste não verifica gráficos.

As slices UC-02.S1, UC-02.S2 e UC-03.S1 já estão arquivadas, por isso a correção é feita numa change nova, para manter a rastreabilidade SRS → spec → teste.

## What Changes

- **MODIFIED** requisito "UC-02 Marcar consulta" (`consultas`): o cenário CT-02.1 passa a exigir que a consulta fique associada ao animal **e** ao tutor autenticado.
- **MODIFIED** requisito "UC-02 Conflito de horário" (`consultas`): o cenário CT-02.2 passa a descrever o horário que entretanto deixou de estar disponível, a mensagem "já não está disponível" e o regresso à escolha de horário, apenas com alternativas efetivamente disponíveis e sem sobreposição (BR-02).
- Implementação e teste do CT-03.1 conformes à spec `monitorizacao` existente (gráficos temporais no dashboard), sem alterar a spec.
- Reforço dos testes E2E `ct-02.1`, `ct-02.2` e `ct-03.1` com os valores e resultados esperados da SRS.
- Sem novos endpoints e sem alterações ao contrato `docs/api/openapi.yaml`.

## Capabilities

### New Capabilities

- Nenhuma.

### Modified Capabilities

- `consultas`: cenários CT-02.1 (associação ao tutor) e CT-02.2 (horário que entretanto deixou de estar disponível, mensagem e escolha de outro horário).

## Impact

- **API:** `apps/api/src/modules/consultas/service.js` (texto das mensagens de conflito); `apps/api/src/persistence/mysql.js` (os horários livres não incluem os que se sobrepõem a consultas marcadas).
- **Web:** `apps/web/pages/consultas.js` (alternativas após conflito); `apps/web/pages/monitorizacao.js` e um componente novo de gráfico em `apps/web/components/`.
- **Testes:** `tests/e2e/ct-02.1.spec.js`, `tests/e2e/ct-02.2.spec.js`, `tests/e2e/ct-03.1.spec.js`.
- **Contrato:** `docs/api/openapi.yaml` inalterado (os endpoints `GET/POST /api/v1/consultas`, `GET /api/v1/veterinarios/me/consultas` e `GET /api/v1/animais/{id}/telemetria` já cobrem o necessário).
- **Dependências:** nenhuma nova (gráfico em SVG).
