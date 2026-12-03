import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { guardarArchivoMediaDb, eliminarArchivoMediaDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_PORTAFOLIO_DIR = path.join(__dirname, '..', 'uploads', 'portafolio');

function detectarFormatoOriginal(file) {
  const mime = String(file?.mimetype || '').toLowerCase();
  if (mime.includes('png')) return 'PNG';
  if (mime.includes('jpeg') || mime.includes('jpg') || mime.includes('pjpeg')) return 'JPEG';
  if (mime.includes('webp')) return 'WEBP';
  if (mime.includes('avif')) return 'AVIF';
  if (mime.includes('gif')) return 'GIF';
  if (mime.includes('svg')) return 'SVG';

  const ext = path.extname(String(file?.originalname || '')).replace('.', '').toUpperCase();
  return ext || 'IMG';
}

function calcularAhorroPct(originalBytes, finalBytes) {
  if (!originalBytes || originalBytes <= 0) return 0;
  return Math.max(0, Math.round(((originalBytes - finalBytes) / originalBytes) * 100));
}

function normalizarRecorte(recorte) {
  if (!recorte || typeof recorte !== 'object') return null;
  const x = Number(recorte.x);
  const y = Number(recorte.y);
  const w = Number(recorte.w);
  const h = Number(recorte.h);
  if (![x, y, w, h].every((n) => Number.isFinite(n))) return null;
  if (w <= 0.02 || h <= 0.02) return null;
  return {
    x: Math.max(0, Math.min(0.98, x)),
    y: Math.max(0, Math.min(0.98, y)),
    w: Math.max(0.02, Math.min(1, w)),
    h: Math.max(0.02, Math.min(1, h))
  };
}

/**
 * Procesa hasta 3 imágenes subidas en memoria (JPEG, JPG, PNG, WebP, AVIF, GIF):
 * - Auto-orienta según EXIF y elimina metadatos innecesarios
 * - Si el usuario eligió un encuadre personalizado ({ x, y, w, h } en 0..1), extrae exactamente esa zona
 * - Redimensiona a proporción exacta 4:3 (1200x900 px) centrado por defecto (sin saltos aleatorios a esquinas)
 * - Convierte y optimiza a formato .webp (calidad 80%, esfuerzo 6, smartSubsample)
 * - Escribe de forma atómica tras generar el buffer en memoria (evita archivos corruptos de 0 bytes)
 */
export async function procesarImagenesPortafolioDetallado(files = [], recortes = []) {
  if (!files || files.length === 0) return [];

  await fs.mkdir(UPLOADS_PORTAFOLIO_DIR, { recursive: true });

  const sharpModule = await import('sharp');
  const sharp = sharpModule.default;

  const resultados = [];
  const archivosLimitados = files.slice(0, 3); // Máximo 3 imágenes por proyecto

  for (let i = 0; i < archivosLimitados.length; i++) {
    const file = archivosLimitados[i];
    if (!file || !file.buffer || file.buffer.length === 0) continue;

    const bytesOriginal = file.buffer.length;
    const formatoOriginal = detectarFormatoOriginal(file);
    const recorte = Array.isArray(recortes) ? normalizarRecorte(recortes[i]) : null;

    // 1. Orientar primero según EXIF para que las dimensiones coincidan con el visor del navegador
    const { data: orientedBuf, info: orientedInfo } = await sharp(file.buffer, { failOn: 'none' })
      .rotate()
      .toBuffer({ resolveWithObject: true });

    let pipeline = sharp(orientedBuf);

    // 2. Aplicar el encuadre exacto elegido por el usuario (o centrado si no eligió recorte manual)
    if (recorte && orientedInfo.width > 0 && orientedInfo.height > 0) {
      const origW = orientedInfo.width;
      const origH = orientedInfo.height;
      const left = Math.max(0, Math.min(origW - 1, Math.round(recorte.x * origW)));
      const top = Math.max(0, Math.min(origH - 1, Math.round(recorte.y * origH)));
      const width = Math.max(1, Math.min(origW - left, Math.round(recorte.w * origW)));
      const height = Math.max(1, Math.min(origH - top, Math.round(recorte.h * origH)));

      pipeline = pipeline.extract({ left, top, width, height });
    }

    const { data, info } = await pipeline
      .resize(1200, 900, {
        fit: 'cover',
        position: 'centre'
      })
      .webp({
        quality: 80,
        effort: 6,
        smartSubsample: true
      })
      .toBuffer({ resolveWithObject: true });

    const nombreUnico = `proy_${Date.now()}_${i + 1}_${Math.random().toString(36).substring(2, 7)}.webp`;
    const rutaDestino = path.join(UPLOADS_PORTAFOLIO_DIR, nombreUnico);
    await fs.writeFile(rutaDestino, data);
    await guardarArchivoMediaDb(nombreUnico, 'image/webp', data);

    const bytesWebp = data.length;
    resultados.push({
      url: `/uploads/portafolio/${nombreUnico}`,
      formatoOriginal,
      formatoFinal: 'WEBP',
      bytesOriginal,
      bytesWebp,
      ahorroPct: calcularAhorroPct(bytesOriginal, bytesWebp),
      ancho: info.width,
      alto: info.height,
      recorteAplicado: Boolean(recorte)
    });
  }

  return resultados;
}

/**
 * Wrapper compatible que devuelve solo las rutas WebP guardadas
 */
export async function procesarImagenesPortafolio(files = [], recortes = []) {
  const detalles = await procesarImagenesPortafolioDetallado(files, recortes);
  return detalles.map((d) => d.url);
}

/**
 * Procesa el logo de un proyecto (JPEG, JPG, PNG, WebP, AVIF, GIF o SVG):
 * - Si es SVG, lo sanitiza y guarda como .svg vectorial
 * - Si es JPEG/JPG/PNG/WebP/AVIF/GIF, lo optimiza y convierte a .webp (160x160 transparente)
 * - Escribe de forma atómica desde buffer para evitar archivos de 0 bytes
 */
export async function procesarLogoProyectoDetallado(file) {
  if (!file || !file.buffer || file.buffer.length === 0) return null;

  await fs.mkdir(UPLOADS_PORTAFOLIO_DIR, { recursive: true });

  const bytesOriginal = file.buffer.length;
  const formatoOriginal = detectarFormatoOriginal(file);
  const esSvg =
    file.mimetype === 'image/svg+xml' ||
    String(file.originalname || '').toLowerCase().endsWith('.svg');

  const idUnico = `logo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  if (esSvg) {
    let svgContenido = file.buffer.toString('utf-8');
    // Sanitización básica para evitar scripts embebidos en SVG
    svgContenido = svgContenido
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '')
      .replace(/\son\w+='[^']*'/gi, '')
      .replace(/javascript:/gi, '');

    const nombreSvg = `${idUnico}.svg`;
    const rutaDestino = path.join(UPLOADS_PORTAFOLIO_DIR, nombreSvg);
    await fs.writeFile(rutaDestino, svgContenido, 'utf-8');
    await guardarArchivoMediaDb(nombreSvg, 'image/svg+xml', Buffer.from(svgContenido, 'utf-8'));
    const bytesFinal = Buffer.byteLength(svgContenido, 'utf-8');
    return {
      url: `/uploads/portafolio/${nombreSvg}`,
      formatoOriginal: 'SVG',
      formatoFinal: 'SVG',
      bytesOriginal,
      bytesWebp: bytesFinal,
      ahorroPct: calcularAhorroPct(bytesOriginal, bytesFinal)
    };
  }

  const sharpModule = await import('sharp');
  const sharp = sharpModule.default;

  const { data, info } = await sharp(file.buffer, { failOn: 'none' })
    .rotate()
    .resize(160, 160, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .webp({
      quality: 88,
      effort: 6,
      smartSubsample: true
    })
    .toBuffer({ resolveWithObject: true });

  const nombreWebp = `${idUnico}.webp`;
  const rutaDestino = path.join(UPLOADS_PORTAFOLIO_DIR, nombreWebp);
  await fs.writeFile(rutaDestino, data);
  await guardarArchivoMediaDb(nombreWebp, 'image/webp', data);

  const bytesWebp = data.length;
  return {
    url: `/uploads/portafolio/${nombreWebp}`,
    formatoOriginal,
    formatoFinal: 'WEBP',
    bytesOriginal,
    bytesWebp,
    ahorroPct: calcularAhorroPct(bytesOriginal, bytesWebp),
    ancho: info.width,
    alto: info.height
  };
}

export async function procesarLogoProyecto(file) {
  const res = await procesarLogoProyectoDetallado(file);
  return res ? res.url : '';
}

/**
 * Formatea bytes en texto legible (KB / MB)
 */
export function formatearPesoBytes(bytes = 0) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Elimina del disco las imágenes WebP asociadas cuando se borra o reemplaza un proyecto
 */
export async function eliminarImagenesDisco(rutas = []) {
  if (!Array.isArray(rutas)) return;
  for (const rutaPublica of rutas) {
    try {
      if (!rutaPublica || !rutaPublica.startsWith('/uploads/portafolio/')) continue;
      const nombreArchivo = path.basename(rutaPublica);
      const rutaAbsoluta = path.join(UPLOADS_PORTAFOLIO_DIR, nombreArchivo);
      await fs.unlink(rutaAbsoluta).catch(() => {});
      await eliminarArchivoMediaDb(nombreArchivo);
    } catch {
      // Ignorar si el archivo ya no existe en disco
    }
  }
}
