import { randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import { config } from '../config.js';

let pool;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 4,
    });
  }

  return pool;
}

export async function closePool() {
  if (!pool) return;
  await pool.end();
  pool = undefined;
}

function toAnimal(row) {
  if (!row) return null;
  return {
    ...row,
    weight: row.weight === null || row.weight === undefined ? undefined : Number(row.weight),
  };
}

export async function findAnimalById(animalId) {
  const [rows] = await getPool().execute(
    `SELECT
       id,
       name,
       species,
       breed,
       DATE_FORMAT(birth_date, '%Y-%m-%d') AS birthDate,
       weight,
       microchip,
       clinical_summary AS clinicalSummary
     FROM animals
     WHERE id = ?
     LIMIT 1`,
    [animalId],
  );

  return toAnimal(rows[0]);
}

export async function findAnimalsByTutor(tutorId) {
  const [rows] = await getPool().execute(
    `SELECT a.id, a.name, a.species, a.breed
     FROM animals a
     JOIN tutor_animals ta ON ta.animal_id = a.id
     WHERE ta.tutor_id = ?
     ORDER BY a.name`,
    [tutorId],
  );

  return rows;
}

export async function findAllAnimalsForVeterinario(veterinarioId) {
  const [rows] = await getPool().execute(
    `SELECT a.id, a.name, a.species, a.breed,
            (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR ', ')
               FROM tutor_animals ta JOIN tutors t ON t.id = ta.tutor_id
              WHERE ta.animal_id = a.id) AS tutorName,
            EXISTS (
              SELECT 1 FROM animal_clinicas ac
              JOIN veterinarios v ON v.clinica_id = ac.clinica_id
              WHERE ac.animal_id = a.id AND v.id = ?
            ) AS associado,
            EXISTS (
              SELECT 1 FROM consultas c
               WHERE c.animal_id = a.id AND c.veterinario_id = ? AND c.estado = 'CONCLUIDA'
            ) AS podeRegistarPassaporte
       FROM animals a
      ORDER BY a.name`,
    [veterinarioId, veterinarioId],
  );

  return rows.map((row) => ({
    ...row,
    associado: Boolean(row.associado),
    podeRegistarPassaporte: Boolean(row.podeRegistarPassaporte),
  }));
}

// CR-01: o veterinário "teve consulta" com o animal se tem com ele uma consulta concluída (UC-02.S3).
export async function hasConsultaConcluida(veterinarioId, animalId) {
  const [rows] = await getPool().execute(
    `SELECT 1
       FROM consultas
      WHERE veterinario_id = ? AND animal_id = ? AND estado = 'CONCLUIDA'
      LIMIT 1`,
    [veterinarioId, animalId],
  );

  return rows.length > 0;
}

export async function findConsultasForVeterinario(veterinarioId, { de, ate } = {}) {
  const conditions = ['c.veterinario_id = ?'];
  const params = [veterinarioId];
  if (de) {
    conditions.push('c.data_hora >= ?');
    params.push(`${de} 00:00:00`);
  }
  if (ate) {
    conditions.push('c.data_hora <= ?');
    params.push(`${ate} 23:59:59`);
  }

  const [rows] = await getPool().execute(
    `SELECT c.id, DATE_FORMAT(c.data_hora, '%Y-%m-%dT%H:%i:%sZ') AS dataHora, c.motivo,
            c.estado, c.observacoes_conclusao,
            DATE_FORMAT(c.concluida_em, '%Y-%m-%dT%H:%i:%sZ') AS concluidaEm,
            a.id AS animalId, a.name AS animalName, a.species AS animalSpecies,
            t.id AS tutorId, t.name AS tutorName
       FROM consultas c
       JOIN animals a ON a.id = c.animal_id
       JOIN tutors t ON t.id = c.tutor_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY c.data_hora ASC`,
    params,
  );

  return rows.map((row) => ({
    consultaId: row.id,
    dataHora: row.dataHora,
    motivo: row.motivo ?? null,
    estado: row.estado ?? 'AGENDADA',
    observacoesConclusao: row.observacoes_conclusao ?? null,
    concluidaEm: row.concluidaEm ?? null,
    animal: { id: row.animalId, name: row.animalName, species: row.animalSpecies },
    tutor: { id: row.tutorId, name: row.tutorName },
  }));
}

export async function hasTutorAnimalAssociation(tutorId, animalId) {
  const [rows] = await getPool().execute(
    `SELECT 1
     FROM tutor_animals
     WHERE tutor_id = ? AND animal_id = ?
     LIMIT 1`,
    [tutorId, animalId],
  );

  return rows.length > 0;
}

export async function findClinicalHistory(animalId) {
  const [rows] = await getPool().execute(
    `SELECT
       id,
       type,
       DATE_FORMAT(recorded_at, '%Y-%m-%dT%H:%i:%sZ') AS date,
       description,
       veterinarian
     FROM clinical_records
     WHERE animal_id = ?
     ORDER BY recorded_at ASC`,
    [animalId],
  );

  return { records: rows };
}

export async function insertClinicalRecord({ animalId, type, date, description, veterinarian }) {
  const id = randomUUID();
  const recordedAt = date.replace('T', ' ').replace('Z', '');
  await getPool().execute(
    `INSERT INTO clinical_records (id, animal_id, type, recorded_at, description, veterinarian)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, animalId, type, recordedAt, description ?? null, veterinarian ?? null],
  );
  return {
    id,
    type,
    date,
    description: description ?? '',
    veterinarian: veterinarian ?? '',
  };
}

const SLOT_DATE_FORMAT = "%Y-%m-%dT%H:%i:%sZ";

function toConsulta(row) {
  return {
    consultaId: row.id,
    animalId: row.animal_id ?? null,
    veterinarioId: row.veterinario_id,
    dataHora: row.data_hora,
    estado: row.estado ?? 'AGENDADA',
    motivo: row.motivo ?? null,
    observacoesConclusao: row.observacoes_conclusao ?? null,
    concluidaEm: row.concluida_em ?? null,
  };
}

export async function findVeterinarioById(veterinarioId) {
  const [rows] = await getPool().execute(
    'SELECT id, name, ativo FROM veterinarios WHERE id = ? LIMIT 1',
    [veterinarioId],
  );

  return rows[0] ?? null;
}

function toClinica(row) {
  if (!row) return null;
  return {
    id: row.id,
    nome: row.nome,
    morada: row.morada ?? null,
    cidade: row.cidade ?? null,
    telefone: row.telefone ?? null,
    email: row.email ?? null,
    totalVeterinarios: row.totalVeterinarios === undefined ? undefined : Number(row.totalVeterinarios),
  };
}

export async function findAllClinicas() {
  const [rows] = await getPool().execute(
    `SELECT c.id, c.nome, c.morada, c.cidade, c.telefone, c.email,
            (SELECT COUNT(*) FROM veterinarios v WHERE v.clinica_id = c.id) AS totalVeterinarios
       FROM clinicas c
      ORDER BY c.nome ASC`,
  );
  return rows.map((r) => toClinica(r));
}

export async function findClinicaById(clinicaId) {
  const [rows] = await getPool().execute(
    'SELECT id, nome, morada, cidade, telefone, email FROM clinicas WHERE id = ? LIMIT 1',
    [clinicaId],
  );
  return toClinica(rows[0]);
}

export async function insertClinica({ nome, morada, cidade, telefone, email }) {
  const id = randomUUID();
  await getPool().execute(
    `INSERT INTO clinicas (id, nome, morada, cidade, telefone, email)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, nome, morada ?? null, cidade ?? null, telefone ?? null, email ?? null],
  );
  return findClinicaById(id);
}

export async function updateClinica(clinicaId, { nome, morada, cidade, telefone, email }) {
  await getPool().execute(
    `UPDATE clinicas
        SET nome = ?, morada = ?, cidade = ?, telefone = ?, email = ?
      WHERE id = ?`,
    [nome, morada ?? null, cidade ?? null, telefone ?? null, email ?? null, clinicaId],
  );
  return findClinicaById(clinicaId);
}

export async function findClinicaAssociadaAoAnimal(animalId) {
  const [rows] = await getPool().execute(
    `SELECT c.id, c.nome, c.cidade
       FROM animal_clinicas ac
       JOIN clinicas c ON c.id = ac.clinica_id
      WHERE ac.animal_id = ?
      LIMIT 1`,
    [animalId],
  );
  return rows[0] ?? null;
}

export async function findVeterinariosByClinica(clinicaId) {
  const [rows] = await getPool().execute(
    'SELECT id, name, clinica_id FROM veterinarios WHERE clinica_id = ? ORDER BY name ASC',
    [clinicaId],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, clinicaId: r.clinica_id }));
}

export async function upsertAnimalClinica({ animalId, clinicaId }) {
  // UC-09.S5: uma clínica responsável por animal.
  await getPool().execute(
    `INSERT INTO animal_clinicas (animal_id, clinica_id) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE clinica_id = VALUES(clinica_id)`,
    [animalId, clinicaId],
  );
}

export async function deleteAnimalClinica(animalId) {
  const [result] = await getPool().execute(
    'DELETE FROM animal_clinicas WHERE animal_id = ?',
    [animalId],
  );
  return result.affectedRows > 0;
}

export async function findDisponibilidadesByVeterinario(veterinarioId) {
  const [rows] = await getPool().execute(
    `SELECT d.id, d.veterinario_id,
            DATE_FORMAT(d.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora,
            c.id AS consulta_id
       FROM disponibilidades d
       LEFT JOIN consultas c ON c.disponibilidade_id = d.id
      WHERE d.veterinario_id = ?
      ORDER BY d.data_hora ASC`,
    [veterinarioId],
  );
  return rows.map((row) => ({
    disponibilidadeId: row.id,
    veterinarioId: row.veterinario_id,
    dataHora: row.data_hora,
    ocupada: Boolean(row.consulta_id),
  }));
}

export async function insertDisponibilidade({ veterinarioId, dataHora }) {
  const id = randomUUID();
  const storedDataHora = dataHora.replace('T', ' ').replace('Z', '');
  await getPool().execute(
    'INSERT INTO disponibilidades (id, veterinario_id, data_hora) VALUES (?, ?, ?)',
    [id, veterinarioId, storedDataHora],
  );
  return { disponibilidadeId: id, veterinarioId, dataHora };
}

export async function findDisponibilidadeById(disponibilidadeId) {
  const [rows] = await getPool().execute(
    `SELECT d.id, d.veterinario_id,
            DATE_FORMAT(d.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora,
            c.id AS consulta_id
       FROM disponibilidades d
       LEFT JOIN consultas c ON c.disponibilidade_id = d.id
      WHERE d.id = ?
      LIMIT 1`,
    [disponibilidadeId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    disponibilidadeId: row.id,
    veterinarioId: row.veterinario_id,
    dataHora: row.data_hora,
    ocupada: Boolean(row.consulta_id),
  };
}

export async function deleteDisponibilidade(disponibilidadeId) {
  // Num só comando: uma marcação feita entretanto impede a remoção.
  const [result] = await getPool().execute(
    `DELETE FROM disponibilidades
      WHERE id = ?
        AND NOT EXISTS (SELECT 1 FROM consultas WHERE disponibilidade_id = ?)`,
    [disponibilidadeId, disponibilidadeId],
  );
  return result.affectedRows > 0;
}

export async function findAvailableSlots(filters = {}) {
  const conditions = ['c.id IS NULL', 'v.ativo = 1'];
  const params = [];

  if (filters.veterinarioId) {
    conditions.push('d.veterinario_id = ?');
    params.push(filters.veterinarioId);
  }
  if (filters.clinicaId) {
    conditions.push('v.clinica_id = ?');
    params.push(filters.clinicaId);
  }

  const [rows] = await getPool().execute(
    `SELECT d.id, d.veterinario_id, v.clinica_id, v.name AS veterinario_nome,
            DATE_FORMAT(d.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora
       FROM disponibilidades d
       JOIN veterinarios v ON v.id = d.veterinario_id
       LEFT JOIN consultas c ON c.disponibilidade_id = d.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY d.data_hora ASC`,
    params,
  );

  return rows.map((row) => ({
    consultaId: row.id,
    animalId: null,
    veterinarioId: row.veterinario_id,
    veterinarioNome: row.veterinario_nome,
    clinicaId: row.clinica_id,
    dataHora: row.data_hora,
  }));
}

export async function findBookedConsultas(tutorId, filters = {}) {
  const conditions = ['c.tutor_id = ?'];
  const params = [tutorId];

  if (filters.animalId) {
    conditions.push('c.animal_id = ?');
    params.push(filters.animalId);
  }
  if (filters.veterinarioId) {
    conditions.push('c.veterinario_id = ?');
    params.push(filters.veterinarioId);
  }

  const [rows] = await getPool().execute(
    `SELECT c.id, c.animal_id, c.veterinario_id,
            DATE_FORMAT(c.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora,
            c.estado, c.motivo, c.observacoes_conclusao,
            DATE_FORMAT(c.concluida_em, '${SLOT_DATE_FORMAT}') AS concluida_em
       FROM consultas c
      WHERE ${conditions.join(' AND ')}
      ORDER BY c.data_hora ASC`,
    params,
  );

  return rows.map(toConsulta);
}

export async function findAvailableSlot(veterinarioId, dataHora) {
  const [rows] = await getPool().execute(
    `SELECT d.id, d.veterinario_id,
            DATE_FORMAT(d.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora
       FROM disponibilidades d
       LEFT JOIN consultas c ON c.disponibilidade_id = d.id
      WHERE d.veterinario_id = ?
        AND DATE_FORMAT(d.data_hora, '${SLOT_DATE_FORMAT}') = ?
        AND c.id IS NULL
      LIMIT 1`,
    [veterinarioId, dataHora],
  );

  return rows[0] ?? null;
}

export async function slotExists(veterinarioId, dataHora) {
  const [rows] = await getPool().execute(
    `SELECT 1 FROM disponibilidades
      WHERE veterinario_id = ?
        AND DATE_FORMAT(data_hora, '${SLOT_DATE_FORMAT}') = ?
      LIMIT 1`,
    [veterinarioId, dataHora],
  );

  return rows.length > 0;
}

export async function insertConsulta({ tutorId, animalId, veterinarioId, dataHora, motivo, slotId }) {
  const consultaId = randomUUID();
  const storedDataHora = dataHora.replace('T', ' ').replace('Z', '');

  await getPool().execute(
    `INSERT INTO consultas
       (id, disponibilidade_id, animal_id, veterinario_id, tutor_id, data_hora, motivo)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [consultaId, slotId, animalId, veterinarioId, tutorId, storedDataHora, motivo ?? null],
  );

  return {
    consultaId,
    animalId,
    veterinarioId,
    dataHora,
  };
}

export async function findBookedSlotsForVeterinario(veterinarioId) {
  const [rows] = await getPool().execute(
    `SELECT id, DATE_FORMAT(data_hora, '${SLOT_DATE_FORMAT}') AS data_hora
       FROM consultas
      WHERE veterinario_id = ?
      ORDER BY data_hora ASC`,
    [veterinarioId],
  );

  return rows;
}

export async function findConsultaById(consultaId) {
  const [rows] = await getPool().execute(
    `SELECT c.id, c.animal_id, c.veterinario_id, c.tutor_id,
            DATE_FORMAT(c.data_hora, '${SLOT_DATE_FORMAT}') AS data_hora,
            c.motivo, c.estado, c.observacoes_conclusao,
            DATE_FORMAT(c.concluida_em, '${SLOT_DATE_FORMAT}') AS concluida_em,
            a.name AS animal_name, a.species AS animal_species, a.breed AS animal_breed,
            DATE_FORMAT(a.birth_date, '%Y-%m-%d') AS animal_birth_date, a.microchip AS animal_microchip,
            t.name AS tutor_name, t.email AS tutor_email, t.contacto AS tutor_contacto,
            t.numero_apolice AS tutor_numero_apolice,
            v.name AS veterinario_name
       FROM consultas c
       JOIN animals a ON a.id = c.animal_id
       JOIN tutors t ON t.id = c.tutor_id
       JOIN veterinarios v ON v.id = c.veterinario_id
      WHERE c.id = ?
      LIMIT 1`,
    [consultaId],
  );
  return rows[0] ?? null;
}

export async function findConsultaDocumentoByConsultaId(consultaId) {
  const [rows] = await getPool().execute(
    `SELECT id, consulta_id, animal_id, veterinario_id, versao_template,
            DATE_FORMAT(emitido_em, '${SLOT_DATE_FORMAT}') AS emitido_em,
            hash_sha256
       FROM consulta_documentos
      WHERE consulta_id = ?
      LIMIT 1`,
    [consultaId],
  );
  return rows[0] ?? null;
}

export async function findConsultaDocumentoPdfByConsultaId(consultaId) {
  const [rows] = await getPool().execute(
    `SELECT id, consulta_id, animal_id, veterinario_id, versao_template,
            DATE_FORMAT(emitido_em, '${SLOT_DATE_FORMAT}') AS emitido_em,
            hash_sha256, pdf_blob, mime_type
       FROM consulta_documentos
      WHERE consulta_id = ?
      LIMIT 1`,
    [consultaId],
  );
  return rows[0] ?? null;
}

export async function concluirConsultaComDocumento({ consultaId, observacoes, concluidaEm, documento }) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      `UPDATE consultas
          SET estado = 'CONCLUIDA', concluida_em = ?, observacoes_conclusao = ?
        WHERE id = ? AND estado = 'AGENDADA'`,
      [concluidaEm.replace('T', ' ').replace('Z', ''), observacoes, consultaId],
    );
    if (result.affectedRows !== 1) {
      await conn.rollback();
      return { updated: false };
    }
    await conn.execute(
      `INSERT INTO consulta_documentos
         (id, consulta_id, animal_id, veterinario_id, versao_template, emitido_em, hash_sha256, pdf_blob, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        documento.id,
        consultaId,
        documento.animalId,
        documento.veterinarioId,
        documento.versaoTemplate,
        documento.emitidoEm.replace('T', ' ').replace('Z', ''),
        documento.hashSha256,
        documento.pdfBlob,
        documento.mimeType ?? 'application/pdf',
      ],
    );
    await conn.commit();
    return { updated: true };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

function toLeitura(row) {
  let sinaisVitais = {};
  if (row.sinais_vitais) {
    try {
      sinaisVitais = JSON.parse(row.sinais_vitais);
    } catch {
      sinaisVitais = {};
    }
  }

  return {
    animalId: row.animal_id,
    recolhidaEm: row.recolhida_em,
    temperatura: Number(row.temperatura),
    frequenciaCardiaca: Number(row.frequencia_cardiaca),
    frequenciaRespiratoria: Number(row.frequencia_respiratoria),
    sinaisVitais,
  };
}

export async function findInternamentoByAnimal(animalId) {
  const [rows] = await getPool().execute(
    `SELECT id, animal_id, estado, equipa_responsavel,
            DATE_FORMAT(previsao_alta, '${SLOT_DATE_FORMAT}') AS previsao_alta,
            previsao_alta_observacoes,
            dispositivo_iot_ativo
       FROM internamentos
      WHERE animal_id = ?
      LIMIT 1`,
    [animalId],
  );

  return rows[0] ?? null;
}

export async function hasVeterinarioAnimalAssociation(veterinarioId, animalId) {
  // UC-09.S5: associação passa por clínica (animal -> clínica -> médicos).
  const [rows] = await getPool().execute(
    `SELECT 1
       FROM animal_clinicas ac
       JOIN veterinarios v ON v.clinica_id = ac.clinica_id
      WHERE v.id = ? AND ac.animal_id = ?
      LIMIT 1`,
    [veterinarioId, animalId],
  );

  return rows.length > 0;
}

// Animais internados com dispositivo IoT ativo: os que o simulador em tempo real alimenta.
export async function findAnimaisMonitorizados() {
  const [rows] = await getPool().execute(
    `SELECT animal_id
       FROM internamentos
      WHERE estado = 'internado' AND dispositivo_iot_ativo = 1`,
  );

  return rows.map((row) => row.animal_id);
}

export async function countLeiturasTelemetria(animalId) {
  const [rows] = await getPool().execute(
    'SELECT COUNT(*) AS total FROM leituras_telemetria WHERE animal_id = ?',
    [animalId],
  );

  return Number(rows[0].total);
}

export async function findLeiturasTelemetria(animalId, janela = {}) {
  const conditions = ['animal_id = ?'];
  const params = [animalId];

  if (janela.desde) {
    conditions.push('recolhida_em >= ?');
    params.push(janela.desde.replace('T', ' ').replace('Z', ''));
  }
  if (janela.ate) {
    conditions.push('recolhida_em <= ?');
    params.push(janela.ate.replace('T', ' ').replace('Z', ''));
  }

  const [rows] = await getPool().execute(
    `SELECT animal_id,
            DATE_FORMAT(recolhida_em, '${SLOT_DATE_FORMAT}') AS recolhida_em,
            temperatura, frequencia_cardiaca, frequencia_respiratoria, sinais_vitais
       FROM leituras_telemetria
      WHERE ${conditions.join(' AND ')}
      ORDER BY recolhida_em DESC
      LIMIT ?`,
    [...params, janela.limite ?? 100],
  );

  return rows.map(toLeitura);
}

export async function insertLeituraTelemetria({ animalId, recolhidaEm, temperatura, frequenciaCardiaca, frequenciaRespiratoria, sinaisVitais }) {
  await getPool().execute(
    `INSERT INTO leituras_telemetria
       (id, animal_id, recolhida_em, temperatura, frequencia_cardiaca, frequencia_respiratoria, sinais_vitais)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(),
      animalId,
      recolhidaEm.replace('T', ' ').replace('Z', ''),
      temperatura,
      frequenciaCardiaca,
      frequenciaRespiratoria,
      JSON.stringify(sinaisVitais ?? {}),
    ],
  );
}

// Devolve true se o alerta é novo (o mesmo evento não é registado duas vezes).
export async function insertAlerta({ animalId, tipo, parametro, valor, limiar, detetadoEm }) {
  const [result] = await getPool().execute(
    `INSERT IGNORE INTO alertas
       (id, animal_id, tipo, parametro, valor, limiar, detetado_em, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
    [
      randomUUID(),
      animalId,
      tipo,
      parametro,
      valor,
      limiar,
      detetadoEm.replace('T', ' ').replace('Z', ''),
    ],
  );
  return result.affectedRows === 1;
}

export async function findAlertasAtivos(animalId) {
  const [rows] = await getPool().execute(
    `SELECT id, animal_id, tipo, parametro, valor, limiar, estado,
            DATE_FORMAT(detetado_em, '${SLOT_DATE_FORMAT}') AS detetado_em
       FROM alertas
      WHERE animal_id = ? AND estado = 'ACTIVE'
      ORDER BY detetado_em DESC`,
    [animalId],
  );

  return rows.map((row) => ({
    alertId: row.id,
    animalId: row.animal_id,
    type: row.tipo,
    parameter: row.parametro,
    value: Number(row.valor),
    limit: Number(row.limiar),
    detectedAt: row.detetado_em,
    status: row.estado,
  }));
}

export async function findEvolucaoInternamento(animalId) {
  const [rows] = await getPool().execute(
    `SELECT DATE_FORMAT(registado_em, '${SLOT_DATE_FORMAT}') AS registado_em,
            estado, descricao
       FROM evolucao_internamento
      WHERE animal_id = ?
      ORDER BY registado_em ASC`,
    [animalId],
  );

  return rows.map((row) => ({
    registadoEm: row.registado_em,
    estado: row.estado,
    descricao: row.descricao ?? undefined,
  }));
}

export async function findLimitesAlerta(animalId) {
  const [rows] = await getPool().execute(
    `SELECT parameter, min_value, max_value, unit,
            DATE_FORMAT(updated_at, '%Y-%m-%dT%H:%i:%sZ') AS updated_at
       FROM limites_alerta
      WHERE animal_id = ?
      ORDER BY parameter ASC`,
    [animalId],
  );

  return rows.map((row) => ({
    parameter: row.parameter,
    min: row.min_value === null ? null : Number(row.min_value),
    max: row.max_value === null ? null : Number(row.max_value),
    unit: row.unit ?? undefined,
    updatedAt: row.updated_at,
  }));
}

export async function replaceLimitesAlerta(animalId, limites) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('DELETE FROM limites_alerta WHERE animal_id = ?', [animalId]);
    for (const limite of limites) {
      await conn.execute(
        `INSERT INTO limites_alerta (animal_id, parameter, min_value, max_value, unit)
         VALUES (?, ?, ?, ?, ?)`,
        [animalId, limite.parameter, limite.min ?? null, limite.max ?? null, limite.unit ?? null],
      );
    }
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  return findLimitesAlerta(animalId);
}

export async function findTutorByAnimalId(animalId) {
  const [rows] = await getPool().execute(
    `SELECT t.id, t.name
     FROM tutors t
     JOIN tutor_animals ta ON ta.tutor_id = t.id
     WHERE ta.animal_id = ?
     LIMIT 1`,
    [animalId],
  );
  return rows[0] ?? null;
}

export async function insertBoletim({ animalId, tutorId, dataBoletim, estado, resumo }) {
  const id = randomUUID();
  await getPool().execute(
    `INSERT INTO boletins (id, animal_id, tutor_id, data_boletim, estado, resumo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, animalId, tutorId, dataBoletim, estado, JSON.stringify(resumo ?? {})],
  );
  return { id, animalId, tutorId, dataBoletim, estado, resumo };
}

function parseResumo(valor) {
  if (valor === null || valor === undefined) return {};
  if (typeof valor === 'object') return valor; // o mysql2 já interpreta colunas JSON
  try {
    return JSON.parse(valor);
  } catch {
    return {};
  }
}

// UC-07.S3: boletins do animal, do mais recente para o mais antigo (BoletimResponse).
export async function listBoletinsByAnimal(animalId) {
  const [rows] = await getPool().execute(
    `SELECT id, animal_id, tutor_id, DATE_FORMAT(data_boletim, '%Y-%m-%d') AS data_boletim, estado, resumo
       FROM boletins
      WHERE animal_id = ?
      ORDER BY data_boletim DESC, criado_em DESC`,
    [animalId],
  );

  return rows.map((row) => ({
    boletimId: row.id,
    animalId: row.animal_id,
    tutorId: row.tutor_id,
    dataBoletim: row.data_boletim,
    status: row.estado,
    resumo: parseResumo(row.resumo),
  }));
}

export async function listSeguradorasParceirasAtivas() {
  const [rows] = await getPool().execute(
    `SELECT id, nome, ativa
       FROM seguradoras_parceiras
      WHERE ativa = 1
      ORDER BY nome ASC`
  );
  return rows.map((r) => ({ id: r.id, nome: r.nome, ativa: Boolean(r.ativa) }));
}

export async function findSeguradoraParceiraById(id) {
  const [rows] = await getPool().execute(
    `SELECT id, nome, ativa FROM seguradoras_parceiras WHERE id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) return null;
  return { id: rows[0].id, nome: rows[0].nome, ativa: Boolean(rows[0].ativa) };
}

export async function findTutorSeguroById(tutorId) {
  const [rows] = await getPool().execute(
    `SELECT t.id, t.name, t.email, t.contacto, t.numero_apolice,
            s.id AS seguradora_id, s.nome AS seguradora_nome, s.ativa AS seguradora_ativa
       FROM tutors t
       LEFT JOIN seguradoras_parceiras s ON s.id = t.seguradora_parceira_id
      WHERE t.id = ?
      LIMIT 1`,
    [tutorId]
  );
  const r = rows[0];
  if (!r) return null;
  return {
    tutorId: r.id,
    nome: r.name,
    email: r.email ?? null,
    contacto: r.contacto ?? null,
    numeroApolice: r.numero_apolice ?? null,
    seguradora: r.seguradora_id ? {
      id: r.seguradora_id,
      nome: r.seguradora_nome,
      ativa: Boolean(r.seguradora_ativa),
    } : null,
  };
}

export async function updateTutorSeguro({ tutorId, email, contacto, seguradoraParceiraId, numeroApolice }) {
  await getPool().execute(
    `UPDATE tutors
        SET email = ?, contacto = ?, seguradora_parceira_id = ?, numero_apolice = ?
      WHERE id = ?`,
    [email, contacto, seguradoraParceiraId, numeroApolice, tutorId]
  );
  return findTutorSeguroById(tutorId);
}

export async function findTutorProfileById(tutorId) {
  // Same shape as seguro profile; kept explicit for UC-09.S3 profile endpoint.
  return findTutorSeguroById(tutorId);
}

export async function updateTutorProfile({ tutorId, name, email, contacto, seguradoraParceiraId, numeroApolice }) {
  await getPool().execute(
    `UPDATE tutors
        SET name = ?, email = ?, contacto = ?, seguradora_parceira_id = ?, numero_apolice = ?
      WHERE id = ?`,
    [name, email, contacto, seguradoraParceiraId, numeroApolice, tutorId]
  );
  return findTutorProfileById(tutorId);
}

export async function createAnimalForTutor({ tutorId, name, species, breed, birthDate, weight, microchip, clinicalSummary }) {
  const conn = await getPool().getConnection();
  const id = randomUUID();
  try {
    await conn.beginTransaction();
    await conn.execute(
      `INSERT INTO animals (id, name, species, breed, birth_date, weight, microchip, clinical_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, species, breed, birthDate, weight, microchip, clinicalSummary]
    );
    await conn.execute(
      `INSERT INTO tutor_animals (tutor_id, animal_id) VALUES (?, ?)`,
      [tutorId, id]
    );
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
  return findAnimalById(id);
}

export async function updateAnimal({ animalId, name, species, breed, birthDate, weight, microchip, clinicalSummary }) {
  await getPool().execute(
    `UPDATE animals
        SET name = ?, species = ?, breed = ?, birth_date = ?, weight = ?, microchip = ?, clinical_summary = ?
      WHERE id = ?`,
    [name, species, breed, birthDate, weight, microchip, clinicalSummary, animalId]
  );
  return findAnimalById(animalId);
}


export async function findPedidosValidacaoByConsulta(consultaId) {
  const [rows] = await getPool().execute(
    `SELECT p.id, p.consulta_id, p.tutor_id, p.animal_id, p.numero_apolice,
            p.estado, p.motivo_decisao,
            DATE_FORMAT(p.decidido_em, '%Y-%m-%dT%H:%i:%sZ') AS decidido_em,
            p.submetido_por,
            DATE_FORMAT(p.criado_em, '%Y-%m-%dT%H:%i:%sZ') AS criado_em,
            s.id AS seguradora_id, s.nome AS seguradora_nome, s.ativa AS seguradora_ativa
       FROM pedidos_validacao_consulta p
       JOIN seguradoras_parceiras s ON s.id = p.seguradora_parceira_id
      WHERE p.consulta_id = ?
      ORDER BY p.criado_em DESC`,
    [consultaId]
  );
  return rows.map((r) => ({
    pedidoId: r.id,
    consultaId: r.consulta_id,
    tutorId: r.tutor_id,
    animalId: r.animal_id,
    estado: r.estado,
    seguradora: { id: r.seguradora_id, nome: r.seguradora_nome, ativa: Boolean(r.seguradora_ativa) },
    numeroApolice: r.numero_apolice,
    motivoDecisao: r.motivo_decisao ?? null,
    decididoEm: r.decidido_em ?? null,
    submetidoPor: r.submetido_por,
    criadoEm: r.criado_em,
  }));
}

export async function findPedidosValidacaoBySeguradora(seguradoraId) {
  const [rows] = await getPool().execute(
    `SELECT p.id, p.consulta_id, p.tutor_id, p.animal_id, p.numero_apolice,
            p.estado, p.motivo_decisao,
            DATE_FORMAT(p.decidido_em, '%Y-%m-%dT%H:%i:%sZ') AS decidido_em,
            p.submetido_por,
            DATE_FORMAT(p.criado_em, '%Y-%m-%dT%H:%i:%sZ') AS criado_em,
            s.id AS seguradora_id, s.nome AS seguradora_nome, s.ativa AS seguradora_ativa,
            a.name AS animal_name,
            t.name AS tutor_name
       FROM pedidos_validacao_consulta p
       JOIN seguradoras_parceiras s ON s.id = p.seguradora_parceira_id
       JOIN animals a ON a.id = p.animal_id
       JOIN tutors t ON t.id = p.tutor_id
      WHERE p.seguradora_parceira_id = ?
      ORDER BY p.criado_em DESC`,
    [seguradoraId]
  );
  return rows.map((r) => ({
    pedidoId: r.id,
    consultaId: r.consulta_id,
    tutorId: r.tutor_id,
    animalId: r.animal_id,
    animalNome: r.animal_name,
    tutorNome: r.tutor_name,
    estado: r.estado,
    seguradora: { id: r.seguradora_id, nome: r.seguradora_nome, ativa: Boolean(r.seguradora_ativa) },
    numeroApolice: r.numero_apolice,
    motivoDecisao: r.motivo_decisao ?? null,
    decididoEm: r.decidido_em ?? null,
    submetidoPor: r.submetido_por,
    criadoEm: r.criado_em,
  }));
}

export async function findPedidoValidacaoById(pedidoId) {
  const [rows] = await getPool().execute(
    `SELECT p.id,
            p.consulta_id, p.tutor_id, p.animal_id, p.numero_apolice,
            p.estado, p.motivo_decisao,
            DATE_FORMAT(p.decidido_em, '%Y-%m-%dT%H:%i:%sZ') AS decidido_em,
            p.submetido_por,
            DATE_FORMAT(p.criado_em, '%Y-%m-%dT%H:%i:%sZ') AS criado_em,
            s.id AS seguradora_id, s.nome AS seguradora_nome, s.ativa AS seguradora_ativa,
            c.id AS consulta_id, c.data_hora AS consulta_data_hora, c.estado AS consulta_estado,
            c.motivo AS consulta_motivo,
            DATE_FORMAT(c.concluida_em, '%Y-%m-%dT%H:%i:%sZ') AS consulta_concluida_em,
            a.id AS animal_id, a.name AS animal_name, a.species AS animal_species,
            a.breed AS animal_breed, DATE_FORMAT(a.birth_date, '%Y-%m-%d') AS animal_birth_date,
            a.microchip AS animal_microchip,
            t.id AS tutor_id, t.name AS tutor_name, t.email AS tutor_email,
            v.id AS veterinario_id, v.name AS veterinario_name
       FROM pedidos_validacao_consulta p
       JOIN consultas c ON c.id = p.consulta_id
       JOIN animals a ON a.id = p.animal_id
       JOIN tutors t ON t.id = p.tutor_id
       JOIN seguradoras_parceiras s ON s.id = p.seguradora_parceira_id
       LEFT JOIN veterinarios v ON v.id = c.veterinario_id
      WHERE p.id = ?
      LIMIT 1`,
    [pedidoId]
  );
  const r = rows[0];
  if (!r) return null;
  return {
    pedidoId: r.id,
    consultaId: r.consulta_id,
    tutorId: r.tutor_id,
    animalId: r.animal_id,
    estado: r.estado,
    seguradora: { id: r.seguradora_id, nome: r.seguradora_nome, ativa: Boolean(r.seguradora_ativa) },
    numeroApolice: r.numero_apolice,
    motivoDecisao: r.motivo_decisao ?? null,
    decididoEm: r.decidido_em ?? null,
    submetidoPor: r.submetido_por,
    criadoEm: r.criado_em,
    consulta: {
      consultaId: r.consulta_id,
      dataHora: r.consulta_data_hora,
      estado: r.consulta_estado,
      motivo: r.consulta_motivo ?? null,
      concluidaEm: r.consulta_concluida_em ?? null,
      veterinario: r.veterinario_id ? { id: r.veterinario_id, name: r.veterinario_name } : null,
    },
    animal: {
      id: r.animal_id,
      name: r.animal_name,
      species: r.animal_species,
      breed: r.animal_breed,
      birthDate: r.animal_birth_date,
      microchip: r.animal_microchip,
    },
    tutor: {
      id: r.tutor_id,
      name: r.tutor_name,
      email: r.tutor_email,
    },
  };
}

export async function insertPedidoValidacao({
  consultaId, tutorId, animalId, seguradoraParceiraId, numeroApolice,
  estado, motivoDecisao, decididoEm, submetidoPor,
}) {
  const id = randomUUID();
  const decidido = decididoEm ? decididoEm.replace('T', ' ').replace('Z', '') : null;
  await getPool().execute(
    `INSERT INTO pedidos_validacao_consulta
      (id, consulta_id, tutor_id, animal_id, seguradora_parceira_id, numero_apolice,
       estado, motivo_decisao, decidido_em, submetido_por)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, consultaId, tutorId, animalId, seguradoraParceiraId, numeroApolice,
     estado, motivoDecisao ?? null, decidido, submetidoPor]
  );
  const rows = await findPedidosValidacaoByConsulta(consultaId);
  return rows.find((p) => p.pedidoId === id) ?? rows[0];
}

export async function updatePedidoValidacaoDecision({ pedidoId, consultaId, estado, motivoDecisao, decididoEm }) {
  const decidido = decididoEm ? decididoEm.replace('T', ' ').replace('Z', '') : null;
  await getPool().execute(
    `UPDATE pedidos_validacao_consulta
        SET estado = ?, motivo_decisao = ?, decidido_em = ?
      WHERE id = ?`,
    [estado, motivoDecisao ?? null, decidido, pedidoId]
  );
  const rows = await findPedidosValidacaoByConsulta(consultaId);
  return rows.find((p) => p.pedidoId === pedidoId) ?? rows[0];
}

// --- UC-09.S2: administração de veterinários / autenticação ---

export async function findAdminByEmail(email) {
  const [rows] = await getPool().execute(
    'SELECT id, name, email, password_hash FROM admins WHERE email = ? LIMIT 1',
    [email],
  );
  return rows[0] ?? null;
}

export async function findVeterinarioByEmail(email) {
  const [rows] = await getPool().execute(
    'SELECT id, name, email, password_hash, ativo FROM veterinarios WHERE email = ? LIMIT 1',
    [email],
  );
  return rows[0] ?? null;
}

export async function listVeterinariosAdmin() {
  const [rows] = await getPool().execute(
    `SELECT id, name, email, ativo, clinica_id
       FROM veterinarios
      ORDER BY name ASC, email ASC`,
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    ativo: Boolean(r.ativo),
    clinicaId: r.clinica_id,
  }));
}

export async function findVeterinarioAdminById(veterinarioId) {
  const [rows] = await getPool().execute(
    'SELECT id, name, email, ativo, clinica_id FROM veterinarios WHERE id = ? LIMIT 1',
    [veterinarioId],
  );
  const r = rows[0];
  if (!r) return null;
  return { id: r.id, name: r.name, email: r.email, ativo: Boolean(r.ativo), clinicaId: r.clinica_id };
}

export async function createVeterinario({ name, email, passwordHash, clinicaId = null }) {
  const id = randomUUID();
  await getPool().execute(
    `INSERT INTO veterinarios (id, name, email, password_hash, clinica_id, ativo)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [id, name, email, passwordHash, clinicaId],
  );
  return { id, name, email, ativo: true, clinicaId };
}

export async function updateVeterinarioAdmin(veterinarioId, { name, email, passwordHash, ativo, clinicaId }) {
  const fields = [];
  const params = [];
  if (name !== undefined) { fields.push('name = ?'); params.push(name); }
  if (email !== undefined) { fields.push('email = ?'); params.push(email); }
  if (passwordHash !== undefined) { fields.push('password_hash = ?'); params.push(passwordHash); }
  if (ativo !== undefined) { fields.push('ativo = ?'); params.push(ativo ? 1 : 0); }
  if (clinicaId !== undefined) { fields.push('clinica_id = ?'); params.push(clinicaId); }
  if (fields.length === 0) return findVeterinarioAdminById(veterinarioId);
  params.push(veterinarioId);
  await getPool().execute(
    `UPDATE veterinarios SET ${fields.join(', ')} WHERE id = ?`,
    params,
  );
  return findVeterinarioAdminById(veterinarioId);
}

// --- UC-09.S1: contas / registo tutor ---
function toAccount(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    subjectId: row.subject_id,
    nome: row.name,
    contacto: row.contacto ?? null,
  };
}

export async function findAccountByEmail(email) {
  const [rows] = await getPool().execute(
    `SELECT id, email, password_hash, role, subject_id, name, contacto
       FROM accounts WHERE email = ? LIMIT 1`,
    [email]
  );
  return toAccount(rows[0] ?? null);
}

export async function findAccountById(accountId) {
  const [rows] = await getPool().execute(
    `SELECT id, email, password_hash, role, subject_id, name, contacto
       FROM accounts WHERE id = ? LIMIT 1`,
    [accountId]
  );
  return toAccount(rows[0] ?? null);
}

export async function findAccountBySubject(subjectId, role) {
  const [rows] = await getPool().execute(
    `SELECT id, email, password_hash, role, subject_id, name, contacto
       FROM accounts WHERE subject_id = ? AND role = ? LIMIT 1`,
    [subjectId, role]
  );
  return toAccount(rows[0] ?? null);
}

export async function createTutorAccount({ nome, email, passwordHash, contacto }) {
  const pool = getPool();
  const conn = await pool.getConnection();
  const tutorId = randomUUID();
  const accountId = randomUUID();
  try {
    await conn.beginTransaction();
    await conn.execute(
      `INSERT INTO tutors (id, name, email, contacto, seguradora_parceira_id, numero_apolice)
       VALUES (?, ?, ?, ?, NULL, NULL)`,
      [tutorId, nome, email, contacto ?? null]
    );
    await conn.execute(
      `INSERT INTO accounts (id, email, password_hash, role, subject_id, name, contacto)
       VALUES (?, ?, ?, 'TUTOR', ?, ?, ?)`,
      [accountId, email, passwordHash, tutorId, nome, contacto ?? null]
    );
    await conn.commit();
    return { accountId, tutorId };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
