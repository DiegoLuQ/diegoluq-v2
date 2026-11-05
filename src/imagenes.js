import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_PORTAFOLIO_DIR = path.join(__dirname, '..', 'uploads', 'portafolio');

/**
 * Procesa hasta 3 imágenes subidas en memoria:
 * - Recorta y redimensiona a proporción exacta 4:3 (1200x900 px) con ajuste inteligente 'cover'
 * - Convierte a formato .webp
 * - Comprime con calidad 82% (esfuerzo 6) para máxima nitidez y mínimo peso en KB
 */
export async function procesarImagenesPortafolio(files = []) {
  if (!files || files.length === 0) return [];

  await fs.mkdir(UPLOADS_PORTAFOLIO_DIR, { recursive: true });

  const sharpModule = await import('sharp');
  const sharp = sharpModule.default;

  const rutasGuardadas = [];
  const archivosLimitados = files.slice(0, 3); // Máximo 3 imágenes por proyecto

  for (let i = 0; i < archivosLimitados.length; i++) {
    const file = archivosLimitados[i];
    const nombreUnico = `proy_${Date.now()}_${i + 1}_${Math.random().toString(36).substring(2, 7)}.webp`;
    const rutaDestino = path.join(UPLOADS_PORTAFOLIO_DIR, nombreUnico);

    await sharp(file.buffer)
      .rotate() // Respeta orientación EXIF original
      .resize(1200, 900, {
        fit: 'cover',
        position: 'attention' // Enfoca la zona con mayor detalle visual al encuadrar en 4:3
      })
      .webp({
        quality: 82,
        effort: 6
      })
      .toFile(rutaDestino);

    rutasGuardadas.push(`/uploads/portafolio/${nombreUnico}`);
  }

  return rutasGuardadas;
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
      await fs.unlink(rutaAbsoluta);
    } catch {
      // Ignorar si el archivo ya no existe en disco
    }
  }
}

