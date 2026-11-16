import { Router } from 'express';
import { listarPlanes, obtenerPlanPorId, actualizarPlan } from '../db.js';
import { middlewareRequiereAdmin } from '../auth.js';

const router = Router();

// GET público: devuelve estrictamente los 3 planes comerciales
router.get('/planes', async (_req, res) => {
  try {
    const planes = await listarPlanes();
    return res.json({ ok: true, planes });
  } catch (error) {
    console.error('Error listando planes:', error);
    return res.status(500).json({ ok: false, error: 'No se pudieron cargar los planes.' });
  }
});

// PUT protegido: actualiza uno de los 3 planes fijos (id 1, 2 o 3)
router.put('/planes/:id', middlewareRequiereAdmin, async (req, res) => {
  try {
    const numId = Number(req.params.id);
    if (![1, 2, 3].includes(numId)) {
      return res.status(400).json({
        ok: false,
        error: 'Solo existen 3 planes editables (ID 1, 2 o 3). No se pueden agregar ni eliminar planes.'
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
      textoBoton,
      esSoftware
    } = req.body;

    if (!nombre || !String(nombre).trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre del plan es obligatorio.' });
    }

    if (precio === undefined || precio === '' || Number(precio) < 0 || Number.isNaN(Number(precio))) {
      return res.status(400).json({ ok: false, error: 'Ingresa un precio válido en CLP.' });
    }

    const listaCaracteristicas = Array.isArray(caracteristicas)
      ? caracteristicas.map((c) => String(c).trim()).filter(Boolean)
      : [];

    if (listaCaracteristicas.length === 0) {
      return res.status(400).json({ ok: false, error: 'El plan debe tener al menos una característica.' });
    }

    const actualizado = await actualizarPlan(numId, {
      nombre: String(nombre),
      prefijoPrecio: prefijoPrecio !== undefined ? String(prefijoPrecio) : planActual.prefijoPrecio,
      precio: Number(precio),
      tieneDescuento: Boolean(tieneDescuento),
      precioAnterior: precioAnterior !== undefined ? precioAnterior : null,
      etiquetaDescuento: etiquetaDescuento !== undefined ? String(etiquetaDescuento) : '',
      subtituloBadge: subtituloBadge !== undefined ? String(subtituloBadge) : '',
      badgeSuperior: badgeSuperior !== undefined ? String(badgeSuperior) : '',
      estiloTarjeta: estiloTarjeta || planActual.estiloTarjeta,
      caracteristicas: listaCaracteristicas,
      textoBoton: textoBoton !== undefined ? String(textoBoton) : planActual.textoBoton,
      esSoftware: esSoftware !== undefined ? Boolean(esSoftware) : planActual.esSoftware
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
