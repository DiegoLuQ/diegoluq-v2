import { Router } from 'express';
import {
  listarProyectosPortafolio,
  obtenerProyectoPorId,
  crearProyectoPortafolio,
  actualizarProyectoPortafolio,
  eliminarProyectoPortafolio,
  listarLeadsContacto
} from '../db.js';
import { procesarImagenesPortafolio, eliminarImagenesDisco } from '../imagenes.js';
import {
  iniciarSesionAdmin,
  cerrarSesionAdmin,
  verificarSesionActiva,
  middlewareRequiereAdmin
} from '../auth.js';

const router = Router();

/**
 * Configura Multer en memoria de forma dinámica (hasta 3 archivos de imagen por petición)
 */
async function middlewareSubidaImagenes(req, res, next) {
  try {
    const multerModule = await import('multer');
    const multer = multerModule.default;

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 12 * 1024 * 1024, // Máx 12 MB por foto original antes de comprimir a WebP
        files: 3
      },
      fileFilter: (_req, file, cb) => {
        if (/^image\/(jpeg|jpg|png|webp|avif|gif)$/i.test(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('Solo se permiten archivos de imagen (JPG, PNG, WebP, AVIF).'));
        }
      }
    }).array('imagenes', 3);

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
   AUTENTICACIÓN DEL PANEL (/admin.html)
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

router.get('/admin/sesion', (req, res) => {
  const sesion = verificarSesionActiva(req);
  if (!sesion) {
    return res.status(401).json({ autenticado: false });
  }
  return res.json({ autenticado: true, usuario: sesion.usuario });
});

router.get('/admin/leads', middlewareRequiereAdmin, async (_req, res) => {
  const leads = await listarLeadsContacto();
  return res.json({ ok: true, leads });
});

/* ============================================================
   API PÚBLICA Y ADMINISTRABLE DE PORTAFOLIO
   ============================================================ */

// GET público: alimenta la sección #portafolio de index.html
router.get('/portafolio', async (_req, res) => {
  try {
    const proyectos = await listarProyectosPortafolio();
    return res.json({ ok: true, proyectos });
  } catch (error) {
    console.error('Error listando portafolio:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo cargar el portafolio.' });
  }
});

// POST protegido: Crear proyecto con hasta 3 imágenes optimizadas a WebP 4:3 (1200x900)
router.post(
  '/portafolio',
  middlewareRequiereAdmin,
  middlewareSubidaImagenes,
  async (req, res) => {
    try {
      const { titulo, categoria, descripcion, etiquetaVisual, enlace, planSugerido, orden } = req.body;

      if (!titulo || !titulo.trim() || !descripcion || !descripcion.trim()) {
        return res.status(400).json({ ok: false, error: 'El título y la descripción son obligatorios.' });
      }

      // Procesar imágenes subidas con Sharp -> WebP 4:3 (1200x900)
      const rutasWebp = await procesarImagenesPortafolio(req.files || []);

      const nuevo = await crearProyectoPortafolio({
        titulo: titulo.trim(),
        categoria: (categoria || 'Software a Medida').trim(),
        descripcion: descripcion.trim(),
        etiquetaVisual: (etiquetaVisual || 'Desarrollo a Medida').trim(),
        enlace: (enlace || '').trim(),
        planSugerido: (planSugerido || 'Software a Medida (Desde $250.000 CLP)').trim(),
        imagenes: rutasWebp,
        orden: Number(orden || 1)
      });

      return res.status(201).json({
        ok: true,
        mensaje: 'Proyecto creado y fotografías optimizadas a WebP (4:3).',
        proyecto: nuevo
      });
    } catch (error) {
      console.error('Error creando proyecto:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Error al guardar el proyecto.' });
    }
  }
);

// PUT protegido: Editar proyecto y conservar/agregar/reemplazar imágenes (máx 3 en WebP 4:3)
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
        imagenesConservadas
      } = req.body;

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

      // Procesar nuevas imágenes subidas (solo hasta completar el máximo total de 3)
      const cupoDisponible = Math.max(0, 3 - listaConservadas.length);
      const archivosNuevos = (req.files || []).slice(0, cupoDisponible);
      const nuevasRutasWebp = await procesarImagenesPortafolio(archivosNuevos);

      const imagenesFinales = [...listaConservadas, ...nuevasRutasWebp].slice(0, 3);

      const actualizado = await actualizarProyectoPortafolio(req.params.id, {
        titulo: (titulo || proyectoActual.titulo).trim(),
        categoria: (categoria || proyectoActual.categoria).trim(),
        descripcion: (descripcion || proyectoActual.descripcion).trim(),
        etiquetaVisual: (etiquetaVisual || proyectoActual.etiquetaVisual).trim(),
        enlace: enlace !== undefined ? enlace.trim() : proyectoActual.enlace,
        planSugerido: (planSugerido || proyectoActual.planSugerido).trim(),
        imagenes: imagenesFinales,
        orden: orden !== undefined ? Number(orden) : proyectoActual.orden
      });

      return res.json({
        ok: true,
        mensaje: 'Proyecto actualizado correctamente.',
        proyecto: actualizado
      });
    } catch (error) {
      console.error('Error actualizando proyecto:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Error al actualizar el proyecto.' });
    }
  }
);

// DELETE protegido: Eliminar proyecto y limpiar sus imágenes WebP del servidor
router.delete('/portafolio/:id', middlewareRequiereAdmin, async (req, res) => {
  try {
    const proyecto = await obtenerProyectoPorId(req.params.id);
    if (!proyecto) {
      return res.status(404).json({ ok: false, error: 'Proyecto no encontrado.' });
    }

    if (proyecto.imagenes && proyecto.imagenes.length > 0) {
      await eliminarImagenesDisco(proyecto.imagenes);
    }

    await eliminarProyectoPortafolio(req.params.id);
    return res.json({ ok: true, mensaje: 'Proyecto e imágenes eliminados correctamente.' });
  } catch (error) {
    console.error('Error eliminando proyecto:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo eliminar el proyecto.' });
  }
});

export default router;

