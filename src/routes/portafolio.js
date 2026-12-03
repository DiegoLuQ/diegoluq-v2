import { Router } from 'express';
import {
  listarProyectosPortafolio,
  obtenerProyectoPorId,
  crearProyectoPortafolio,
  actualizarProyectoPortafolio,
  actualizarDestacadoHeroProyecto,
  eliminarProyectoPortafolio,
  listarLeadsContacto,
  obtenerEstadoMysql,
  HERO_MIN_PROYECTOS,
  HERO_MAX_PROYECTOS
} from '../db.js';
import {
  procesarImagenesPortafolioDetallado,
  procesarLogoProyectoDetallado,
  formatearPesoBytes,
  eliminarImagenesDisco
} from '../imagenes.js';
import {
  iniciarSesionAdmin,
  cerrarSesionAdmin,
  verificarSesionActiva,
  middlewareRequiereAdmin
} from '../auth.js';

const router = Router();

function parseBoolean(val, fallback = false) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  const s = String(val).trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'yes' || s === 'on';
}

function esImagenPermitida(file, permitirSvg = false) {
  const mime = String(file?.mimetype || '').toLowerCase();
  const nombre = String(file?.originalname || '').toLowerCase();

  const mimeRaster = /^image\/(jpeg|jpg|pjpeg|png|x-png|webp|avif|gif)$/i.test(mime);
  const extRaster = /\.(jpe?g|png|webp|avif|gif)$/i.test(nombre);

  if (permitirSvg) {
    const esSvg = mime === 'image/svg+xml' || nombre.endsWith('.svg');
    return mimeRaster || extRaster || esSvg;
  }

  return mimeRaster || extRaster;
}

function construirMensajeOptimizacion(baseTexto, fotosDet = [], logoDet = null) {
  const procesados = [...fotosDet];
  if (logoDet && logoDet.formatoFinal === 'WEBP') {
    procesados.push(logoDet);
  }
  if (procesados.length === 0) return baseTexto;

  const totalOrig = procesados.reduce((acc, x) => acc + (x.bytesOriginal || 0), 0);
  const totalWebp = procesados.reduce((acc, x) => acc + (x.bytesWebp || 0), 0);
  const ahorro = totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalWebp) / totalOrig) * 100)) : 0;

  return `${baseTexto} · ${procesados.length} imagen(es) convertida(s) a WebP (${formatearPesoBytes(totalOrig)} → ${formatearPesoBytes(totalWebp)}, -${ahorro}%).`;
}

/**
 * Configura Multer en memoria de forma dinámica:
 * - imagenes: hasta 3 fotos del proyecto (JPEG, JPG, PNG, WebP, AVIF, GIF → optimizadas a WebP 4:3)
 * - logo: 1 logo del proyecto (JPEG, JPG, PNG, WebP, AVIF, GIF → WebP 160x160, o SVG sanitizado)
 */
async function middlewareSubidaImagenes(req, res, next) {
  try {
    const multerModule = await import('multer');
    const multer = multerModule.default;

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 15 * 1024 * 1024, // Máx 15 MB por archivo original antes de optimizar a WebP
        files: 4
      },
      fileFilter: (_req, file, cb) => {
        if (file.fieldname === 'logo') {
          if (esImagenPermitida(file, true)) {
            return cb(null, true);
          }
          return cb(new Error('El logo debe ser una imagen válida (JPEG, JPG, PNG, WebP, AVIF o SVG).'));
        }
        if (esImagenPermitida(file, false)) {
          cb(null, true);
        } else {
          cb(new Error('Solo se permiten imágenes en formato JPEG, JPG, PNG, WebP, AVIF o GIF.'));
        }
      }
    }).fields([
      { name: 'imagenes', maxCount: 3 },
      { name: 'logo', maxCount: 1 }
    ]);

    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ ok: false, error: err.message || 'Error al procesar las imágenes.' });
      }
      next();
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: 'Falta instalar dependencias de procesamiento de imágenes (`npm install`).'
    });
  }
}

/* ============================================================
   AUTENTICACIÓN DEL PANEL (/admin)
   ============================================================ */
router.post('/admin/login', (req, res) => {
  const { usuario, password } = req.body;
  const userEsperado = (process.env.ADMIN_USER || 'diego').trim();
  const passEsperado = (process.env.ADMIN_PASSWORD || 'admin1234').trim();

  if (
    String(usuario || '').trim() === userEsperado &&
    String(password || '').trim() === passEsperado
  ) {
    iniciarSesionAdmin(res, userEsperado);
    return res.json({ ok: true, usuario: userEsperado });
  }

  return res.status(401).json({ ok: false, error: 'Usuario o contraseña incorrectos.' });
});

router.post('/admin/logout', (req, res) => {
  cerrarSesionAdmin(req, res);
  return res.json({ ok: true });
});

function parseRecortesImagenes(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

router.get('/admin/sesion', async (req, res) => {
  const sesion = verificarSesionActiva(req);
  if (!sesion) {
    return res.status(401).json({ autenticado: false });
  }
  const mysql = await obtenerEstadoMysql();
  return res.json({ autenticado: true, usuario: sesion.usuario, exp: sesion.exp, mysql });
});

router.get('/admin/leads', middlewareRequiereAdmin, async (_req, res) => {
  const leads = await listarLeadsContacto();
  return res.json({ ok: true, leads });
});

/* ============================================================
   API PÚBLICA Y ADMINISTRABLE DE PORTAFOLIO
   ============================================================ */

// GET público: alimenta la sección #portafolio y la barra inferior del Hero en index.html
router.get('/portafolio', async (_req, res) => {
  try {
    const proyectos = await listarProyectosPortafolio();
    const heroActivos = proyectos.filter((p) => p.destacadoHero).length;
    return res.json({
      ok: true,
      proyectos,
      heroConfig: {
        min: HERO_MIN_PROYECTOS,
        max: HERO_MAX_PROYECTOS,
        activos: heroActivos
      }
    });
  } catch (error) {
    console.error('Error listando portafolio:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo cargar el portafolio.' });
  }
});

// POST protegido: Crear proyecto con hasta 3 imágenes WebP 4:3 y logo opcional
router.post(
  '/portafolio',
  middlewareRequiereAdmin,
  middlewareSubidaImagenes,
  async (req, res) => {
    try {
      const {
        titulo,
        categoria,
        descripcion,
        etiquetaVisual,
        enlace,
        planSugerido,
        orden,
        destacadoHero
      } = req.body;

      if (!titulo || !titulo.trim() || !descripcion || !descripcion.trim()) {
        return res.status(400).json({ ok: false, error: 'El título y la descripción son obligatorios.' });
      }

      const proyectosExistentes = await listarProyectosPortafolio();
      const heroActivosActuales = proyectosExistentes.filter((p) => p.destacadoHero).length;
      const activarEnHero = parseBoolean(destacadoHero, false);

      if (activarEnHero && heroActivosActuales >= HERO_MAX_PROYECTOS) {
        return res.status(400).json({
          ok: false,
          error: `Máximo ${HERO_MAX_PROYECTOS} proyectos pueden mostrarse en la barra del Hero. Desactiva uno antes de activar este.`
        });
      }

      const archivosImagenes = req.files?.imagenes || [];
      const archivoLogo = req.files?.logo?.[0] || null;
      const recortesImagenes = parseRecortesImagenes(req.body.recortesImagenes);

      // Procesar y optimizar imágenes (JPEG/JPG/PNG/etc.) con Sharp -> WebP 4:3 (1200x900) respetando el encuadre elegido
      const fotosDetalladas = await procesarImagenesPortafolioDetallado(archivosImagenes, recortesImagenes);
      const rutasWebp = fotosDetalladas.map((d) => d.url);
      const logoDetallado = archivoLogo ? await procesarLogoProyectoDetallado(archivoLogo) : null;
      const rutaLogo = logoDetallado ? logoDetallado.url : '';

      const nuevo = await crearProyectoPortafolio({
        titulo: titulo.trim(),
        categoria: (categoria || 'Software a Medida').trim(),
        descripcion: descripcion.trim(),
        etiquetaVisual: (etiquetaVisual || 'Desarrollo a Medida').trim(),
        enlace: (enlace || '').trim(),
        planSugerido: (planSugerido || 'Software a Medida (Desde $250.000 CLP)').trim(),
        imagenes: rutasWebp,
        logo: rutaLogo,
        orden: Number(orden || 1),
        destacadoHero: activarEnHero
      });

      return res.status(201).json({
        ok: true,
        mensaje: construirMensajeOptimizacion('Proyecto creado correctamente', fotosDetalladas, logoDetallado),
        optimizacion: {
          imagenes: fotosDetalladas,
          logo: logoDetallado
        },
        proyecto: nuevo
      });
    } catch (error) {
      console.error('Error creando proyecto:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Error al guardar el proyecto.' });
    }
  }
);

// PUT protegido: Editar proyecto, logo, estado Hero y conservar/agregar/reemplazar imágenes (máx 3 WebP 4:3)
router.put(
  '/portafolio/:id',
  middlewareRequiereAdmin,
  middlewareSubidaImagenes,
  async (req, res) => {
    try {
      const proyectoActual = await obtenerProyectoPorId(req.params.id);
      if (!proyectoActual) {
        return res.status(404).json({ ok: false, error: 'Proyecto no encontrado.' });
      }

      const {
        titulo,
        categoria,
        descripcion,
        etiquetaVisual,
        enlace,
        planSugerido,
        orden,
        imagenesConservadas,
        destacadoHero,
        eliminarLogo
      } = req.body;

      // Validar regla mín. 3 / máx. 5 para la barra del Hero si cambia el estado
      const nuevoDestacadoHero =
        destacadoHero !== undefined
          ? parseBoolean(destacadoHero, proyectoActual.destacadoHero)
          : proyectoActual.destacadoHero;

      if (nuevoDestacadoHero !== proyectoActual.destacadoHero) {
        const todos = await listarProyectosPortafolio();
        const heroActivos = todos.filter((p) => p.destacadoHero).length;

        if (nuevoDestacadoHero && heroActivos >= HERO_MAX_PROYECTOS) {
          return res.status(400).json({
            ok: false,
            error: `Máximo ${HERO_MAX_PROYECTOS} proyectos activos en la barra del Hero. Desactiva otro primero.`
          });
        }

        if (!nuevoDestacadoHero && todos.length >= HERO_MIN_PROYECTOS && heroActivos <= HERO_MIN_PROYECTOS) {
          return res.status(400).json({
            ok: false,
            error: `Deben mantenerse al menos ${HERO_MIN_PROYECTOS} proyectos activos en la barra del Hero.`
          });
        }
      }

      // Imágenes que el usuario decidió mantener en el editor
      let listaConservadas = proyectoActual.imagenes || [];
      if (imagenesConservadas !== undefined) {
        try {
          listaConservadas = JSON.parse(imagenesConservadas);
          if (!Array.isArray(listaConservadas)) listaConservadas = [];
        } catch {
          listaConservadas = [];
        }
      }

      // Borrar del disco las imágenes que fueron descartadas por el usuario
      const descartadas = (proyectoActual.imagenes || []).filter((img) => !listaConservadas.includes(img));
      if (descartadas.length > 0) {
        await eliminarImagenesDisco(descartadas);
      }

      // Procesar nuevas imágenes subidas (solo hasta completar el máximo total de 3) -> WebP 4:3 respetando encuadre
      const archivosImagenes = req.files?.imagenes || [];
      const cupoDisponible = Math.max(0, 3 - listaConservadas.length);
      const archivosNuevos = archivosImagenes.slice(0, cupoDisponible);
      const recortesImagenes = parseRecortesImagenes(req.body.recortesImagenes).slice(0, cupoDisponible);
      const fotosDetalladas = await procesarImagenesPortafolioDetallado(archivosNuevos, recortesImagenes);
      const nuevasRutasWebp = fotosDetalladas.map((d) => d.url);
      const imagenesFinales = [...listaConservadas, ...nuevasRutasWebp].slice(0, 3);

      // Gestión del logo del proyecto (JPEG/JPG/PNG -> WebP 160x160, SVG -> SVG)
      const archivoLogo = req.files?.logo?.[0] || null;
      const quitarLogo = parseBoolean(eliminarLogo, false);
      let logoFinal = proyectoActual.logo || '';
      let logoDetallado = null;

      if (archivoLogo) {
        logoDetallado = await procesarLogoProyectoDetallado(archivoLogo);
        const nuevoLogoRuta = logoDetallado ? logoDetallado.url : '';
        if (proyectoActual.logo) {
          await eliminarImagenesDisco([proyectoActual.logo]);
        }
        logoFinal = nuevoLogoRuta;
      } else if (quitarLogo) {
        if (proyectoActual.logo) {
          await eliminarImagenesDisco([proyectoActual.logo]);
        }
        logoFinal = '';
      }

      const actualizado = await actualizarProyectoPortafolio(req.params.id, {
        titulo: (titulo || proyectoActual.titulo).trim(),
        categoria: (categoria || proyectoActual.categoria).trim(),
        descripcion: (descripcion || proyectoActual.descripcion).trim(),
        etiquetaVisual: (etiquetaVisual || proyectoActual.etiquetaVisual).trim(),
        enlace: enlace !== undefined ? enlace.trim() : proyectoActual.enlace,
        planSugerido: (planSugerido || proyectoActual.planSugerido).trim(),
        imagenes: imagenesFinales,
        logo: logoFinal,
        orden: orden !== undefined ? Number(orden) : proyectoActual.orden,
        destacadoHero: nuevoDestacadoHero
      });

      return res.json({
        ok: true,
        mensaje: construirMensajeOptimizacion('Proyecto actualizado', fotosDetalladas, logoDetallado),
        optimizacion: {
          imagenes: fotosDetalladas,
          logo: logoDetallado
        },
        proyecto: actualizado
      });
    } catch (error) {
      console.error('Error actualizando proyecto:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Error al actualizar el proyecto.' });
    }
  }
);

// PATCH protegido: Activar / desactivar rápidamente un proyecto en la barra inferior del Hero (mín. 3, máx. 5)
router.patch('/portafolio/:id/hero', middlewareRequiereAdmin, async (req, res) => {
  try {
    const proyectoActual = await obtenerProyectoPorId(req.params.id);
    if (!proyectoActual) {
      return res.status(404).json({ ok: false, error: 'Proyecto no encontrado.' });
    }

    const nuevoEstado = parseBoolean(req.body?.destacadoHero, !proyectoActual.destacadoHero);

    if (nuevoEstado !== proyectoActual.destacadoHero) {
      const todos = await listarProyectosPortafolio();
      const heroActivos = todos.filter((p) => p.destacadoHero).length;

      if (nuevoEstado && heroActivos >= HERO_MAX_PROYECTOS) {
        return res.status(400).json({
          ok: false,
          error: `Máximo ${HERO_MAX_PROYECTOS} proyectos pueden estar activos en la barra del Hero. Desactiva otro primero.`
        });
      }

      if (!nuevoEstado && todos.length >= HERO_MIN_PROYECTOS && heroActivos <= HERO_MIN_PROYECTOS) {
        return res.status(400).json({
          ok: false,
          error: `Deben mantenerse al menos ${HERO_MIN_PROYECTOS} proyectos activos en la barra del Hero.`
        });
      }
    }

    const actualizado = await actualizarDestacadoHeroProyecto(req.params.id, nuevoEstado);
    const todosDespues = await listarProyectosPortafolio();
    const heroActivosDespues = todosDespues.filter((p) => p.destacadoHero).length;

    return res.json({
      ok: true,
      proyecto: actualizado,
      heroActivos: heroActivosDespues,
      mensaje: nuevoEstado
        ? `"${actualizado.titulo}" activado en la barra del Hero (${heroActivosDespues}/${HERO_MAX_PROYECTOS}).`
        : `"${actualizado.titulo}" quitado de la barra del Hero (${heroActivosDespues}/${HERO_MAX_PROYECTOS}).`
    });
  } catch (error) {
    console.error('Error actualizando estado Hero del proyecto:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo actualizar el estado en la barra Hero.' });
  }
});

// DELETE protegido: Eliminar proyecto y limpiar sus imágenes WebP y logo subido del servidor
router.delete('/portafolio/:id', middlewareRequiereAdmin, async (req, res) => {
  try {
    const proyecto = await obtenerProyectoPorId(req.params.id);
    if (!proyecto) {
      return res.status(404).json({ ok: false, error: 'Proyecto no encontrado.' });
    }

    const archivosABorrar = [];
    if (Array.isArray(proyecto.imagenes) && proyecto.imagenes.length > 0) {
      archivosABorrar.push(...proyecto.imagenes);
    }
    if (proyecto.logo) {
      archivosABorrar.push(proyecto.logo);
    }
    if (archivosABorrar.length > 0) {
      await eliminarImagenesDisco(archivosABorrar);
    }

    await eliminarProyectoPortafolio(req.params.id);
    return res.json({ ok: true, mensaje: 'Proyecto e imágenes eliminados correctamente.' });
  } catch (error) {
    console.error('Error eliminando proyecto:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo eliminar el proyecto.' });
  }
});

export default router;
