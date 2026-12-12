import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

function loadLogoJpeg() {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const p = path.join(here, 'miau-logo.jpg');
    const buf = fs.readFileSync(p);
    // JPEG SOF0/SOF2 parse for dimensions
    let i = 2; // skip SOI
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xC0 && marker <= 0xC2) {
        const h = buf.readUInt16BE(i + 5);
        const w = buf.readUInt16BE(i + 7);
        return { buf, width: w, height: h };
      }
      i += 2 + len;
    }
  } catch {
    // no logo
  }
  return null;
}

const LOGO = loadLogoJpeg();

export function renderConsultaPdf(snapshot) {
  const lines = [
    ['MIAU - Monitorize Internal Animals Unit', 700, 16],
    ['Documento de Consulta (padrao fixo)', 682, 12],
    [`Versao template: ${snapshot.versaoTemplate}`, 664, 10],
    [`Documento ID: ${snapshot.documentoId}`, 648, 10],
    [`Data de emissao: ${snapshot.emitidoEm}`, 634, 10],
    ['------------------------------------------------------------', 616, 10],
    [`Estado: CONCLUIDA`, 598, 11],
    [`Consulta ID: ${snapshot.consultaId}`, 582, 10],
    [`Data/Hora consulta: ${snapshot.dataHora}`, 566, 10],
    [`Veterinario: ${snapshot.veterinario.nome}`, 550, 10],
    [`Tutor: ${snapshot.tutor.nome}`, 534, 10],
    [`Animal: ${snapshot.animal.nome}`, 518, 10],
    [`Especie/Raca: ${snapshot.animal.especie}${snapshot.animal.raca ? ' / ' + snapshot.animal.raca : ''}`, 502, 10],
    [`Microchip: ${snapshot.animal.microchip ?? ''}`, 486, 10],
    [`Motivo: ${snapshot.motivo || '-'}`, 470, 10],
    ['Observacoes de conclusao:', 448, 11],
    [`${snapshot.observacoesConclusao || '-'}`, 432, 10],
    ['------------------------------------------------------------', 412, 10],
    ['Documento imutavel gerado no momento da conclusao.', 396, 9],
  ];

  let content = lines.map(([text, y, size]) => line(text, y, size)).join('\n');
  if (LOGO) {
    // place logo at top-right-ish
    const drawW = 120;
    const drawH = (LOGO.height / LOGO.width) * drawW;
    const x = 430;
    const y = 760 - drawH;
    content = `q ${drawW} 0 0 ${drawH} ${x} ${y} cm /Im1 Do Q\n` + content;
  }

  return buildPdf(content, LOGO);
}

function buildPdf(content, logo) {
  const header = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n';
  const objects = [];

  const add = (body) => { objects.push(body); return objects.length; };

  const catalogId = add(null); // 1
  const pagesId = add(null);   // 2
  const pageId = add(null);    // 3
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 4
  let imgId = null;
  if (logo) {
    imgId = add(null); // 5
  }
  const contentId = add(null); // 5 or 6

  // fill objects by index
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageId} 0 R] /Count 1 >>`;
  const xobj = imgId ? ` /XObject << /Im1 ${imgId} 0 R >>` : '';
  objects[pageId - 1] = `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >>${xobj} >> /Contents ${contentId} 0 R >>`;
  if (imgId) {
    const imgDict = `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.buf.length} >>\nstream\n`;
    objects[imgId - 1] = { dict: imgDict, stream: logo.buf, suffix: '\nendstream' };
  }
  objects[contentId - 1] = `<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream`;

  let out = header;
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(out, 'binary'));
    const obj = objects[i];
    out += `${i + 1} 0 obj\n`;
    if (obj && typeof obj === 'object' && obj.stream) {
      out += obj.dict;
      // we need to handle binary stream carefully; build as Buffer
      // but easier to return Buffer at end
      out += `__BINARY_STREAM_${i}__`;
      out += obj.suffix + `\nendobj\n`;
    } else {
      out += obj + `\nendobj\n`;
    }
  }

  // rebuild as Buffer to support binary image
  let parts = [];
  parts.push(Buffer.from(header, 'binary'));
  const xrefOffsets = [0];
  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    let chunk;
    if (obj && typeof obj === 'object' && obj.stream) {
      const before = `${i + 1} 0 obj\n${obj.dict}`;
      const after = `${obj.suffix}\nendobj\n`;
      chunk = Buffer.concat([Buffer.from(before, 'binary'), obj.stream, Buffer.from(after, 'binary')]);
    } else {
      chunk = Buffer.from(`${i + 1} 0 obj\n${obj}\nendobj\n`, 'binary');
    }
    xrefOffsets.push(parts.reduce((n,b)=>n+b.length,0));
    parts.push(chunk);
  }
  let body = Buffer.concat(parts);
  let xrefStart = body.length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < xrefOffsets.length; i++) {
    xref += String(xrefOffsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.concat([body, Buffer.from(xref + trailer, 'binary')]);
}

export function hashPdf(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}
