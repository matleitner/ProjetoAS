SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS consulta_documentos;
DROP TABLE IF EXISTS accounts;
DROP TABLE IF EXISTS pedidos_validacao_consulta;
DROP TABLE IF EXISTS evolucao_internamento;
DROP TABLE IF EXISTS boletins;
DROP TABLE IF EXISTS limites_alerta;
DROP TABLE IF EXISTS alertas;
DROP TABLE IF EXISTS leituras_telemetria;
DROP TABLE IF EXISTS animal_clinicas;
DROP TABLE IF EXISTS veterinario_animais;
DROP TABLE IF EXISTS internamentos;
DROP TABLE IF EXISTS consultas;
DROP TABLE IF EXISTS clinical_records;
DROP TABLE IF EXISTS tutor_animals;
DROP TABLE IF EXISTS disponibilidades;
DROP TABLE IF EXISTS veterinarios;
DROP TABLE IF EXISTS clinicas;
DROP TABLE IF EXISTS animals;
DROP TABLE IF EXISTS tutors;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS seguradoras_parceiras;

CREATE TABLE IF NOT EXISTS seguradoras_parceiras (
  id CHAR(36) NOT NULL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  ativa TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS accounts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('TUTOR','VETERINARIO','SEGURADORA','ADMIN') NOT NULL,
  subject_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  contacto VARCHAR(40) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_accounts_email (email),
  UNIQUE KEY uq_accounts_subject_role (subject_id, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutors (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NULL,
  contacto VARCHAR(40) NULL,
  seguradora_parceira_id CHAR(36) NULL,
  numero_apolice VARCHAR(80) NULL,
  CONSTRAINT fk_tutors_seguradora FOREIGN KEY (seguradora_parceira_id) REFERENCES seguradoras_parceiras(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS animals (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  species VARCHAR(80) NULL,
  breed VARCHAR(80) NULL,
  birth_date DATE NULL,
  weight DECIMAL(6,2) NULL,
  microchip VARCHAR(64) NULL,
  clinical_summary TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tutor_animals (
  tutor_id CHAR(36) NOT NULL,
  animal_id CHAR(36) NOT NULL,
  PRIMARY KEY (tutor_id, animal_id),
  CONSTRAINT fk_tutor_animals_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE,
  CONSTRAINT fk_tutor_animals_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinical_records (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  type ENUM('consultation', 'exam', 'record', 'vaccine', 'treatment', 'observation') NOT NULL,
  recorded_at DATETIME NOT NULL,
  description TEXT NULL,
  veterinarian VARCHAR(120) NULL,
  CONSTRAINT fk_clinical_records_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinicas (
  id CHAR(36) NOT NULL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  morada VARCHAR(255) NULL,
  cidade VARCHAR(120) NULL,
  telefone VARCHAR(40) NULL,
  email VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS veterinarios (
  id CHAR(36) NOT NULL PRIMARY KEY,
  clinica_id CHAR(36) NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NULL,
  password_hash VARCHAR(255) NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_veterinarios_clinica FOREIGN KEY (clinica_id) REFERENCES clinicas(id) ON DELETE SET NULL,
  UNIQUE KEY uq_veterinarios_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS disponibilidades (
  id CHAR(36) NOT NULL PRIMARY KEY,
  veterinario_id CHAR(36) NOT NULL,
  data_hora DATETIME NOT NULL,
  CONSTRAINT fk_disponibilidades_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinarios(id) ON DELETE CASCADE,
  UNIQUE KEY uq_disponibilidade_slot (veterinario_id, data_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS consultas (
  id CHAR(36) NOT NULL PRIMARY KEY,
  disponibilidade_id CHAR(36) NULL,
  animal_id CHAR(36) NOT NULL,
  veterinario_id CHAR(36) NOT NULL,
  tutor_id CHAR(36) NOT NULL,
  data_hora DATETIME NOT NULL,
  motivo VARCHAR(255) NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'AGENDADA',
  concluida_em DATETIME NULL,
  observacoes_conclusao TEXT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_consultas_disponibilidade FOREIGN KEY (disponibilidade_id) REFERENCES disponibilidades(id) ON DELETE SET NULL,
  CONSTRAINT fk_consultas_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_consultas_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_consultas_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE,
  UNIQUE KEY uq_consulta_disponibilidade (disponibilidade_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS consulta_documentos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  consulta_id CHAR(36) NOT NULL,
  animal_id CHAR(36) NOT NULL,
  veterinario_id CHAR(36) NOT NULL,
  versao_template VARCHAR(40) NOT NULL,
  emitido_em DATETIME NOT NULL,
  hash_sha256 CHAR(64) NOT NULL,
  pdf_blob LONGBLOB NOT NULL,
  mime_type VARCHAR(40) NOT NULL DEFAULT 'application/pdf',
  CONSTRAINT fk_consulta_documentos_consulta FOREIGN KEY (consulta_id) REFERENCES consultas(id) ON DELETE CASCADE,
  CONSTRAINT fk_consulta_documentos_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_consulta_documentos_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinarios(id) ON DELETE CASCADE,
  UNIQUE KEY uq_consulta_documento (consulta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS internamentos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  estado VARCHAR(40) NOT NULL,
  equipa_responsavel VARCHAR(255) NULL,
  previsao_alta DATETIME NULL,
  previsao_alta_observacoes VARCHAR(255) NULL,
  dispositivo_iot_ativo TINYINT(1) NOT NULL DEFAULT 0,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_internamento_animal (animal_id),
  CONSTRAINT fk_internamento_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS animal_clinicas (
  animal_id CHAR(36) NOT NULL PRIMARY KEY,
  clinica_id CHAR(36) NOT NULL,
  -- UC-09.S5: um estabelecimento/clínica responsável por animal.
  CONSTRAINT fk_animal_clinicas_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_animal_clinicas_clinica FOREIGN KEY (clinica_id) REFERENCES clinicas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS leituras_telemetria (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  recolhida_em DATETIME NOT NULL,
  temperatura DECIMAL(5,2) NOT NULL,
  frequencia_cardiaca INT NOT NULL,
  frequencia_respiratoria INT NOT NULL,
  sinais_vitais TEXT NULL,
  CONSTRAINT fk_leitura_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  UNIQUE KEY uq_leitura_animal_recolha (animal_id, recolhida_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS alertas (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  tipo VARCHAR(40) NOT NULL,
  parametro VARCHAR(40) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  limiar DECIMAL(10,2) NOT NULL,
  detetado_em DATETIME NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  CONSTRAINT fk_alertas_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  UNIQUE KEY uq_alerta_evento (animal_id, tipo, detetado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evolucao_internamento (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  registado_em DATETIME NOT NULL,
  estado VARCHAR(40) NOT NULL,
  descricao TEXT NULL,
  CONSTRAINT fk_evolucao_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  UNIQUE KEY uq_evolucao_animal_registo (animal_id, registado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS limites_alerta (
  animal_id CHAR(36) NOT NULL,
  parameter VARCHAR(40) NOT NULL,
  min_value DECIMAL(10,2) NULL,
  max_value DECIMAL(10,2) NULL,
  unit VARCHAR(20) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (animal_id, parameter),
  CONSTRAINT fk_limites_alerta_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS boletins (
  id CHAR(36) NOT NULL PRIMARY KEY,
  animal_id CHAR(36) NOT NULL,
  tutor_id CHAR(36) NOT NULL,
  data_boletim DATE NOT NULL,
  estado VARCHAR(20) NOT NULL,
  resumo JSON NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_boletins_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_boletins_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos_validacao_consulta (
  id CHAR(36) NOT NULL PRIMARY KEY,
  consulta_id CHAR(36) NOT NULL,
  tutor_id CHAR(36) NOT NULL,
  animal_id CHAR(36) NOT NULL,
  seguradora_parceira_id CHAR(36) NOT NULL,
  numero_apolice VARCHAR(80) NOT NULL,
  estado ENUM('PENDENTE','ACEITE','RECUSADA') NOT NULL,
  motivo_decisao TEXT NULL,
  decidido_em DATETIME NULL,
  submetido_por CHAR(36) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pedido_consulta FOREIGN KEY (consulta_id) REFERENCES consultas(id) ON DELETE CASCADE,
  CONSTRAINT fk_pedido_tutor FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE,
  CONSTRAINT fk_pedido_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_pedido_seguradora FOREIGN KEY (seguradora_parceira_id) REFERENCES seguradoras_parceiras(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
