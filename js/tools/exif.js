import { $, escapeHTML } from '../core/dom.js';
import { logHerramienta } from '../core/logger.js';

const TAGS = {
  0x010f: 'Fabricante', 0x0110: 'Modelo', 0x0112: 'Orientación', 0x0131: 'Software',
  0x0132: 'Fecha de modificación', 0x013b: 'Autor', 0x8298: 'Copyright',
  0x829a: 'Exposición', 0x829d: 'Apertura', 0x8827: 'ISO', 0x9003: 'Fecha de captura',
  0x920a: 'Distancia focal', 0xa002: 'Ancho', 0xa003: 'Alto', 0xa434: 'Objetivo',
};
const EXIF_IFD = 0x8769;
const GPS_IFD = 0x8825;
const SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

function findTiff(view) {
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null;
  let offset = 2;
  while (offset + 10 <= view.byteLength) {
    const marker = view.getUint16(offset);
    if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return null;
    if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) return offset + 10;
    offset += 2 + view.getUint16(offset + 2);
  }
  return null;
}

function readIfd(view, tiff, start, little) {
  const entries = new Map();
  const base = tiff + start;
  if (base + 2 > view.byteLength) return entries;
  const count = view.getUint16(base, little);

  for (let i = 0; i < count; i++) {
    const entry = base + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const type = view.getUint16(entry + 2, little);
    const length = view.getUint32(entry + 4, little);
    const bytes = (SIZES[type] || 0) * length;
    if (!bytes || bytes > 4096) continue;
    const data = bytes <= 4 ? entry + 8 : tiff + view.getUint32(entry + 8, little);
    if (data + bytes > view.byteLength) continue;

    let value;
    if (type === 2) {
      const raw = new Uint8Array(view.buffer, data, bytes);
      value = new TextDecoder().decode(raw).replace(/\0+$/, '').trim();
    } else {
      const values = [];
      for (let j = 0; j < Math.min(length, 8); j++) {
        const at = data + j * SIZES[type];
        if (type === 3) values.push(view.getUint16(at, little));
        else if (type === 4) values.push(view.getUint32(at, little));
        else if (type === 9) values.push(view.getInt32(at, little));
        else if (type === 5 || type === 10) {
          const read = type === 5 ? 'getUint32' : 'getInt32';
          const divisor = view[read](at + 4, little);
          values.push(divisor ? view[read](at, little) / divisor : 0);
        } else values.push(view.getUint8(at));
      }
      value = values.length === 1 ? values[0] : values;
    }
    entries.set(view.getUint16(entry, little), value);
  }
  return entries;
}

function toDegrees(value, ref) {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const degrees = value[0] + value[1] / 60 + value[2] / 3600;
  return (ref === 'S' || ref === 'W' ? -degrees : degrees).toFixed(6);
}

// Lector mínimo de EXIF para JPEG: la foto no sale del navegador.
export function readExif(buffer) {
  const view = new DataView(buffer);
  const tiff = findTiff(view);
  if (tiff === null || tiff + 8 > view.byteLength) return [];
  const little = view.getUint16(tiff) === 0x4949;
  const main = readIfd(view, tiff, view.getUint32(tiff + 4, little), little);
  const sub = main.has(EXIF_IFD) ? readIfd(view, tiff, main.get(EXIF_IFD), little) : new Map();

  const result = [...main, ...sub]
    .filter(([tag]) => TAGS[tag])
    .map(([tag, value]) => [TAGS[tag], value]);

  if (main.has(GPS_IFD)) {
    const gps = readIfd(view, tiff, main.get(GPS_IFD), little);
    const lat = toDegrees(gps.get(2), gps.get(1));
    const lon = toDegrees(gps.get(4), gps.get(3));
    if (lat !== null && lon !== null) result.push(['Coordenadas GPS', `${lat}, ${lon}`]);
  }
  return result;
}

export function initExif() {
  const input = $('#exif-input');
  const result = $('#exif-result');
  if (!input || !result) return;

  input.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    result.textContent = 'Analizando imagen...';
    result.style.color = 'var(--text-main)';

    try {
      const metadata = readExif(await file.arrayBuffer());
      if (!metadata.length) {
        result.textContent = 'No se encontraron metadatos EXIF (solo se analizan fotos JPEG).';
        result.style.color = 'var(--neon-gold)';
        return;
      }

      result.innerHTML = metadata
        .map(([key, value]) => `<strong>${escapeHTML(key)}:</strong> ${escapeHTML(String(value))}`)
        .join('<br>');
      result.style.color = 'var(--neon-green)';
      logHerramienta('Analizador EXIF', 'Analizar');
    } catch {
      result.textContent = 'No se pudo leer la imagen.';
      result.style.color = 'var(--danger)';
    }
  });
}
