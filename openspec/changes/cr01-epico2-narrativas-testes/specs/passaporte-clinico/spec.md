## Purpose

Permitir ao médico veterinário atualizar os registos do Passaporte Clínico Digital do animal, mantendo o histórico clínico oficial completo e rastreável.

## Narrative (UC-06 Atualizar passaporte clínico digital)

- **Ator principal:** Médico veterinário autenticado.
- **Objetivo:** Registar/atualizar informação clínica relevante no passaporte clínico digital do animal (ex.: vacinação, desparasitação, procedimento, observação clínica).
- **Pré-condições:** Médico autenticado; animal existe; médico tem permissão para o animal/contexto clínico.
- **Pós-condições (sucesso):** Novo registo fica associado ao animal com autor, data/hora e tipo; histórico consultável reflete a atualização.
- **Fluxo básico (S1 proposto):** 1) Médico seleciona animal. 2) Escolhe “atualizar passaporte clínico”. 3) Preenche tipo, data, descrição e metadados. 4) Sistema valida e regista. 5) Sistema confirma e apresenta registo criado.
- **Alternativos/exceções:** A1) Campos obrigatórios em falta → 400. E1) Sem autenticação → 401. E2) Sem permissão/associação clínica → 403. E3) Animal não encontrado → 404.
- **Regras de negócio:** BR-01 (acesso apenas a dados autorizados), BR-03 (rastreabilidade clínica/data), RNF-01.

## ADDED Requirements

### Requirement: UC-06 Atualizar passaporte clínico digital
O sistema SHALL permitir que um médico veterinário autenticado e autorizado registe uma atualização no passaporte clínico digital de um animal, armazenando tipo de registo, data/hora, descrição e identificação do autor (BR-01, BR-03, RNF-01).

#### Scenario: CT-06.1 Atualização bem-sucedida do passaporte clínico (candidato)
- **WHEN** um médico veterinário autenticado submete um registo válido de passaporte clínico para um animal que pode consultar (dado que indica tipo, data e descrição)
- **THEN** o sistema cria o registo no passaporte clínico do animal, devolve confirmação com identificador e timestamp, e o registo passa a constar no histórico clínico (RNF-01)

#### Scenario: CT-06.2 Atualização recusada por falta de permissão (candidato)
- **WHEN** um médico veterinário autenticado tenta atualizar o passaporte clínico de um animal sem permissão/associação clínica
- **THEN** o sistema recusa o pedido com permissão insuficiente e não cria qualquer registo (BR-01, RNF-01)
