import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { middlewareSeguridad } from './src/bots.js';
import { inicializarBaseDeDatos, obtenerArchivoMediaDb, obtenerEstadoMysql } from './src/db.js';
import contactoRoutes from './src/routes/contacto.js';
import portafolioRoutes from './src/routes/portafolio.js';
import planesRoutes from './src/routes/planes.js';
import clientesRoutes from './src/routes/clientes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Confiar en proxy inverso (Nginx / Cloudflare / cPanel) para obtener IP y protocolo real
app.set('trust proxy', 1);

// Redirección 301 canónica de www a no-www para SEO
app.use((req, res, next) => {
  const host = req.headers.host || '';
  if (host.toLowerCase().startsWith('www.')) {
    const cleanHost = host.slice(4);
    const proto = req.protocol || 'https';
    return res.redirect(301, `${proto}://${cleanHost}${req.originalUrl}`);
  }
  next();
});

// Redirección 301 canónica de URLs con .html a URLs limpias
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const urlPath = req.path;
  if (urlPath.endsWith('.html')) {
    let cleanPath = urlPath.slice(0, -5);
    if (cleanPath.endsWith('/index')) {
      cleanPath = cleanPath.slice(0, -6) || '/';
    } else if (cleanPath === '/index') {
      cleanPath = '/';
    }
    const query = req.url.slice(req.path.length);
    return res.redirect(301, cleanPath + query);
  }
  next();
});

// Middlewares para parsing de solicitudes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de seguridad y control de tráfico
app.use(middlewareSeguridad);

// Redirecciones 301 SEO para URLs normalizadas
app.get(['/proyectos/acnorte', '/proyectos/acnorte.html'], (_req, res) => {
  res.redirect(301, '/proyectos/ac-norte');
});

// Archivos estáticos del Frontend (URLs limpias sin .html + caché diferenciada)
app.use(
  express.static(path.join(__dirname, 'frontend'), {
    extensions: ['html'],
    setHeaders: (res, filePath) => {
      if (/\.(webp|avif|png|jpg|jpeg|svg|woff2)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
      } else if (/\.(css|js)$/i.test(filePath)) {
        res.setHeader(
          'Cache-Control',
          process.env.NODE_ENV === 'production' ? 'public, max-age=86400' : 'no-cache'
        );
      } else if (/\.html$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  })
);
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// Fallback persistente: si el deploy en Hostinger borró uploads/, servir la imagen desde MySQL
app.get('/uploads/portafolio/:nombre', async (req, res, next) => {
  try {
    const nombre = path.basename(req.params.nombre || '');
    const media = await obtenerArchivoMediaDb(nombre);
    if (!media) return next();
    res.setHeader('Content-Type', media.mime || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    return res.send(media.contenido);
  } catch {
    return next();
  }
});

// Fallback de /favicon.ico hacia el minilogo oficial DL
app.get('/favicon.ico', (_req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'assets', 'favicon-dl.png'));
});

// Rutas API / Backend
app.get('/api/salud', async (_req, res) => {
  const mysqlEstado = await obtenerEstadoMysql();
  res.json({
    estado: 'ok',
    servicio: 'Diego Luque - Desarrollo Web & Software',
    ubicacion: 'Iquique, Chile',
    mysql: {
      conectado: Boolean(mysqlEstado.conectado),
      modo: mysqlEstado.modo
    },
    timestamp: new Date().toISOString()
  });
});

app.use('/api', contactoRoutes);
app.use('/api', portafolioRoutes);
app.use('/api', planesRoutes);
app.use('/api', clientesRoutes);

// Manejo de rutas no encontradas (404 real para SEO, evitando Soft-404)
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'frontend', '404.html'));
});

// Inicio del servidor y verificación de base de datos MySQL
app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
  console.log(`🛠️  Panel Autoadministrable: http://localhost:${PORT}/admin.html`);
  console.log(`📍 Desarrollo Web & Software · Iquique, Chile`);
  console.log(`=======================================================`);
  await inicializarBaseDeDatos();
});
