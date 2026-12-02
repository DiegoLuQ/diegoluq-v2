import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const COOKIE_NAME = 'dl_admin_jwt';
const LEGACY_COOKIE_NAME = 'dl_admin_sid';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días de sesión persistente

// Lista de tokens revocados explícitamente al hacer clic en "Cerrar Sesión"
const tokensRevocados = new Map();

function obtenerSecretoJwt() {
  const secretoEnv = (process.env.JWT_SECRET || process.env.SESSION_SECRET || '').trim();
  if (secretoEnv) return secretoEnv;

  // Secreto determinista derivado de las credenciales de .env para sobrevivir reinicios de Node
  const user = (process.env.ADMIN_USER || 'diego').trim();
  const pass = (process.env.ADMIN_PASSWORD || 'admin1234').trim();
  return crypto
    .createHash('sha256')
    .update(`diegoluque-admin-jwt-v1:${user}:${pass}`)
    .digest('hex');
}

function obtenerTtlSegundos() {
  const ttl = Number(process.env.ADMIN_JWT_TTL_SECONDS);
  if (Number.isFinite(ttl) && ttl >= 300) return Math.floor(ttl);
  return DEFAULT_TTL_SECONDS;
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf-8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  return Buffer.from(b64, 'base64');
}

function firmarJwt(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const parteHeader = base64UrlEncode(JSON.stringify(header));
  const partePayload = base64UrlEncode(JSON.stringify(payload));
  const contenido = `${parteHeader}.${partePayload}`;

  const firma = crypto
    .createHmac('sha256', obtenerSecretoJwt())
    .update(contenido)
    .digest();

  return `${contenido}.${base64UrlEncode(firma)}`;
}

function verificarJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length !== 3) return null;

  const [parteHeader, partePayload, parteFirma] = partes;
  const contenido = `${parteHeader}.${partePayload}`;

  const firmaEsperada = crypto
    .createHmac('sha256', obtenerSecretoJwt())
    .update(contenido)
    .digest();

  let firmaRecibida;
  try {
    firmaRecibida = base64UrlDecode(parteFirma);
  } catch {
    return null;
  }

  if (
    firmaRecibida.length !== firmaEsperada.length ||
    !crypto.timingSafeEqual(firmaRecibida, firmaEsperada)
  ) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode(partePayload).toString('utf-8'));
  } catch {
    return null;
  }

  const ahoraSec = Math.floor(Date.now() / 1000);
  if (!payload || !payload.sub || !payload.exp || ahoraSec >= Number(payload.exp)) {
    return null;
  }

  if (payload.jti && tokensRevocados.has(payload.jti)) {
    return null;
  }

  return payload;
}

function limpiarRevocadosExpirados() {
  const ahoraSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of tokensRevocados.entries()) {
    if (ahoraSec >= exp) tokensRevocados.delete(jti);
  }
}

function parseCookies(cookieHeader = '') {
  const cookies = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  });
  return cookies;
}

export function iniciarSesionAdmin(res, username) {
  const ttlSec = obtenerTtlSegundos();
  const ahoraSec = Math.floor(Date.now() / 1000);
  const expSec = ahoraSec + ttlSec;
  const jti = crypto.randomBytes(16).toString('hex');

  const token = firmarJwt({
    sub: username,
    role: 'admin',
    jti,
    iat: ahoraSec,
    exp: expSec
  });

  const esProd = process.env.NODE_ENV === 'production';
  const secureFlag = esProd ? '; Secure' : '';

  res.setHeader('Set-Cookie', [
    `${COOKIE_NAME}=${token}; HttpOnly; Path=/; Max-Age=${ttlSec}; SameSite=Lax${secureFlag}`,
    `${LEGACY_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`
  ]);

  return { token, exp: expSec * 1000 };
}

export function cerrarSesionAdmin(req, res) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[COOKIE_NAME];
  if (token) {
    const payload = verificarJwt(token);
    if (payload?.jti && payload?.exp) {
      tokensRevocados.set(payload.jti, Number(payload.exp));
      limpiarRevocadosExpirados();
    }
  }

  res.setHeader('Set-Cookie', [
    `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`,
    `${LEGACY_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`
  ]);
}

export function verificarSesionActiva(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  let token = cookies[COOKIE_NAME] || '';

  // También aceptar Authorization: Bearer <jwt> como alternativa estándar
  if (!token) {
    const authHeader = String(req.headers.authorization || '');
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }

  if (!token) return null;

  const payload = verificarJwt(token);
  if (!payload) return null;

  return {
    usuario: payload.sub,
    role: payload.role || 'admin',
    exp: Number(payload.exp) * 1000
  };
}

export function middlewareRequiereAdmin(req, res, next) {
  const sesion = verificarSesionActiva(req);
  if (!sesion) {
    return res.status(401).json({ ok: false, error: 'No autorizado. Inicia sesión en el panel.' });
  }
  req.admin = sesion;
  next();
}
