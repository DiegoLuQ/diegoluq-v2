/**
 * Middleware de seguridad y limitador de velocidad ligero
 * según STACK_CONFIG_TEMPLATE.md
 */

const solicitudesPorIp = new Map();

// Limpiar IPs antiguas cada 5 minutos
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, datos] of solicitudesPorIp.entries()) {
    if (ahora - datos.inicioVentana > 60000) {
      solicitudesPorIp.delete(ip);
    }
  }
}, 300000);

export function middlewareSeguridad(req, res, next) {
  const bloqueoActivo = process.env.BLOQUEO_BOTS === 'true';
  const limiteMax = Number(process.env.LIMITE_SOLICITUDES_MINUTO) || 120;

  const ipRaw = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'desconocida';
  const ip = Array.isArray(ipRaw) ? ipRaw[0] : String(ipRaw).split(',')[0].trim();
  const userAgent = req.headers['user-agent'] || '';

  // Filtro de User-Agents maliciosos conocidos
  if (bloqueoActivo) {
    const badAgents = [/sqlmap/i, /nikto/i, /acunetix/i, /masscan/i, /wprecon/i];
    if (badAgents.some((regex) => regex.test(userAgent))) {
      return res.status(403).json({ error: 'Acceso no autorizado' });
    }
  }

  // Rate Limiting por IP
  const ahora = Date.now();
  const registro = solicitudesPorIp.get(ip) || { cuenta: 0, inicioVentana: ahora };

  if (ahora - registro.inicioVentana > 60000) {
    registro.cuenta = 1;
    registro.inicioVentana = ahora;
  } else {
    registro.cuenta += 1;
  }

  solicitudesPorIp.set(ip, registro);

  if (registro.cuenta > limiteMax) {
    return res.status(429).json({
      error: 'Demasiadas solicitudes. Por favor, espere un minuto antes de reintentar.'
    });
  }

  next();
}
