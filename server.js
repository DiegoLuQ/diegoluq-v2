import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { middlewareSeguridad } from './src/bots.js';
import { inicializarBaseDeDatos } from './src/db.js';
import contactoRoutes from './src/routes/contacto.js';
import portafolioRoutes from './src/routes/portafolio.js';
import planesRoutes from './src/routes/planes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Confiar en proxy inverso (Nginx / Cloudflare / cPanel) para obtener IP real
app.set('trust proxy', 1);

// Middlewares para parsing de solicitudes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de seguridad y control de tráfico
app.use(middlewareSeguridad);

// Archivos estáticos del Frontend y carpeta de imágenes WebP subidas (/uploads)
app.use(express.static(path.join(__dirname, 'frontend'), { extensions: ['html'] }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// Rutas API / Backend
app.get('/api/salud', (req, res) => {
  res.json({
    estado: 'ok',
    servicio: 'Diego Luque - Desarrollo Web & Software',
    ubicacion: 'Iquique, Chile',
    timestamp: new Date().toISOString()
  });
});

app.use('/api', contactoRoutes);
app.use('/api', portafolioRoutes);
app.use('/api', planesRoutes);

// Manejo de rutas no encontradas (404 real para SEO, evitando Soft-404)
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'frontend', 'index.html'));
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
