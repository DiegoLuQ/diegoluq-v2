import { Router } from 'express';
import {
  listarPlanes,
  obtenerPlanPorId,
  actualizarPlan,
  PLANES_IDS_VALIDOS,
  POLITICA_HOSTING
} from '../db.js';
import { middlewareRequiereAdmin } from '../auth.js';
import { generarPdfAnalisisPlanes } from '../pdfPlanes.js';

const router = Router();

// GET público: devuelve los 7 planes comerciales (3 Web fijos + 4 B2B a cotizar) y política de hosting
router.get('/planes', async (_req, res) => {
  try {
    const planes = await listarPlanes();
    return res.json({
      ok: true,
      planes,
      politicaHosting: POLITICA_HOSTING
    });
  } catch (error) {
    console.error('Error listando planes:', error);
    return res.status(500).json({ ok: false, error: 'No se pudieron cargar los planes.' });
  }
});

// GET protegido: descarga un PDF de análisis con los planes Web, soluciones B2B y política de hosting
router.get('/planes/pdf', middlewareRequiereAdmin, async (_req, res) => {
  try {
    const planes = await listarPlanes();
    const pdfBuffer = await generarPdfAnalisisPlanes(planes);
    const fechaSlug = new Date().toISOString().slice(0, 10);
    const filename = `analisis-planes-diegoluque-${fechaSlug}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generando PDF de planes:', error);
    return res.status(500).json({ ok: false, error: 'No se pudo generar el PDF de análisis de planes.' });
  }
});

// PUT protegido: actualiza uno de los 7 planes fijos (IDs 1..3 Web, IDs 4..7 B2B A cotizar)
router.put('/planes/:id', middlewareRequiereAdmin, async (req, res) => {
  try {
    const numId = Number(req.params.id);
    if (!PLANES_IDS_VALIDOS.includes(numId)) {
      return res.status(400).json({
        ok: false,
        error: 'Solo existen 7 planes editables (ID 1..3 Web y 4..7 B2B).'
      });
    }

    const planActual = await obtenerPlanPorId(numId);
    if (!planActual) {
      return res.status(404).json({ ok: false, error: 'Plan no encontrado.' });
    }

    const {
      nombre,
      prefijoPrecio,
      precio,
      tieneDescuento,
      precioAnterior,
      etiquetaDescuento,
      subtituloBadge,
      badgeSuperior,
      estiloTarjeta,
      caracteristicas,
      textoBoton
    } = req.body;

    if (!nombre || !String(nombre).trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre del plan es obligatorio.' });
    }

    const esB2b = Boolean(planActual.esSoftware || numId >= 4);

    if (!esB2b) {
      if (precio === undefined || precio === '' || Number(precio) <= 0 || Number.isNaN(Number(precio))) {
        return res.status(400).json({ ok: false, error: 'Ingresa un precio válido mayor a 0 en CLP para planes Web.' });
      }
    }

    const listaCaracteristicas = Array.isArray(caracteristicas)
      ? caracteristicas.map((c) => String(c).trim()).filter(Boolean)
      : [];

    if (listaCaracteristicas.length === 0) {
      return res.status(400).json({ ok: false, error: 'El plan debe tener al menos una característica.' });
    }

    const actualizado = await actualizarPlan(numId, {
      nombre: String(nombre),
      prefijoPrecio: esB2b ? '' : (prefijoPrecio !== undefined ? String(prefijoPrecio) : planActual.prefijoPrecio),
      precio: esB2b ? 0 : Number(precio),
      tieneDescuento: esB2b ? false : Boolean(tieneDescuento),
      precioAnterior: esB2b ? null : (precioAnterior !== undefined ? precioAnterior : null),
      etiquetaDescuento: esB2b ? '' : (etiquetaDescuento !== undefined ? String(etiquetaDescuento) : ''),
      subtituloBadge: subtituloBadge !== undefined ? String(subtituloBadge) : planActual.subtituloBadge,
      badgeSuperior: badgeSuperior !== undefined ? String(badgeSuperior) : planActual.badgeSuperior,
      estiloTarjeta: estiloTarjeta || planActual.estiloTarjeta,
      caracteristicas: listaCaracteristicas,
      textoBoton: textoBoton !== undefined ? String(textoBoton) : planActual.textoBoton,
      esSoftware: esB2b
    });

    return res.json({
      ok: true,
      mensaje: `Plan "${actualizado.nombre}" actualizado correctamente.`,
      plan: actualizado
    });
  } catch (error) {
    console.error('Error actualizando plan:', error);
    return res.status(500).json({ ok: false, error: 'Error al actualizar el plan.' });
  }
});

export default router;
