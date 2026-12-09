## Why

O UC-01 (1.º épico) só prevê o tutor como ator e não diz de onde vem a lista de animais que ele seleciona. Na prática, o médico veterinário também precisa de consultar o perfil e o histórico clínico dos animais que atende, e hoje a permissão para escrever no passaporte clínico (UC-06) depende de uma associação veterinário–animal mantida à mão, sem relação com o trabalho clínico real. Este CR alarga o UC-01 ao veterinário e liga a permissão de escrita às consultas que ele efetivamente teve com o animal.

## What Changes

- **UC-01 — novo ator:** o médico veterinário autenticado pode consultar o perfil, os dados de identificação e o histórico clínico de **qualquer** animal registado.
- **UC-01 — lista de animais:** o fluxo básico passa a começar pela apresentação dos animais que o utilizador pode ver (tutor: os associados à sua conta; veterinário: todos), a partir da qual escolhe um. Contrato: `GET /api/v1/animais`.
- **UC-01 — fluxo alternativo:** um tutor sem animais associados é informado de que não existem animais na sua conta.
- **BR-01 revista:**
  - o tutor só acede aos animais associados à sua conta (inalterado; CT-01.2 mantém-se);
  - o veterinário acede, só em leitura, a todos os animais;
  - o veterinário só pode **acrescentar** entradas ao passaporte clínico de um animal com quem **já teve uma consulta** (consulta marcada com esse veterinário, com data/hora já passada).
- **UC-06 — permissão de escrita:** a regra de associação `veterinario_animais` deixa de ser o critério para o passaporte clínico e é substituída pela regra de consulta anterior. Um veterinário sem consulta anterior com o animal recebe 403. **BREAKING** para quem dependa da associação para escrever no passaporte.
- Fora do âmbito: monitorização (UC-03), boletim (UC-07) e limites de alerta (UC-08) continuam a usar a associação veterinário–animal.

## Capabilities

### New Capabilities
<!-- Nenhuma: o CR altera capabilities existentes. -->

### Modified Capabilities
- `animais`: UC-01 passa a ter o veterinário como ator (leitura de todos os animais), a lista de animais visíveis como ponto de partida e o fluxo alternativo "sem animais"; a restrição de acesso (CT-01.2) é clarificada como regra do tutor.
- `passaporte-clinico`: a permissão para registar entradas (UC-06) passa a exigir uma consulta anterior do veterinário com o animal, em vez da associação veterinário–animal.

## Impact

- **Specs:** deltas a `openspec/specs/animais/spec.md` e `openspec/specs/passaporte-clinico/spec.md`.
- **Contrato:** `docs/api/openapi.yaml` — `GET /api/v1/animais` (lista por papel, com indicação, para o veterinário, de se pode escrever no passaporte), descrições de `GET /api/v1/animais/{animalId}` e `/historico-clinico` (leitura pelo veterinário) e o 403 de `POST /api/v1/animais/{animalId}/passaporte-clinico`.
- **Código (após aprovação):** `apps/api/src/modules/animais/*`, `apps/api/src/modules/passaporte-clinico/service.js`, `apps/api/src/persistence/mysql.js`, `apps/web/pages/index.js` e `apps/web/pages/passaporte-clinico.js`.
- **Dados de teste:** o seed precisa de consultas já realizadas (ex.: Dra. Marta com a Luna) para que o CT-06.1 continue a ter um veterinário com permissão de escrita.
- **Testes:** CT-01.1 e CT-01.2 mantêm-se; novo CT-01.3 (consulta pelo veterinário) e novo CT-06.3 (recusa sem consulta anterior); CT-06.1 ajustado à nova regra.
- **ADRs:** ADR-003 (fronteira via API) mantém-se; não há desvio à arquitetura do E5.
