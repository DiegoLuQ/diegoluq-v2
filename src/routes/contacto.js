import { Router } from 'express';
import { guardarLeadContacto } from '../db.js';
import { enviarCorreoLead } from '../correo.js';

const router = Router();

router.post('/contacto', async (req, res) => {
  try {
    const { nombre, empresa, email, telefono, servicio, presupuesto, mensaje, website } = req.body;

    // Protección anti-spam honeypot: si el campo oculto trae contenido, responder OK sin procesar
    if (website && String(website).trim() !== '') {
      return res.status(200).json({
        ok: true,
        mensaje: '¡Gracias por comunicarte conmigo! He recibido tu solicitud.'
      });
    }

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre es obligatorio.' });
    }

    if (!email || !email.trim() || !email.includes('@')) {
      return res.status(400).json({ ok: false, error: 'Por favor ingrese un correo electrónico válido.' });
    }

    if (!mensaje || !mensaje.trim()) {
      return res.status(400).json({ ok: false, error: 'Por favor describa brevemente su necesidad o proyecto.' });
    }

    const ipRaw = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'desconocida';
    const ip = Array.isArray(ipRaw) ? ipRaw[0] : String(ipRaw).split(',')[0].trim();
    const userAgent = req.headers['user-agent'] || '';

    const nuevoContacto = {
      fecha: new Date().toISOString(),
      nombre: nombre.trim().substring(0, 150),
      empresa: empresa && empresa.trim() ? empresa.trim().substring(0, 150) : 'No especificada',
      email: email.trim().substring(0, 150),
      telefono: telefono && telefono.trim() ? telefono.trim().substring(0, 50) : 'No especificado',
      servicio: servicio ? String(servicio).trim().substring(0, 120) : 'Otro',
      presupuesto: presupuesto && String(presupuesto).trim() ? String(presupuesto).trim().substring(0, 100) : 'No especificado',
      mensaje: mensaje.trim().substring(0, 5000),
      ip,
      userAgent
    };

    const resultadoGuardado = await guardarLeadContacto(nuevoContacto);
    const resultadoCorreo = await enviarCorreoLead(nuevoContacto, resultadoGuardado.id);

    console.log(
      `📩 [Nuevo Lead #${resultadoGuardado.id} | BD: ${resultadoGuardado.almacenamiento.toUpperCase()} | Correo: ${resultadoCorreo.enviado ? 'ENVIADO' : 'PENDIENTE'}]:`,
      {
        nombre: nuevoContacto.nombre,
        empresa: nuevoContacto.empresa,
        email: nuevoContacto.email,
        telefono: nuevoContacto.telefono,
        servicio: nuevoContacto.servicio,
        presupuesto: nuevoContacto.presupuesto
      }
    );

    return res.status(200).json({
      ok: true,
      mensaje: '¡Gracias por comunicarte conmigo! He recibido tu solicitud y te responderé a la brevedad.',
      datos: {
        id: resultadoGuardado.id,
        nombre: nuevoContacto.nombre,
        servicio: nuevoContacto.servicio
      }
    });
  } catch (error) {
    console.error('Error procesando contacto:', error);
    return res.status(500).json({ ok: false, error: 'Ocurrió un error en el servidor. Por favor escríbeme directamente por WhatsApp.' });
  }
});

export default router;
