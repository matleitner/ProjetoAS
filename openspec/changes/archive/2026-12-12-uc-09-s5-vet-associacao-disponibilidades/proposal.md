# Proposal: UC-09.S5 - Clínica associada ao animal e gestão de disponibilidades

## What

Permitir que:
- o tutor associe uma clínica/estabelecimento responsável a cada animal (cardinalidade 1 por animal);
- cada clínica tenha médicos veterinários, cada um com as suas disponibilidades/horários;
- o médico veterinário autenticado gira as suas disponibilidades (criar/listar/remover slots próprios);
- a marcação de consultas mostre apenas médicos e horários da clínica associada ao animal, mantendo BR-02 (sem conflitos/sobreposição).

## Why

O UC-09.S1 introduziu a base de consultas; este slice fecha o fluxo operacional: o animal fica associado a um estabelecimento (ex.: Lisboa/Porto) e a marcação fica limitada aos médicos/horários desse estabelecimento.

## Scope

- DB: `clinicas`, `veterinarios.clinica_id`, `animal_clinicas` (1 clínica por animal).
- API: listar clínicas; GET/PUT/DELETE associação clínica-animal (tutor dono); CRUD de disponibilidades próprias do médico veterinário.
- Marcação: listagem/validação filtrada pelos médicos da clínica associada ao animal.
- Web: seleção de clínica no perfil do animal; página de disponibilidades do médico; marcação mostra clínica associada e os seus médicos/horários.
- Testes E2E: definição de disponibilidade, associação por animal, slots filtrados pela clínica associada, conflito preservado.

## Out of scope

- Inbox seguradora, admin CRUD completo, CRUD de perfil de animal além do mínimo.
