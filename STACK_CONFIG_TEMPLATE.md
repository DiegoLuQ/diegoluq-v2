# Plantilla Base de Proyecto: Stack & Configuración

Esta plantilla define la arquitectura, stack tecnológico, estructura de carpetas y configuración base para aplicaciones web modulares, ligeras y de alto rendimiento utilizando **Node.js, Express, MySQL y Vanilla Web**. Puede reutilizarse como guía o estándar en cualquier proyecto nuevo.

---

## 1. Visión General del Stack

| Capa | Tecnología | Propósito |
|---|---|---|
| **Runtime & Lenguaje** | Node.js (`>= 20.9`) con ES Modules (`"type": "module"`) | Ejecución moderna sin necesidad de transpiladores (Babel/TypeScript opcionales). |
| **Backend Framework** | Express.js (`v5.x`) | Enrutamiento HTTP, middlewares y endpoints API REST. |
| **Base de Datos** | MySQL / MariaDB (`mysql2`) | Base de datos relacional con pool de conexiones y transacciones. |
| **Autenticación & Sesión** | `express-session` + `bcryptjs` | Manejo de sesiones basadas en cookies HTTP-only y hashing seguro de contraseñas. |
| **Manejo de Archivos** | `multer` + `sharp` | Subida multipart/form-data, redimensionamiento, compresión y conversión a WebP. |
| **Generación de Reportes** | `pdfkit` | Creación dinámica de documentos, órdenes, comprobantes o presupuestos en PDF. |
| **Frontend** | HTML5 + CSS3 + JS Vanilla | Cero configuración de empaquetadores (Vite/Webpack), máxima compatibilidad y carga instantánea. |
| **Seguridad & Rate Limit** | Middleware propio o rate-limiting | Control de bots maliciosos, límites de peticiones por IP y protección contra scrapers. |

---

## 2. Estructura de Proyecto Recomendada

```text
mi-proyecto/
├── .env.example               # Variables de entorno de plantilla
├── .gitignore                 # Exclusión de node_modules, .env, uploads, etc.
├── package.json               # Configuración de dependencias y scripts
├── server.js                  # Inicialización del servidor HTTP y middlewares principales
│
├── src/                       # Lógica de Backend (Modular)
│   ├── db.js                  # Pool de conexiones MySQL
│   ├── auth.js                # Lógica de login, permisos y cifrado
│   ├── sesiones.js            # Middleware y configuración de express-session
│   ├── bots.js                # Rate limiting y filtrado de bots/scrapers
│   ├── imagenes.js            # Procesamiento de imágenes con Sharp
│   ├── pdf.js                 # Generación de reportes PDF con PDFKit
│   └── routes/                # Controladores y rutas REST (o crud.js modular)
│
├── database/                  # Migraciones y Esquemas SQL
│   ├── migraciones/           # Scripts incrementales (001_inicio.sql, etc.)
│   ├── migrar.js              # Runner automático de migraciones
│   └── exportar.js            # Script para backups o dumps limpios
│
├── frontend/                  # Archivos Estáticos (Servidos por Express)
│   ├── index.html             # Entrada pública / Landing
│   ├── app.html               # Panel o aplicación protegida
│   ├── login.html             # Vista de autenticación
│   ├── css/                   # Hojas de estilo modulares
│   ├── js/                    # Scripts cliente (módulos ES o script tags)
│   └── vendor/                # Librerías de terceros locales (ej: cropperjs, chart.js)
│
└── uploads/                   # Directorio local de archivos subidos (ignorado en git)
```

---

## 3. Configuración de `package.json` Base

```json
{
  "name": "nombre-del-proyecto",
  "version": "1.0.0",
  "description": "Descripción general del sistema",
  "private": true,
  "type": "module",
  "main": "server.js",
  "engines": {
    "node": ">=20.9"
  },
  "scripts": {
    "start": "node server.js",
    "dev": "node --watch server.js",
    "migrar": "node database/migrar.js",
    "migrar:estado": "node database/migrar.js --estado",
    "exportar": "node database/exportar.js"
  },
  "dependencies": {
    "bcryptjs": "^3.0.3",
    "dotenv": "^17.4.2",
    "express": "^5.2.1",
    "express-session": "^1.19.0",
    "multer": "^2.4.0",
    "mysql2": "^3.24.4",
    "pdfkit": "^0.20.2",
    "sharp": "^0.35.4"
  }
}
```

---

## 4. Configuración de Variables de Entorno (`.env.example`)

Copia este archivo como `.env` y define los parámetros del entorno local o de producción:

```env
# ==========================================
# SERVIDOR
# ==========================================
PORT=3000
NODE_ENV=development
SITE_URL=http://localhost:3000

# ==========================================
# BASE DE DATOS (MySQL / MariaDB)
# ==========================================
# Conexión directa vía URL:
DATABASE_URL=mysql://usuario:password@localhost:3306/nombre_base

# O parámetros individuales:
# DB_HOST=localhost
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=
# DB_NAME=mi_base_de_datos

# Ejecutar migraciones automáticamente al iniciar el servidor (true/false)
AUTO_MIGRAR=true

# ==========================================
# SEGURIDAD Y SESIONES
# ==========================================
# Cadena larga y aleatoria para firmar cookies de sesión
SESSION_SECRET=genera-una-clave-secreta-larga-y-aleatoria

# Configuración de bloqueo y control de tráfico
BLOQUEO_BOTS=true
LIMITE_SOLICITUDES_MINUTO=120
```

---

## 5. Implementación Base del Servidor (`server.js`)

Plantilla mínima para iniciar el servidor con middlewares comunes:

```javascript
import express from 'express';
import session from 'express-session';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Middlewares para parsing de solicitudes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Configuración de Sesión
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_secret_inseguro',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 // 24 horas
    }
  })
);

// Archivos estáticos del Frontend
app.use(express.static(path.join(__dirname, 'frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rutas API / Backend
app.get('/api/salud', (req, res) => {
  res.json({ estado: 'ok', timestamp: new Date().toISOString() });
});

// Inicio del servidor
app.listen(PORT, () => {
  console.log(`✓ Servidor ejecutándose en http://localhost:${PORT}`);
});
```

---

## 6. Módulo de Conexión a Base de Datos (`src/db.js`)

Patrón con Pool de conexiones y promesas usando `mysql2`:

```javascript
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const poolConfig = process.env.DATABASE_URL
  ? { uri: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'mi_base',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    };

export const pool = mysql.createPool(poolConfig);

export async function query(sql, params = []) {
  const [results] = await pool.execute(sql, params);
  return results;
}
```

---

## 7. Buenas Prácticas de este Stack

1. **Sin proceso de compilación (`buildless`):** Al no utilizar Webpack, Vite ni Babel en el frontend, el desarrollo es inmediato con `node --watch server.js` y el despliegue en hostings compartidos (Hostinger, cPanel, VPS básico) consiste únicamente en un `git pull` o subida por SFTP/Git.
2. **Imágenes optimizadas:** Procesa todas las subidas a través de `sharp` convirtiendo a formato `.webp` con compresión de 80-85% para reducir el consumo de disco y acelerar la carga web.
3. **Control de bots y DDoS ligero:** Un middleware de tasa límite (`LIMITE_SOLICITUDES_MINUTO`) evita caídas del servidor por scrapers o fuerza bruta en endpoints de login.
4. **Migraciones versionadas:** Mantén carpetas con scripts SQL numerados (`001_tablas.sql`, `002_indices.sql`) y una tabla `_migraciones` para que el servidor cree o actualice automáticamente la estructura al iniciar.
