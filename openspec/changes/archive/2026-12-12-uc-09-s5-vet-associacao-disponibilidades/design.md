# Design: UC-09.S5

## Decisões

- **Modelo clínica/estabelecimento**: `clinicas` (estabelecimento) 1..N `veterinarios` (médicos). Cada médico tem `disponibilidades` próprias.
- **Cardinalidade 1 clínica por animal**: tabela `animal_clinicas` com `animal_id` como PK.
- **Associação pelo tutor dono**: `PUT/DELETE /api/v1/animais/{animalId}/clinica` exigem role TUTOR e ownership (BR-01).
- **Disponibilidades do médico**: `/api/v1/veterinarios/me/disponibilidades` (GET/POST/DELETE), apenas role VETERINARIO; remoção bloqueada se o slot já tiver consulta marcada.
- **Marcação filtrada**: `listConsultas` resolve a clínica associada ao animal e filtra slots por médicos dessa clínica; `createConsulta` recusa médico fora da clínica associada. Sem associação, comportamento compatível.
- **BR-02 preservado**: lógica de conflito/sobreposição (30 min) permanece inalterada.
