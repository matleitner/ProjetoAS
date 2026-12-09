## Context

Motivação em `proposal.md`; requisitos nos deltas de `specs/animais` e `specs/passaporte-clinico`.

Estado atual relevante:
- `GET /api/v1/animais/{animalId}` e `/historico-clinico` validam apenas a associação tutor–animal (`tutor_animals`).
- `POST /api/v1/animais/{animalId}/passaporte-clinico` exige papel `VETERINARIO` **e** associação em `veterinario_animais`.
- As consultas (`consultas`) guardam `animal_id`, `veterinario_id` e `data_hora` (UTC); o seed atual só tem consultas futuras.
- Existe uma implementação provisória, ainda não integrada no ramo principal, de `GET /api/v1/animais` (lista por papel) e da leitura de qualquer animal pelo veterinário. Este CR formaliza esse comportamento e muda o critério de escrita no passaporte.

Módulos afetados (arquitetura E5): Apresentação (Next.js — páginas Animais e Passaporte Clínico), API REST (módulos `animais` e `passaporte-clinico`), Domínio/Serviços (regras de acesso BR-01) e Persistência (consultas a `consultas`, `animals`, `tutor_animals`). Integrações não são afetadas.

Endpoints de `docs/api/openapi.yaml` envolvidos:
- `GET /api/v1/animais` (lista por papel);
- `GET /api/v1/animais/{animalId}` e `GET /api/v1/animais/{animalId}/historico-clinico` (leitura pelo veterinário);
- `POST /api/v1/animais/{animalId}/passaporte-clinico` (novo motivo de 403).

## Goals / Non-Goals

**Goals:**
- Uma única regra de leitura por papel, aplicada no serviço de animais e reutilizada pelas duas rotas de leitura e pela lista.
- Um único predicado "o veterinário já teve consulta com o animal", usado pelo passaporte clínico e exposto na lista para a interface decidir se mostra o formulário.

**Non-Goals:**
- Alterar as permissões de monitorização (UC-03), boletim (UC-07) e limites de alerta (UC-08): continuam a usar `veterinario_animais`.
- Remover a tabela `veterinario_animais`.
- Registar consultas como "realizadas" explicitamente (não existe estado de consulta; ver Decisões).

## Decisions

1. **"Teve uma consulta" = consulta do animal com esse veterinário cuja `data_hora` já passou.**
   Não existe estado "realizada" nas consultas; a data/hora é o único sinal disponível. Uma consulta futura não conta, porque o veterinário ainda não viu o animal.
   *Alternativas:* qualquer consulta marcada (passada ou futura) — permitiria escrever antes de ver o animal; acrescentar um estado "realizada" — mais correto mas exige novo fluxo para o veterinário fechar consultas, fora do âmbito deste CR.

2. **A comparação com "agora" é feita na base de dados, em UTC** (`data_hora <= UTC_TIMESTAMP()`), coerente com o resto da API, que guarda e devolve instantes em UTC.
   *Alternativa:* comparar no Node — duplica a conversão de fusos e arrisca divergir da BD.

3. **A lista `GET /api/v1/animais` devolve, para o veterinário, um campo `podeRegistarPassaporte` (boolean)**, calculado com o mesmo predicado da decisão 1, além de `tutorName`. A interface usa-o para mostrar ou esconder o formulário; a API continua a ser quem decide (o `POST` revalida).
   *Alternativa:* a interface tentar o `POST` e tratar o 403 — pior experiência e mais pedidos. O campo provisório `associado` mantém-se, porque continua a servir a monitorização e o boletim.

4. **Leitura pelo veterinário sem restrição.** O serviço de animais aceita `{ userId, role }`; com `role === 'VETERINARIO'` só verifica que o animal existe. Qualquer outro papel segue a regra do tutor (associação), o que mantém um papel desconhecido (ex.: `SEGURADORA`) sem acesso a animais de terceiros.

5. **Mensagem do 403 distinta** ("É necessária uma consulta anterior com este animal para registar entradas no passaporte clínico.") para distinguir de "papel insuficiente" na interface e nos testes.

## Risks / Trade-offs

- [Alargar a leitura a todos os animais aumenta a exposição de dados clínicos (RGPD, RNF-01)] → leitura limitada a utilizadores com papel `VETERINARIO`; escrita condicionada a consulta anterior; registar a decisão na revisão do BR-01.
- [Os testes passam a depender da data atual (consulta "passada")] → o seed usa consultas claramente no passado (ex.: janeiro e fevereiro de 2026) para os casos positivos e consultas futuras distantes para os negativos.
- [Mudar o critério de escrita pode retirar permissão a quem a tinha pela associação] → o seed passa a ter a Dra. Marta com consulta anterior com a Luna, preservando o CT-06.1; sinalizado como **BREAKING** na proposta.
- [O documento E5 (`docs/design/E5-Desenho.md`) e o ADR-002 referidos na configuração não existem no repositório] → a análise de módulos usa a arquitetura descrita na configuração do projeto; nenhum desvio à arquitetura, por isso não é preciso ADR novo.

## Migration Plan

1. Acrescentar ao seed consultas já realizadas: Dra. Marta–Luna (10/01/2026, coincide com o registo clínico "Consulta de rotina") e Dra. Marta–Milo (20/02/2026, "Consulta de acompanhamento"). O Dr. Pedro fica só com a consulta futura com o Milo, para cobrir o CT-06.3.
2. Atualizar a regra do passaporte e a lista de animais; atualizar o contrato.
3. Rollback: repor a verificação por `veterinario_animais` no serviço do passaporte (alteração local a um serviço); o seed adicional é inofensivo.
