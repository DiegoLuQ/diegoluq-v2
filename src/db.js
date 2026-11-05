import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_LEADS_FILE = path.join(__dirname, '..', 'database', 'leads_respaldo.json');
const FALLBACK_PORTAFOLIO_FILE = path.join(__dirname, '..', 'database', 'portafolio_respaldo.json');

let pool = null;

/**
 * Proyectos semilla iniciales (se cargan automáticamente si la base está vacía)
 */
const PROYECTOS_SEMILLA = [
  {
    id: 1,
    titulo: 'Sistema de Gestión para Crematorio de Mascotas',
    categoria: 'Software a Medida',
    descripcion: 'Plataforma integral para trazabilidad de servicios, registro de clientes, control operativo por etapas, generación de certificados PDF y memoriales digitales.',
    etiqueta_visual: 'ERP · Trazabilidad & Certificados',
    enlace: '',
    plan_sugerido: 'Software a Medida (Desde $250.000 CLP)',
    imagenes: [],
    orden: 1,
    activo: 1
  },
  {
    id: 2,
    titulo: 'Bot de Reportes Financieros & Correo Automático',
    categoria: 'Automatización & IA',
    descripcion: 'Sistema automatizado que procesa cierres contables, consolida indicadores clave en archivos PDF/Excel y envía reportes ejecutivos por correo sin intervención humana.',
    etiqueta_visual: 'Bot · Reportes PDF/Excel',
    enlace: '',
    plan_sugerido: 'Automatización e Inteligencia Artificial',
    imagenes: [],
    orden: 2,
    activo: 1
  },
  {
    id: 3,
    titulo: 'Plataforma de Gestión Administrativa para Colegios',
    categoria: 'Software Educativo',
    descripcion: 'Sistema web con control de roles y permisos para optimizar procesos administrativos, seguimiento documental, reportes internos y comunicación institucional.',
    etiqueta_visual: 'Intranet · Multi-Rol',
    enlace: '',
    plan_sugerido: 'Software a Medida (Desde $250.000 CLP)',
    imagenes: [],
    orden: 3,
    activo: 1
  },
  {
    id: 4,
    titulo: 'Portal Comercial & Control de Ventas B2B',
    categoria: 'Software Empresarial',
    descripcion: 'Herramienta para empresas proveedoras con gestión de cartera de clientes corporativos, cotizaciones rápidas, estados de pedidos e historial comercial centralizado.',
    etiqueta_visual: 'CRM · Cotizaciones B2B',
    enlace: '',
    plan_sugerido: 'Software a Medida (Desde $250.000 CLP)',
    imagenes: [],
    orden: 4,
    activo: 1
  },
  {
    id: 5,
    titulo: 'Sitio Web Corporativo de Alta Conversión',
    categoria: 'Diseño & Desarrollo Web',
    descripcion: 'Página web empresarial ultrarrápida (100/100 en rendimiento), adaptable a móviles, optimizada para SEO local en Chile y motores de IA con contacto directo a WhatsApp.',
    etiqueta_visual: 'Web Pro · SEO & WhatsApp',
    enlace: '',
    plan_sugerido: 'Plan Profesional ($180.000 CLP)',
    imagenes: [],
    orden: 5,
    activo: 1
  },
  {
    id: 6,
    titulo: 'Asistente de Análisis Operativo con IA',
    categoria: 'Inteligencia Artificial',
    descripcion: 'Integración de modelos de IA en flujos de trabajo internos para clasificar solicitudes, resumir documentos extensos y acelerar la toma de decisiones.',
    etiqueta_visual: 'IA · Flujos Inteligentes',
    enlace: '',
    plan_sugerido: 'Automatización e Inteligencia Artificial',
    imagenes: [],
    orden: 6,
    activo: 1
  }
];

export async function obtenerPool() {
  if (pool) return pool;

  try {
    const mysql = await import('mysql2/promise');

    const poolConfig = process.env.DATABASE_URL
      ? { uri: process.env.DATABASE_URL }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT) || 3306,
          user: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'diegoluque_db',
          waitForConnections: true,
          connectionLimit: 10,
          queueLimit: 0
        };

    pool = mysql.default.createPool(poolConfig);
    return pool;
  } catch {
    console.warn('⚠️ [MySQL]: Paquete mysql2 no encontrado o no configurado. Se usará respaldo local en JSON.');
    return null;
  }
}

/**
 * Inicializa tablas `leads_contacto` y `portafolio_proyectos` si AUTO_MIGRAR=true
 */
export async function inicializarBaseDeDatos() {
  if (process.env.AUTO_MIGRAR === 'false') return;

  try {
    const dbPool = await obtenerPool();
    if (!dbPool) return;

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS leads_contacto (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(150) NOT NULL,
        email VARCHAR(150) NOT NULL,
        telefono VARCHAR(50) DEFAULT 'No especificado',
        servicio VARCHAR(120) DEFAULT 'General',
        mensaje TEXT NOT NULL,
        ip_origen VARCHAR(64) DEFAULT NULL,
        user_agent VARCHAR(255) DEFAULT NULL,
        estado ENUM('nuevo', 'contactado', 'cotizado', 'cerrado', 'descartado') DEFAULT 'nuevo',
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS portafolio_proyectos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(160) NOT NULL,
        categoria VARCHAR(100) NOT NULL DEFAULT 'Software a Medida',
        descripcion TEXT NOT NULL,
        etiqueta_visual VARCHAR(100) DEFAULT 'Desarrollo a Medida',
        enlace VARCHAR(255) DEFAULT '',
        plan_sugerido VARCHAR(120) DEFAULT 'Software a Medida (Desde $250.000 CLP)',
        imagenes JSON DEFAULT NULL,
        orden INT DEFAULT 0,
        activo TINYINT(1) DEFAULT 1,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Insertar semilla inicial si la tabla de portafolio está vacía
    const [rows] = await dbPool.execute('SELECT COUNT(*) AS total FROM portafolio_proyectos');
    if (rows[0].total === 0) {
      for (const item of PROYECTOS_SEMILLA) {
        await dbPool.execute(
          `INSERT INTO portafolio_proyectos (titulo, categoria, descripcion, etiqueta_visual, enlace, plan_sugerido, imagenes, orden, activo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.titulo,
            item.categoria,
            item.descripcion,
            item.etiqueta_visual,
            item.enlace,
            item.plan_sugerido,
            JSON.stringify(item.imagenes),
            item.orden,
            item.activo
          ]
        );
      }
      console.log('✓ [MySQL]: Proyectos iniciales del portafolio cargados.');
    }

    console.log('✓ [MySQL]: Tablas `leads_contacto` y `portafolio_proyectos` verificadas.');
  } catch (error) {
    console.warn(`⚠️ [MySQL]: No se pudo conectar a MySQL (${error.message}). Operando con almacenamiento local en database/*.json.`);
  }
}

/* ============================================================
   GESTIÓN DE LEADS DE CONTACTO
   ============================================================ */
export async function guardarLeadContacto(lead) {
  let guardadoEnMysql = false;
  let insertId = null;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [result] = await dbPool.execute(
        `INSERT INTO leads_contacto (nombre, email, telefono, servicio, mensaje, ip_origen, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          lead.nombre,
          lead.email,
          lead.telefono,
          lead.servicio,
          lead.mensaje,
          lead.ip || null,
          lead.userAgent ? lead.userAgent.substring(0, 250) : null
        ]
      );
      guardadoEnMysql = true;
      insertId = result.insertId;
    }
  } catch (dbError) {
    console.warn(`⚠️ [MySQL]: Error al insertar lead (${dbError.message}). Guardando en JSON...`);
  }

  if (!guardadoEnMysql) {
    try {
      await fs.mkdir(path.dirname(FALLBACK_LEADS_FILE), { recursive: true });
      let lista = [];
      try {
        const contenido = await fs.readFile(FALLBACK_LEADS_FILE, 'utf-8');
        lista = JSON.parse(contenido);
      } catch {
        lista = [];
      }
      insertId = Date.now();
      lista.push({ id: insertId, estado: 'nuevo', creado_en: lead.fecha, ...lead, almacenamiento: 'json_fallback' });
      await fs.writeFile(FALLBACK_LEADS_FILE, JSON.stringify(lista, null, 2), 'utf-8');
    } catch (fsError) {
      console.error('❌ Error guardando respaldo de lead:', fsError);
    }
  }

  return {
    id: insertId,
    almacenamiento: guardadoEnMysql ? 'mysql' : 'json_fallback'
  };
}

export async function listarLeadsContacto() {
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute('SELECT * FROM leads_contacto ORDER BY creado_en DESC LIMIT 200');
      return rows;
    }
  } catch {
    // Fallback a JSON
  }

  try {
    const contenido = await fs.readFile(FALLBACK_LEADS_FILE, 'utf-8');
    const lista = JSON.parse(contenido);
    return lista.reverse();
  } catch {
    return [];
  }
}

/* ============================================================
   GESTIÓN DEL PORTAFOLIO AUTOADMINISTRABLE
   ============================================================ */
async function leerPortafolioJsonFallback() {
  try {
    const contenido = await fs.readFile(FALLBACK_PORTAFOLIO_FILE, 'utf-8');
    return JSON.parse(contenido);
  } catch {
    await fs.mkdir(path.dirname(FALLBACK_PORTAFOLIO_FILE), { recursive: true });
    await fs.writeFile(FALLBACK_PORTAFOLIO_FILE, JSON.stringify(PROYECTOS_SEMILLA, null, 2), 'utf-8');
    return [...PROYECTOS_SEMILLA];
  }
}

async function escribirPortafolioJsonFallback(lista) {
  await fs.mkdir(path.dirname(FALLBACK_PORTAFOLIO_FILE), { recursive: true });
  await fs.writeFile(FALLBACK_PORTAFOLIO_FILE, JSON.stringify(lista, null, 2), 'utf-8');
}

function normalizarProyecto(row) {
  let imagenes = [];
  if (Array.isArray(row.imagenes)) {
    imagenes = row.imagenes;
  } else if (typeof row.imagenes === 'string' && row.imagenes.trim()) {
    try {
      imagenes = JSON.parse(row.imagenes);
    } catch {
      imagenes = [];
    }
  }
  return {
    id: Number(row.id),
    titulo: row.titulo,
    categoria: row.categoria,
    descripcion: row.descripcion,
    etiquetaVisual: row.etiqueta_visual || row.etiquetaVisual || 'Desarrollo a Medida',
    enlace: row.enlace || '',
    planSugerido: row.plan_sugerido || row.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
    imagenes: Array.isArray(imagenes) ? imagenes.slice(0, 3) : [],
    orden: Number(row.orden || 0),
    activo: row.activo !== undefined ? Boolean(row.activo) : true
  };
}

export async function listarProyectosPortafolio() {
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute(
        'SELECT * FROM portafolio_proyectos WHERE activo = 1 ORDER BY orden ASC, id DESC'
      );
      return rows.map(normalizarProyecto);
    }
  } catch {
    // Fallback a JSON si MySQL no está corriendo
  }

  const lista = await leerPortafolioJsonFallback();
  return lista.filter((p) => p.activo !== 0).sort((a, b) => (a.orden || 0) - (b.orden || 0)).map(normalizarProyecto);
}

export async function obtenerProyectoPorId(id) {
  const numId = Number(id);
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute('SELECT * FROM portafolio_proyectos WHERE id = ?', [numId]);
      return rows[0] ? normalizarProyecto(rows[0]) : null;
    }
  } catch {
    // Fallback
  }

  const lista = await leerPortafolioJsonFallback();
  const encontrado = lista.find((p) => Number(p.id) === numId);
  return encontrado ? normalizarProyecto(encontrado) : null;
}

export async function crearProyectoPortafolio(datos) {
  const imagenesArray = Array.isArray(datos.imagenes) ? datos.imagenes.slice(0, 3) : [];
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [result] = await dbPool.execute(
        `INSERT INTO portafolio_proyectos (titulo, categoria, descripcion, etiqueta_visual, enlace, plan_sugerido, imagenes, orden, activo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          datos.titulo,
          datos.categoria,
          datos.descripcion,
          datos.etiquetaVisual,
          datos.enlace || '',
          datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
          JSON.stringify(imagenesArray),
          Number(datos.orden || 1)
        ]
      );
      return await obtenerProyectoPorId(result.insertId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Guardando nuevo proyecto en JSON fallback:', err.message);
  }

  const lista = await leerPortafolioJsonFallback();
  const nuevoId = lista.reduce((max, item) => Math.max(max, Number(item.id || 0)), 0) + 1;
  const nuevo = {
    id: nuevoId,
    titulo: datos.titulo,
    categoria: datos.categoria,
    descripcion: datos.descripcion,
    etiqueta_visual: datos.etiquetaVisual,
    enlace: datos.enlace || '',
    plan_sugerido: datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
    imagenes: imagenesArray,
    orden: Number(datos.orden || nuevoId),
    activo: 1
  };
  lista.push(nuevo);
  await escribirPortafolioJsonFallback(lista);
  return normalizarProyecto(nuevo);
}

export async function actualizarProyectoPortafolio(id, datos) {
  const numId = Number(id);
  const imagenesArray = Array.isArray(datos.imagenes) ? datos.imagenes.slice(0, 3) : [];

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute(
        `UPDATE portafolio_proyectos
         SET titulo = ?, categoria = ?, descripcion = ?, etiqueta_visual = ?, enlace = ?, plan_sugerido = ?, imagenes = ?, orden = ?
         WHERE id = ?`,
        [
          datos.titulo,
          datos.categoria,
          datos.descripcion,
          datos.etiquetaVisual,
          datos.enlace || '',
          datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
          JSON.stringify(imagenesArray),
          Number(datos.orden || 1),
          numId
        ]
      );
      return await obtenerProyectoPorId(numId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Actualizando proyecto en JSON fallback:', err.message);
  }

  const lista = await leerPortafolioJsonFallback();
  const idx = lista.findIndex((p) => Number(p.id) === numId);
  if (idx === -1) return null;

  lista[idx] = {
    ...lista[idx],
    titulo: datos.titulo,
    categoria: datos.categoria,
    descripcion: datos.descripcion,
    etiqueta_visual: datos.etiquetaVisual,
    enlace: datos.enlace || '',
    plan_sugerido: datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
    imagenes: imagenesArray,
    orden: Number(datos.orden || lista[idx].orden || 1)
  };
  await escribirPortafolioJsonFallback(lista);
  return normalizarProyecto(lista[idx]);
}

export async function eliminarProyectoPortafolio(id) {
  const numId = Number(id);
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute('DELETE FROM portafolio_proyectos WHERE id = ?', [numId]);
      return true;
    }
  } catch {
    // Fallback
  }

  const lista = await leerPortafolioJsonFallback();
  const filtrada = lista.filter((p) => Number(p.id) !== numId);
  await escribirPortafolioJsonFallback(filtrada);
  return true;
}
