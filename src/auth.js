import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const sesionesActivas = new Map();

function parseCookies(cookieHeader = '') {
  const cookies = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}

export function iniciarSesionAdmin(res, username) {
  const token = crypto.randomBytes(32).toString('hex');
  sesionesActivas.set(token, {
    usuario: username,
    expira: Date.now() + 1000 * 60 * 60 * 24 // 24 horas
  });

  res.setHeader(
    'Set-Cookie',
    `dl_admin_sid=${token}; HttpOnly; Path=/; Max-Age=86400; SameSite=Lax`
  );
}

export function cerrarSesionAdmin(req, res) {
  const cookies = parseCookies(req.headers.cookie || '');
  if (cookies.dl_admin_sid) {
    sesionesActivas.delete(cookies.dl_admin_sid);
  }
  res.setHeader(
    'Set-Cookie',
    'dl_admin_sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax'
  );
}

export function verificarSesionActiva(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.dl_admin_sid;
  if (!token) return null;

  const sesion = sesionesActivas.get(token);
  if (!sesion) return null;

  if (Date.now() > sesion.expira) {
    sesionesActivas.delete(token);
    return null;
  }

  return sesion;
}

export function middlewareRequiereAdmin(req, res, next) {
  const sesion = verificarSesionActiva(req);
  if (!sesion) {
    return res.status(401).json({ ok: false, error: 'No autorizado. Inicia sesión en el panel.' });
  }
  req.admin = sesion;
  next();
}

