## Context

Motivação em `proposal.md`; requisitos nos deltas de `specs/animais` e `specs/passaporte-clinico`.

Estado atual relevante:
- `GET /api/v1/animais/{animalId}` e `/historico-clinico` deixam o tutor ler só os seus animais (`tutor_animals`) e o veterinário ler qualquer animal (já no ramo principal).
- `POST /api/v1/animais/{animalId}/passaporte-clinico` exige papel `VETERINARIO` **e** que o veterinário pertença à clínica do animal (`animal_clinicas` + `veterinarios.clinica_id`, UC-09.S5).
- As consultas (`consultas`) guardam `animal_id`, `veterinario_id`, `data_hora` (UTC) e `estado` (`AGENDADA`/`CONCLUIDA`); passam a `CONCLUIDA` quando o veterinário as conclui (UC-02.S3). O seed atual não tem consultas concluídas.
- A leitura de qualquer animal pelo veterinário e `GET /api/v1/animais` por papel já estão no ramo principal. Este CR formaliza esse comportamento, acrescenta `podeRegistarPassaporte` e muda o critério de escrita no passaporte.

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
- Alterar as permissões de monitorização (UC-03), boletim (UC-07) e limites de alerta (UC-08): continuam a usar a associação pela clínica (UC-09.S5).
- Alterar o fluxo de conclusão de consultas (UC-02.S3).

## Decisions

1. **"Teve uma consulta" = consulta do animal com esse veterinário no estado `CONCLUIDA`.**
   O UC-02.S3 já dá às consultas o estado `CONCLUIDA`, definido pelo próprio veterinário quando a fecha (com observações e PDF). É o sinal mais fiel de que o veterinário viu o animal. Uma consulta `AGENDADA` não conta, mesmo que a data já tenha passado (o animal pode ter faltado).
   *Alternativas:* consulta com `data_hora` já passada — conta faltas como consultas e torna os testes dependentes do dia em que correm; manter a regra da clínica (UC-09.S5) — não liga a escrita ao trabalho clínico real.

2. **O predicado é uma consulta na base de dados** (`EXISTS` em `consultas` com `veterinario_id`, `animal_id` e `estado = 'CONCLUIDA'`), reutilizado pelo passaporte e pela lista de animais. Não depende da hora atual.

3. **A lista `GET /api/v1/animais` devolve, para o veterinário, um campo `podeRegistarPassaporte` (boolean)**, calculado com o mesmo predicado da decisão 1, além de `tutorName`. A interface usa-o para mostrar ou esconder o formulário; a API continua a ser quem decide (o `POST` revalida).
   *Alternativa:* a interface tentar o `POST` e tratar o 403 — pior experiência e mais pedidos. O campo `associado` mantém-se, porque continua a servir a monitorização e o boletim.

4. **Leitura pelo veterinário sem restrição.** O serviço de animais aceita `{ userId, role }`; com `role === 'VETERINARIO'` só verifica que o animal existe. Qualquer outro papel segue a regra do tutor (associação), o que mantém um papel desconhecido (ex.: `SEGURADORA`) sem acesso a animais de terceiros.

5. **Mensagem do 403 distinta** ("É necessária uma consulta anterior com este animal para registar entradas no passaporte clínico.") para distinguir de "papel insuficiente" na interface e nos testes.

## Risks / Trade-offs

- [Alargar a leitura a todos os animais aumenta a exposição de dados clínicos (RGPD, RNF-01)] → leitura limitada a utilizadores com papel `VETERINARIO`; escrita condicionada a consulta anterior; registar a decisão na revisão do BR-01.
- [O CT-02.3 conclui consultas durante a suite, o que pode dar permissão de escrita a mais] → o seed tem consultas concluídas próprias para os casos positivos; o Dr. Pedro só tem consultas `AGENDADA` com o Milo, que nenhum teste conclui, para o caso negativo.
- [Mudar o critério de escrita pode retirar permissão a quem a tinha pela clínica] → o seed passa a ter a Dra. Marta com uma consulta concluída com a Luna, preservando o CT-06.1; sinalizado como **BREAKING** na proposta.

## Migration Plan

1. Acrescentar ao seed consultas concluídas (`estado = 'CONCLUIDA'`): Dra. Marta–Luna (10/01/2026, coincide com o registo clínico "Consulta de rotina") e Dra. Marta–Milo (20/02/2026, "Consulta de acompanhamento"). O Dr. Pedro fica só com a consulta agendada com o Milo, para cobrir o CT-06.3.
2. Atualizar a regra do passaporte e a lista de animais; atualizar o contrato.
3. Rollback: repor a verificação pela clínica do animal no serviço do passaporte (alteração local a um serviço); o seed adicional é inofensivo.
