import { createHash, randomUUID } from 'node:crypto';

export const TEMPLATE_VERSAO = 'miau-consulta-v1';

function latin1Safe(text) {
  const map = { 'á':'a','à':'a','â':'a','ã':'a','ä':'a','Á':'A','À':'A','Â':'A','Ã':'A','Ä':'A','é':'e','ê':'e','è':'e','ë':'e','É':'E','Ê':'E','È':'E','Ë':'E','í':'i','ì':'i','î':'i','ï':'i','Í':'I','Ì':'I','Î':'I','Ï':'I','ó':'o','ô':'o','õ':'o','ö':'o','Ó':'O','Ô':'O','Õ':'O','Ö':'O','ú':'u','ù':'u','û':'u','ü':'u','Ú':'U','Ù':'U','Û':'U','Ü':'U','ç':'c','Ç':'C','ñ':'n','Ñ':'N' };
  return String(text ?? '').replace(/[^\x20-\x7E]/g, (ch) => map[ch] ?? '?');
}
function esc(text) {
  return latin1Safe(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\r?\n/g, ' ');
}

function line(text, y, size = 11) {
  return `BT /F1 ${size} Tf 50 ${y} Td (${esc(text)}) Tj ET`;
}

export function buildConsultaDocumentoSnapshot(consulta) {
  const emitidoEm = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  return {
    documentoId: randomUUID(),
    consultaId: consulta.id,
    animalId: consulta.animal_id,
    veterinarioId: consulta.veterinario_id,
    versaoTemplate: TEMPLATE_VERSAO,
    emitidoEm,
    estado: 'CONCLUIDA',
    animal: {
      nome: consulta.animal_name,
      especie: consulta.animal_species,
      raca: consulta.animal_breed,
      microchip: consulta.animal_microchip,
    },
    tutor: { nome: consulta.tutor_name },
    veterinario: { nome: consulta.veterinario_name },
    dataHora: consulta.data_hora,
    motivo: consulta.motivo ?? '',
    observacoesConclusao: consulta.observacoes_conclusao ?? '',
  };
}

export function renderConsultaPdf(snapshot) {
  const lines = [
    ['MIAU - Monitorize Internal Animals Unit', 790, 16],
    ['Documento de Consulta (padrao fixo)', 770, 12],
    [`Versao template: ${snapshot.versaoTemplate}`, 752, 10],
    [`Documento ID: ${snapshot.documentoId}`, 736, 10],
    [`Data de emissao: ${snapshot.emitidoEm}`, 722, 10],
    ['------------------------------------------------------------', 704, 10],
    [`Estado: CONCLUIDA`, 686, 11],
    [`Consulta ID: ${snapshot.consultaId}`, 670, 10],
    [`Data/Hora consulta: ${snapshot.dataHora}`, 654, 10],
    [`Veterinario: ${snapshot.veterinario.nome}`, 638, 10],
    [`Tutor: ${snapshot.tutor.nome}`, 622, 10],
    [`Animal: ${snapshot.animal.nome}`, 606, 10],
    [`Especie/Raca: ${snapshot.animal.especie}${snapshot.animal.raca ? ' / ' + snapshot.animal.raca : ''}`, 590, 10],
    [`Microchip: ${snapshot.animal.microchip ?? ''}`, 574, 10],
    [`Motivo: ${snapshot.motivo || '-'}`, 558, 10],
    ['Observacoes de conclusao:', 536, 11],
    [`${snapshot.observacoesConclusao || '-'}`, 520, 10],
    ['------------------------------------------------------------', 500, 10],
    ['Documento imutavel gerado no momento da conclusao.', 484, 9],
  ];

  const content = lines.map(([text, y, size]) => line(text, y, size)).join('\n');
  const objects = [];
  const add = (body) => { objects.push(body); return objects.length; };

  const fontObj = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const contentObj = add(`<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream`);
  const pageObj = add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontObj} 0 R >> >> /Contents ${contentObj} 0 R >>`);
  // fix pageObj parent/pages references by rebuilding properly
  // We'll rebuild with known indices.
  // Simpler: construct manually.
  const pdf = buildPdf(content);
  return Buffer.from(pdf, 'utf8');
}

function buildPdf(content) {
  const header = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n';
  const objs = [];
  objs.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objs.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objs.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
  objs.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objs.push(`5 0 obj\n<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream\nendobj\n`);

  let offset = Buffer.byteLength(header, 'utf8');
  const xref = ['xref\n0 6\n0000000000 65535 f \n'];
  for (const obj of objs) {
    xref.push(String(offset).padStart(10, '0') + ' 00000 n \n');
    offset += Buffer.byteLength(obj, 'utf8');
  }
  const xrefStr = xref.join('');
  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
  return header + objs.join('') + xrefStr + trailer;
}

export function hashPdf(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}
