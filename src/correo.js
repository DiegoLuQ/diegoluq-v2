import dotenv from 'dotenv';

dotenv.config();

let transporter = null;

/**
 * Inicializa el transporte SMTP de Gmail con contraseña de aplicación.
 * Todo se ejecuta exclusivamente en el backend leyendo variables de entorno (.env).
 */
async function obtenerTransporter() {
  if (transporter) return transporter;

  const user = process.env.MAIL_USERNAME;
  const pass = process.env.MAIL_PASSWORD;

  if (!user || !pass) {
    console.warn('⚠️ [Correo SMTP]: MAIL_USERNAME o MAIL_PASSWORD no están definidos en .env');
    return null;
  }

  try {
    const nodemailer = await import('nodemailer');
    transporter = nodemailer.default.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: user.trim(),
        pass: pass.trim()
      }
    });
    return transporter;
  } catch (err) {
    console.warn('⚠️ [Correo SMTP]: Paquete `nodemailer` no encontrado. Ejecuta `npm install` para habilitar el envío de correos.');
    return null;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Envía notificación de nuevo lead a jdluquelinares@gmail.com (o MAIL_TO en .env)
 */
export async function enviarCorreoLead(lead, idRegistro = '') {
  const mailTransport = await obtenerTransporter();
  if (!mailTransport) {
    return { enviado: false, motivo: 'transporter_no_disponible' };
  }

  const remitente = process.env.MAIL_USERNAME.trim();
  const destinatario = (process.env.MAIL_TO || 'jdluquelinares@gmail.com').trim();

  const nombreSeguro = escapeHtml(lead.nombre);
  const empresaSeguro = escapeHtml(lead.empresa || 'No especificada');
  const emailSeguro = escapeHtml(lead.email);
  const telefonoSeguro = escapeHtml(lead.telefono);
  const servicioSeguro = escapeHtml(lead.servicio);
  const presupuestoSeguro = escapeHtml(lead.presupuesto || 'No especificado');
  const mensajeSeguro = escapeHtml(lead.mensaje).replace(/\n/g, '<br>');
  const fechaFormateada = new Date(lead.fecha || Date.now()).toLocaleString('es-CL', {
    timeZone: 'America/Santiago'
  });

  // Limpiar teléfono para enlace rápido de WhatsApp desde el correo
  const soloDigitos = String(lead.telefono || '').replace(/\D/g, '');
  const waLink = soloDigitos.length >= 8
    ? `https://wa.me/${soloDigitos.startsWith('56') ? soloDigitos : '56' + soloDigitos}`
    : null;

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background-color: #071426; color: #FFFFFF; border-radius: 14px; overflow: hidden; border: 1px solid #1e3a5f;">
      <div style="background: linear-gradient(135deg, #0B1F3A 0%, #071426 100%); padding: 24px 28px; border-bottom: 2px solid #19B5FE;">
        <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #19B5FE; background: rgba(25,181,254,0.12); padding: 4px 10px; border-radius: 99px; margin-bottom: 8px;">
          Nuevo Lead Web ${idRegistro ? `#${escapeHtml(idRegistro)}` : ''}
        </span>
        <h2 style="margin: 0; font-size: 20px; color: #FFFFFF;">Solicitud de Cotización · DiegoLuque.cl</h2>
      </div>

      <div style="padding: 28px;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; width: 150px; font-size: 14px;">Cliente:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #FFFFFF; font-weight: 600; font-size: 15px;">${nombreSeguro}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Empresa:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #FFFFFF; font-size: 14px;">${empresaSeguro}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Tipo de proyecto:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #19B5FE; font-weight: 700; font-size: 14px;">${servicioSeguro}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Presupuesto est.:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #34D399; font-weight: 600; font-size: 14px;">${presupuestoSeguro}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Correo electrónico:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 14px;">
              <a href="mailto:${emailSeguro}" style="color: #38c1ff; text-decoration: none;">${emailSeguro}</a>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Teléfono / WhatsApp:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #FFFFFF; font-size: 14px;">${telefonoSeguro}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #94A3B8; font-size: 14px;">Fecha y Hora (CL):</td>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); color: #CBD5E1; font-size: 13px;">${fechaFormateada}</td>
          </tr>
        </table>

        <div style="background: #0B1F3A; border-left: 4px solid #19B5FE; padding: 16px 20px; border-radius: 8px; margin-bottom: 24px;">
          <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #94A3B8; margin-bottom: 8px;">Mensaje / Detalles del Proyecto:</div>
          <div style="font-size: 14px; line-height: 1.6; color: #F1F5F9;">${mensajeSeguro}</div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <a href="mailto:${emailSeguro}?subject=${encodeURIComponent(`Re: Cotización ${lead.servicio} - Diego Luque`)}" style="display: inline-block; background: #19B5FE; color: #04101e; font-weight: 700; font-size: 14px; padding: 12px 20px; border-radius: 8px; text-decoration: none; margin-right: 10px;">
            Responder por Correo
          </a>
          ${
            waLink
              ? `<a href="${waLink}" style="display: inline-block; background: #25D366; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 20px; border-radius: 8px; text-decoration: none;">
                   Contactar por WhatsApp
                 </a>`
              : ''
          }
        </div>
      </div>

      <div style="background: #040e1b; padding: 14px 28px; font-size: 12px; color: #64748B; border-top: 1px solid rgba(255,255,255,0.06);">
        IP Origen: ${escapeHtml(lead.ip || 'N/A')} · Enviado automáticamente desde el backend de diegoluque.cl
      </div>
    </div>
  `;

  const textBody = [
    `NUEVO LEAD WEB - DIEGOLUQUE.CL`,
    `----------------------------------------`,
    `Cliente/Empresa: ${lead.nombre}`,
    `Servicio: ${lead.servicio}`,
    `Correo: ${lead.email}`,
    `Teléfono: ${lead.telefono}`,
    `Fecha: ${fechaFormateada}`,
    ``,
    `Mensaje:`,
    lead.mensaje,
    `----------------------------------------`,
    `IP: ${lead.ip || 'N/A'}`
  ].join('\n');

  try {
    const info = await mailTransport.sendMail({
      from: `"Diego Luque Web" <${remitente}>`,
      to: destinatario,
      replyTo: lead.email,
      subject: `🚀 Nuevo Lead Web: ${lead.nombre} (${lead.servicio})`,
      text: textBody,
      html: htmlBody
    });

    console.log(`✉️ [Correo SMTP]: Notificación enviada a ${destinatario} (ID: ${info.messageId})`);
    return { enviado: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ [Correo SMTP]: Error enviando correo:`, error.message);
    return { enviado: false, error: error.message };
  }
}

