DELETE FROM accounts;
DELETE FROM pedidos_validacao_consulta;
DELETE FROM evolucao_internamento;
DELETE FROM alertas;
DELETE FROM leituras_telemetria;
DELETE FROM animal_clinicas;
DELETE FROM internamentos;
DELETE FROM consultas;
DELETE FROM clinical_records;
DELETE FROM tutor_animals;
DELETE FROM disponibilidades;
DELETE FROM veterinarios;
DELETE FROM clinicas;
DELETE FROM animals;
DELETE FROM tutors;
DELETE FROM admins;
DELETE FROM seguradoras_parceiras;

INSERT INTO seguradoras_parceiras (id, nome, ativa) VALUES
  ('11111111-aaaa-4bbb-8ccc-111111111111', 'PetSeguro', 1),
  ('22222222-aaaa-4bbb-8ccc-222222222222', 'AnimalCare', 1),
  ('33333333-aaaa-4bbb-8ccc-333333333333', 'VetMais (inativa)', 0);

INSERT INTO admins (id, name, email, password_hash) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Admin MIAU', 'admin@miau.pt', 'scrypt$268dd075c8042d867cf75b4d21e1a57f$4f4a0b808e4a7aaf7c6369ea3eabd902ebc9393b0bfc44bef883604080ad5eefa7c94a08810dcf369e0ec090e95d871333edff816ccebe193cc63c47585fc5c3');

INSERT INTO accounts (id, email, password_hash, role, subject_id, name, contacto) VALUES
  ('a1a1a1a1-0001-4001-8001-000000000001', 'ana.tutor@miau.pt', 'scrypt$bWlhdS1kZXYtc2FsdC0wMDAx$oGvsMhMigKoMFc2sa3KXkZo4ShDi9pUdeunbzaKRuMzGR4b3hjEP3yAy7kH6c6PeJisi+YzDn50aS5RnsgyQbg==', 'TUTOR', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Tutor Ana', '+351910000001'),
  ('a1a1a1a1-0001-4001-8001-000000000002', 'bruno.tutor@miau.pt', 'scrypt$bWlhdS1kZXYtc2FsdC0wMDAx$oGvsMhMigKoMFc2sa3KXkZo4ShDi9pUdeunbzaKRuMzGR4b3hjEP3yAy7kH6c6PeJisi+YzDn50aS5RnsgyQbg==', 'TUTOR', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Tutor Bruno', '+351910000002'),
  ('a1a1a1a1-0001-4001-8001-000000000003', 'marta.vet@miau.pt', 'scrypt$bWlhdS1kZXYtc2FsdC0wMDAx$oGvsMhMigKoMFc2sa3KXkZo4ShDi9pUdeunbzaKRuMzGR4b3hjEP3yAy7kH6c6PeJisi+YzDn50aS5RnsgyQbg==', 'VETERINARIO', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Dra. Marta', NULL),
  ('a1a1a1a1-0001-4001-8001-000000000004', 'pedro.vet@miau.pt', 'scrypt$bWlhdS1kZXYtc2FsdC0wMDAx$oGvsMhMigKoMFc2sa3KXkZo4ShDi9pUdeunbzaKRuMzGR4b3hjEP3yAy7kH6c6PeJisi+YzDn50aS5RnsgyQbg==', 'VETERINARIO', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Dr. Pedro', NULL),
  ('a1a1a1a1-0001-4001-8001-000000000005', 'geral@petseguro.pt', 'scrypt$bWlhdS1kZXYtc2FsdC0wMDAx$oGvsMhMigKoMFc2sa3KXkZo4ShDi9pUdeunbzaKRuMzGR4b3hjEP3yAy7kH6c6PeJisi+YzDn50aS5RnsgyQbg==', 'SEGURADORA', '11111111-aaaa-4bbb-8ccc-111111111111', 'PetSeguro', NULL);

INSERT INTO tutors (id, name, email, contacto, seguradora_parceira_id, numero_apolice) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Tutor Ana', 'ana.tutor@miau.pt', '+351910000001', '11111111-aaaa-4bbb-8ccc-111111111111', 'AP-ANA-2026-001'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Tutor Bruno', 'bruno.tutor@miau.pt', '+351910000002', NULL, NULL),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', 'Tutor Carla', 'carla.tutor@miau.pt', '+351910000003', NULL, NULL);

INSERT INTO animals (id, name, species, breed, birth_date, weight, microchip, clinical_summary) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Luna', 'Canino', 'Labrador', '2021-04-12', 24.50, 'MICRO-0001', 'Cão ativo, sem alterações clínicas relevantes.'),
  ('22222222-2222-4222-8222-222222222222', 'Milo', 'Felino', 'Europeu', '2020-08-03', 5.20, 'MICRO-0002', 'Gato sob observação clínica.');

INSERT INTO tutor_animals (tutor_id, animal_id) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222');

INSERT INTO clinical_records (id, animal_id, type, recorded_at, description, veterinarian) VALUES
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'consultation', '2026-01-10 09:30:00', 'Consulta de rotina', 'Dra. Marta'),
  ('44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111', 'exam', '2026-02-05 14:15:00', 'Hemograma completo', 'Dr. Pedro'),
  ('55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-111111111111', 'record', '2026-03-01 11:00:00', 'Vacinação anual', 'Dra. Marta'),
  ('66666666-6666-4666-8666-666666666666', '22222222-2222-4222-8222-222222222222', 'consultation', '2026-02-20 16:45:00', 'Consulta de acompanhamento', 'Dra. Marta');

INSERT INTO clinicas (id, nome, cidade) VALUES
  ('c1c1c1c1-0000-4000-8000-000000000001', 'Veterinário de Lisboa', 'Lisboa'),
  ('c1c1c1c1-0000-4000-8000-000000000002', 'Vet do Porto', 'Porto');

INSERT INTO veterinarios (id, clinica_id, name, email, password_hash, ativo) VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c1c1c1c1-0000-4000-8000-000000000001', 'Dra. Marta', 'marta.vet@miau.pt', 'scrypt$e1cfd3f20854f67bcf16fadfbb6310b1$e600ee0561bb8feea2323f7a5d224e95c718417ef44c4c100a3f2016d747be524d36238e5ac2dbfb1e676529faff04c99203437533dcb820908447a7731f770e', 1),
  ('e1e1e1e1-eeee-4eee-8eee-eeeeeeeeeee1', 'c1c1c1c1-0000-4000-8000-000000000001', 'Dr. Rui', 'rui.vet@miau.pt', 'scrypt$9b7d3a4bc2dcba15005d819d0b3fd6dd$18d921b912e1c3520884fc733f6294626619e29d1a7fb2dd948b7722a78632294ac819107cefb216e2f61a0cfc9b4a24e1223768799a07eec09e6590429d64b6', 1),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'c1c1c1c1-0000-4000-8000-000000000002', 'Dr. Pedro', 'pedro.vet@miau.pt', 'scrypt$9b7d3a4bc2dcba15005d819d0b3fd6dd$18d921b912e1c3520884fc733f6294626619e29d1a7fb2dd948b7722a78632294ac819107cefb216e2f61a0cfc9b4a24e1223768799a07eec09e6590429d64b6', 1);

INSERT INTO disponibilidades (id, veterinario_id, data_hora) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2027-01-10 09:00:00'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2027-01-10 10:00:00'),
  ('01010101-0101-4101-8101-010101010101', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '2027-01-11 11:00:00'),
  ('02020202-0202-4202-8202-020202020202', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2027-01-11 09:00:00'),
  ('03030303-0303-4303-8303-030303030303', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '2027-01-12 14:00:00'),
  ('04040404-0404-4404-8404-040404040404', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2027-01-13 15:00:00'),
  ('05050505-0505-4505-8505-050505050505', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2027-01-13 15:15:00'),
  ('06060606-0606-4606-8606-060606060606', 'e1e1e1e1-eeee-4eee-8eee-eeeeeeeeeee1', '2027-01-10 11:00:00'),
  ('07070707-0707-4707-8707-070707070707', 'e1e1e1e1-eeee-4eee-8eee-eeeeeeeeeee1', '2027-01-12 10:00:00');


-- Consultas já marcadas (agenda dos veterinários). Horários fora das
-- disponibilidades acima para não interferir com a marcação (CT-02.x).
INSERT INTO consultas (id, disponibilidade_id, animal_id, veterinario_id, tutor_id, data_hora, motivo) VALUES
  ('c0c0c0c1-0000-4000-8000-000000000001', NULL, '11111111-1111-4111-8111-111111111111', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '2026-12-09 16:00:00', 'Reavaliação pós-internamento'),
  ('c0c0c0c1-0000-4000-8000-000000000002', NULL, '22222222-2222-4222-8222-222222222222', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '2026-12-15 10:30:00', 'Consulta de acompanhamento'),
  ('c0c0c0c1-0000-4000-8000-000000000003', NULL, '11111111-1111-4111-8111-111111111111', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '2026-12-14 14:00:00', 'Vacinação'),
  ('c0c0c0c1-0000-4000-8000-000000000004', NULL, '22222222-2222-4222-8222-222222222222', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '2026-12-17 09:30:00', 'Análises de rotina');

-- CR-01: consultas já concluídas pela Dra. Marta (dão-lhe permissão de escrita no passaporte da Luna e do Milo).
-- O Dr. Pedro só tem a consulta agendada com o Milo, por isso não pode escrever (CT-06.3).
INSERT INTO consultas (id, disponibilidade_id, animal_id, veterinario_id, tutor_id, data_hora, motivo, estado, concluida_em, observacoes_conclusao) VALUES
  ('c0c0c0c1-0000-4000-8000-000000000005', NULL, '11111111-1111-4111-8111-111111111111', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '2026-01-10 09:30:00', 'Consulta de rotina', 'CONCLUIDA', '2026-01-10 10:00:00', 'Exame geral sem alterações.'),
  ('c0c0c0c1-0000-4000-8000-000000000006', NULL, '22222222-2222-4222-8222-222222222222', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '2026-02-20 16:45:00', 'Consulta de acompanhamento', 'CONCLUIDA', '2026-02-20 17:15:00', 'Evolução favorável.');


INSERT INTO internamentos (id, animal_id, estado, equipa_responsavel, previsao_alta, previsao_alta_observacoes, dispositivo_iot_ativo) VALUES
  ('99999999-9999-4999-8999-999999999999', '11111111-1111-4111-8111-111111111111', 'internado', 'Dra. Marta', '2026-12-01 12:00:00', 'Alta prevista após estabilização dos sinais vitais.', 1);

INSERT INTO animal_clinicas (animal_id, clinica_id) VALUES
  ('11111111-1111-4111-8111-111111111111', 'c1c1c1c1-0000-4000-8000-000000000001');

INSERT INTO leituras_telemetria (id, animal_id, recolhida_em, temperatura, frequencia_cardiaca, frequencia_respiratoria, sinais_vitais) VALUES
  ('aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', '2026-11-27 10:00:00', 38.50, 92, 24, '{"origem":"sensor-iot"}'),
  ('aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '11111111-1111-4111-8111-111111111111', '2026-11-27 10:05:00', 38.60, 94, 25, '{"origem":"sensor-iot"}'),
  ('aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '11111111-1111-4111-8111-111111111111', '2026-11-27 10:10:00', 38.70, 96, 26, '{"origem":"sensor-iot"}');


INSERT INTO evolucao_internamento (id, animal_id, registado_em, estado, descricao) VALUES
  ('bbbbbbb1-bbbb-4bbb-8bbb-bbbbbbbbbbb1', '11111111-1111-4111-8111-111111111111', '2026-11-26 08:00:00', 'internado', 'Internamento iniciado para observação e estabilização.'),
  ('bbbbbbb2-bbbb-4bbb-8bbb-bbbbbbbbbbb2', '11111111-1111-4111-8111-111111111111', '2026-11-27 09:00:00', 'internado', 'Sinais vitais estáveis; mantida monitorização IoT.');
