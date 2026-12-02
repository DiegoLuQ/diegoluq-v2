import { Router } from 'express';
import { middlewareRequiereAdmin } from '../auth.js';
import {
  listarClientes,
  obtenerClientePorId,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
  listarBitacoraCliente,
  agregarBitacoraCliente,
  eliminarBitacoraItem,
  registrarPagoCliente
} from '../db.js';
import {
  procesarImagenesPortafolioDetallado,
  procesarLogoProyectoDetallado,
  formatearPesoBytes
} from '../imagenes.js';

const router = Router();

function esImagenPermitida(file, permitirSvg = false) {
  const mime = String(file?.mimetype || '').toLowerCase();
  const nombre = String(file?.originalname || '').toLowerCase();
  const mimeRaster = /^image\/(jpeg|jpg|pjpeg|png|x-png|webp|avif|gif)$/i.test(mime);
  const extRaster = /\.(jpe?g|png|webp|avif|gif)$/i.test(nombre);
  if (permitirSvg) {
    return mimeRaster || extRaster || mime === 'image/svg+xml' || nombre.endsWith('.svg');
  }
  return mimeRaster || extRaster;
}

async function middlewareSubidaCliente(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }
  try {
    const multerModule = await import('multer');
    const multer = multerModule.default;
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024, files: 4 },
      fileFilter: (_req, file, cb) => {
        if (file.fieldname === 'logo') {
          return esImagenPermitida(file, true)
            ? cb(null, true)
            : cb(new Error('El logo debe ser una imagen válida (JPEG, PNG, WebP, AVIF o SVG).'));
        }
        return esImagenPermitida(file, false)
          ? cb(null, true)
          : cb(new Error('Solo se permiten imágenes JPEG, PNG, WebP, AVIF o GIF.'));
      }
    }).fields([
      { name: 'imagenes', maxCount: 3 },
      { name: 'logo', maxCount: 1 }
    ]);

    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ ok: false, error: err.message || 'Error al subir imágenes.' });
      }
      next();
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Error al inicializar carga de archivos.' });
  }
}

function parseJsonArraySeguro(raw, fallback = []) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function construirMensajeOptimizacion(baseTexto, fotosDet = [], logoDet = null) {
  const procesados = [...fotosDet];
  if (logoDet && logoDet.formatoFinal === 'WEBP') procesados.push(logoDet);
  if (procesados.length === 0) return baseTexto;
  const totalOrig = procesados.reduce((acc, x) => acc + (x.bytesOriginal || 0), 0);
  const totalWebp = procesados.reduce((acc, x) => acc + (x.bytesWebp || 0), 0);
  const ahorro = totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalWebp) / totalOrig) * 100)) : 0;
  return `${baseTexto} · ${procesados.length} imagen(es) WebP (${formatearPesoBytes(totalOrig)} → ${formatearPesoBytes(totalWebp)}, -${ahorro}%).`;
}

function calcularKpisClientes(clientes = []) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const en30Dias = new Date(hoy);
  en30Dias.setDate(en30Dias.getDate() + 30);

  let enProduccion = 0;
  let proximos30Dias = 0;
  let vencidos = 0;
  let renovacionAnualEstimada = 0;

  for (const c of clientes) {
    if (String(c.estadoWeb || '').toLowerCase().includes('producci')) {
      enProduccion += 1;
    }

    const freq = String(c.frecuenciaPago || '').toLowerCase();
    const monto = Number(c.precioRenovacionClp || 0);
    if (monto > 0 && !freq.includes('único') && !freq.includes('unico') && !freq.includes('sin')) {
      if (freq.includes('mensual')) renovacionAnualEstimada += monto * 12;
      else if (freq.includes('trimestral')) renovacionAnualEstimada += monto * 4;
      else if (freq.includes('semestral')) renovacionAnualEstimada += monto * 2;
      else renovacionAnualEstimada += monto;
    }

    if (c.fechaProximoPago) {
      const [y, m, d] = c.fechaProximoPago.split('-').map(Number);
      const fechaCobro = new Date(y, m - 1, d);
      if (fechaCobro < hoy) {
        vencidos += 1;
      } else if (fechaCobro <= en30Dias) {
        proximos30Dias += 1;
      }
    }
  }

  return {
    total: clientes.length,
    enProduccion,
    proximos30Dias,
    vencidos,
    renovacionAnualEstimada
  };
}

function esUrlPublicaSegura(rawUrl) {
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

router.get('/clientes', middlewareRequiereAdmin, async (_req, res) => {
  try {
    const clientes = await listarClientes();
    return res.json({
      ok: true,
      clientes,
      kpis: calcularKpisClientes(clientes)
    });
  } catch (err) {
    console.error('❌ Error al listar clientes:', err);
    return res.status(500).json({ ok: false, error: 'Error al obtener la cartera de clientes.' });
  }
});

router.post('/clientes', middlewareRequiereAdmin, middlewareSubidaCliente, async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.nombreCliente || !String(body.nombreCliente).trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre del cliente es obligatorio.' });
    }

    const archivosFotos = req.files?.imagenes || [];
    const archivoLogo = req.files?.logo?.[0] || null;

    const conservadas = parseJsonArraySeguro(body.imagenesConservadas, parseJsonArraySeguro(body.imagenes, []));
    const fotosDet = archivosFotos.length > 0 ? await procesarImagenesPortafolioDetallado(archivosFotos) : [];
    const nuevasUrls = fotosDet.map((f) => f.url);
    const imagenesFinal = [...conservadas, ...nuevasUrls].slice(0, 3);

    const logoDet = archivoLogo ? await procesarLogoProyectoDetallado(archivoLogo) : null;
    const logoFinal = logoDet ? logoDet.url : String(body.logoConservado || body.logo || '').trim();

    const cliente = await crearCliente({
      ...body,
      imagenes: imagenesFinal,
      logo: logoFinal
    });
    const mensaje = construirMensajeOptimizacion('Cliente registrado correctamente', fotosDet, logoDet);
    return res.status(201).json({ ok: true, cliente, mensaje });
  } catch (err) {
    console.error('❌ Error al crear cliente:', err);
    return res.status(500).json({ ok: false, error: 'Error al registrar el cliente.' });
  }
});

router.put('/clientes/:id', middlewareRequiereAdmin, middlewareSubidaCliente, async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.nombreCliente || !String(body.nombreCliente).trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre del cliente es obligatorio.' });
    }

    const existente = await obtenerClientePorId(req.params.id);
    if (!existente) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }

    const archivosFotos = req.files?.imagenes || [];
    const archivoLogo = req.files?.logo?.[0] || null;

    const hasConservadas = body.imagenesConservadas !== undefined || body.imagenes !== undefined;
    const conservadas = hasConservadas
      ? parseJsonArraySeguro(body.imagenesConservadas ?? body.imagenes, [])
      : existente.imagenes || [];
    const fotosDet = archivosFotos.length > 0 ? await procesarImagenesPortafolioDetallado(archivosFotos) : [];
    const imagenesFinal = [...conservadas, ...fotosDet.map((f) => f.url)].slice(0, 3);

    const logoDet = archivoLogo ? await procesarLogoProyectoDetallado(archivoLogo) : null;
    let logoFinal = existente.logo || '';
    if (logoDet) {
      logoFinal = logoDet.url;
    } else if (body.eliminarLogo === 'true' || body.eliminarLogo === true) {
      logoFinal = '';
    } else if (body.logoConservado !== undefined || body.logo !== undefined) {
      logoFinal = String(body.logoConservado ?? body.logo ?? '').trim();
    }

    const cliente = await actualizarCliente(req.params.id, {
      ...body,
      imagenes: imagenesFinal,
      logo: logoFinal
    });
    const mensaje = construirMensajeOptimizacion('Cliente actualizado correctamente', fotosDet, logoDet);
    return res.json({ ok: true, cliente, mensaje });
  } catch (err) {
    console.error('❌ Error al actualizar cliente:', err);
    return res.status(500).json({ ok: false, error: 'Error al actualizar el cliente.' });
  }
});

router.delete('/clientes/:id', middlewareRequiereAdmin, async (req, res) => {
  try {
    const eliminado = await eliminarCliente(req.params.id);
    if (!eliminado) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('❌ Error al eliminar cliente:', err);
    return res.status(500).json({ ok: false, error: 'Error al eliminar el cliente.' });
  }
});

router.get('/clientes/:id/bitacora', middlewareRequiereAdmin, async (req, res) => {
  try {
    const cliente = await obtenerClientePorId(req.params.id);
    if (!cliente) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }
    const bitacora = await listarBitacoraCliente(req.params.id);
    return res.json({ ok: true, cliente, bitacora });
  } catch (err) {
    console.error('❌ Error al listar bitácora:', err);
    return res.status(500).json({ ok: false, error: 'Error al cargar la bitácora.' });
  }
});

router.post('/clientes/:id/bitacora', middlewareRequiereAdmin, async (req, res) => {
  try {
    const cliente = await obtenerClientePorId(req.params.id);
    if (!cliente) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }
    const { tipo, detalle } = req.body || {};
    if (!detalle || !String(detalle).trim()) {
      return res.status(400).json({ ok: false, error: 'El detalle de la bitácora es obligatorio.' });
    }
    const entrada = await agregarBitacoraCliente(req.params.id, tipo, detalle);
    return res.status(201).json({ ok: true, entrada });
  } catch (err) {
    console.error('❌ Error al agregar entrada a bitácora:', err);
    return res.status(500).json({ ok: false, error: 'Error al guardar en la bitácora.' });
  }
});

router.delete('/clientes/:id/bitacora/:entryId', middlewareRequiereAdmin, async (req, res) => {
  try {
    const eliminado = await eliminarBitacoraItem(req.params.entryId);
    if (!eliminado) {
      return res.status(404).json({ ok: false, error: 'Registro de bitácora no encontrado.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('❌ Error al eliminar registro de bitácora:', err);
    return res.status(500).json({ ok: false, error: 'Error al eliminar el registro.' });
  }
});

router.post('/clientes/:id/pago', middlewareRequiereAdmin, async (req, res) => {
  try {
    const { montoClp, nota } = req.body || {};
    const cliente = await registrarPagoCliente(req.params.id, montoClp, nota);
    if (!cliente) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }
    return res.json({ ok: true, cliente });
  } catch (err) {
    console.error('❌ Error al registrar pago:', err);
    return res.status(500).json({ ok: false, error: 'Error al registrar el pago.' });
  }
});

router.post('/clientes/:id/verificar-web', middlewareRequiereAdmin, async (req, res) => {
  try {
    const cliente = await obtenerClientePorId(req.params.id);
    if (!cliente) {
      return res.status(404).json({ ok: false, error: 'Cliente no encontrado.' });
    }
    const urlSegura = esUrlPublicaSegura(cliente.sitioWeb);
    if (!urlSegura) {
      return res.status(400).json({ ok: false, error: 'El cliente no tiene una URL pública válida.' });
    }

    const inicio = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const resp = await fetch(urlSegura, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
      clearTimeout(timer);
      const tiempoMs = Date.now() - inicio;
      return res.json({
        ok: true,
        url: urlSegura,
        statusCode: resp.status,
        online: resp.status >= 200 && resp.status < 400,
        tiempoMs
      });
    } catch (fetchErr) {
      clearTimeout(timer);
      return res.json({
        ok: true,
        url: urlSegura,
        statusCode: 0,
        online: false,
        tiempoMs: Date.now() - inicio,
        detalle: fetchErr.name === 'AbortError' ? 'Tiempo de espera agotado (6s)' : fetchErr.message
      });
    }
  } catch (err) {
    console.error('❌ Error al verificar sitio web:', err);
    return res.status(500).json({ ok: false, error: 'Error al verificar el sitio web.' });
  }
});

export default router;
