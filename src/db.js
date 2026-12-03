import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_LEADS_FILE = path.join(__dirname, '..', 'database', 'leads_respaldo.json');
const FALLBACK_PORTAFOLIO_FILE = path.join(__dirname, '..', 'database', 'portafolio_respaldo.json');
const FALLBACK_PLANES_FILE = path.join(__dirname, '..', 'database', 'planes_respaldo.json');

let pool = null;

/**
 * 7 Planes semilla (3 Web con precio fijo + 4 B2B "A cotizar")
 */
export const PLANES_IDS_VALIDOS = [1, 2, 3, 4, 5, 6, 7];
export const POLITICA_HOSTING = {
  primerAnioGratis: true,
  renovacionAnualClp: 70000
};

const PLANES_SEMILLA = [
  {
    id: 1,
    nombre: 'Plan Web Normal',
    prefijo_precio: '',
    precio: 149990,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: '1er año hosting gratis · Luego $70.000/año · SSL',
    badge_superior: 'Entrada',
    estilo_tarjeta: 'standard',
    caracteristicas: [
      'Landing page profesional de 1 página enfocada en conversión (hasta 5 secciones).',
      'Diseño personalizado alineado a la identidad de tu negocio.',
      'Adaptación completa para celulares, tablets y escritorio.',
      'Formulario de contacto directo e integración con botón de WhatsApp.',
      'SEO técnico base y optimización inicial de velocidad de carga.',
      'Entrega llave en mano lista para recibir consultas y campañas.'
    ],
    texto_boton: 'Cotizar Web Normal',
    es_software: 0
  },
  {
    id: 2,
    nombre: 'Plan Web Pro',
    prefijo_precio: '',
    precio: 249990,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: '1er año hosting gratis · Luego $70.000/año · SSL',
    badge_superior: 'Recomendado',
    estilo_tarjeta: 'featured',
    caracteristicas: [
      'Sitio web corporativo multipágina (Inicio + hasta 5 páginas internas de servicios).',
      'Diseño corporativo a medida orientado a confianza y generación de leads.',
      'Formularios diferenciados por servicio, Google Maps e integración con WhatsApp.',
      'SEO estructurado inicial + vinculación con Google Analytics y Search Console.',
      'Configuración de correos corporativos o secciones informativas editables.',
      'Optimización responsive completa y rendimiento optimizado para Google.'
    ],
    texto_boton: 'Cotizar Web Pro',
    es_software: 0
  },
  {
    id: 3,
    nombre: 'Plan Web Ultra',
    prefijo_precio: '',
    precio: 399990,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: '1er año hosting gratis · Luego $70.000/año · SSL',
    badge_superior: 'Corporativo',
    estilo_tarjeta: 'corporate',
    caracteristicas: [
      'Estructura corporativa completa (hasta 10 páginas + Catálogo de productos/servicios o Blog).',
      'Panel autoadministrable para gestionar catálogo, noticias o contenidos.',
      'Formularios inteligentes o cotizador web avanzado según alcance.',
      'Envío automático de leads hacia correo estructurado, planilla o CRM.',
      'SEO avanzado on-page, analítica y preparación para campañas publicitarias.',
      'Integración inicial con herramientas externas y optimización avanzada de velocidad.'
    ],
    texto_boton: 'Cotizar Web Ultra',
    es_software: 0
  },
  {
    id: 4,
    nombre: 'Reportes Automáticos, Softland y Extracción ERP',
    prefijo_precio: '',
    precio: 0,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: 'Softland ERP · ERPs personalizadas · Reportes por correo',
    badge_superior: 'ERP & Datos',
    estilo_tarjeta: 'b2b-erp',
    caracteristicas: [
      'Reportes personalizados de Softland ERP conectados de forma directa y segura.',
      'Obtención y consolidación de información desde cualquier ERP o base de datos personalizada (SQL, vistas o APIs).',
      'Envío automático de reportes programados por correo (diario, semanal o mensual en Excel, PDF o resumen ejecutivo).',
      'Informes gerenciales de ventas, márgenes, cobranza, stock crítico y KPIs sin macros lentas ni trabajo manual.',
      'Opción de tablero web en tiempo real y alertas automáticas para gerencia.'
    ],
    texto_boton: 'Cotizar reportes / ERP',
    es_software: 1
  },
  {
    id: 5,
    nombre: 'Integraciones e Intermediarios de Software',
    prefijo_precio: '',
    precio: 0,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: 'Intermediarios a medida · Automatización de procesos',
    badge_superior: 'Conectores & APIs',
    estilo_tarjeta: 'b2b-integracion',
    caracteristicas: [
      'Desarrollo de intermediarios (middleware / conectores) que hablan directamente con tu software actual sin obligarte a cambiar de sistema.',
      'Sincronización automática entre ERP, página web, e-commerce, CRM, facturación, correo y WhatsApp.',
      'Automatización de flujos internos para eliminar el doble tipeo y reducir errores humanos.',
      'Lectura y escritura controlada de datos mediante APIs, Webhooks o puentes seguros.',
      'Monitoreo, registro de eventos y mantención evolutiva opcional.'
    ],
    texto_boton: 'Cotizar integración',
    es_software: 1
  },
  {
    id: 6,
    nombre: 'Integración de Inteligencia Artificial (IA)',
    prefijo_precio: '',
    precio: 0,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: 'Agentes IA · Lectura documental · Conexión a tu software',
    badge_superior: 'IA Aplicada',
    estilo_tarjeta: 'b2b-ia',
    caracteristicas: [
      'Asistentes y agentes de IA (Web / WhatsApp) conectados a tu software o ERP para responder con datos reales (stock, estado de pedidos, precios o agendas).',
      'Lectura y extracción inteligente de documentos (PDFs, facturas, órdenes de compra o correos) para ingresarlos a tu sistema.',
      'Resúmenes gerenciales e informes automáticos redactados con IA y enviados directo a tu correo.',
      'Intermediarios inteligentes que clasifican solicitudes, derivan clientes o automatizan tareas operativas.',
      'Implementación segura, controlada y adaptada a las reglas privadas de tu empresa.'
    ],
    texto_boton: 'Cotizar integración de IA',
    es_software: 1
  },
  {
    id: 7,
    nombre: 'Software a Medida (Con IA Integrada Opcional)',
    prefijo_precio: '',
    precio: 0,
    tiene_descuento: 0,
    precio_anterior: null,
    etiqueta_descuento: '',
    subtitulo_badge: 'Sistemas web propios · IA opcional · Sin licencias por usuario',
    badge_superior: 'Software a Medida',
    estilo_tarjeta: 'b2b-software',
    caracteristicas: [
      'Sistemas web diseñados 100% para tu operación (gestión interna, órdenes de trabajo, inventario, trazabilidad o portales de clientes).',
      'Módulo de Inteligencia Artificial integrado si lo deseas (asistencia operativa, búsqueda inteligente o análisis automático).',
      'Integración nativa con Softland, ERPs personalizadas, correo corporativo y herramientas actuales.',
      'Arquitectura escalable y propiedad del desarrollo sin pago de licencias mensuales por usuario.',
      '1er año de hosting gratis si se aloja en nuestro hosting (luego $70.000/año) o despliegue en servidor propio.'
    ],
    texto_boton: 'Cotizar software a medida',
    es_software: 1
  }
];

/**
 * Proyectos semilla iniciales (se cargan automáticamente si la base está vacía)
 */
const LOGOS_CONOCIDOS = {
  'vinzer': '/assets/logos/vinzer.svg',
  'ac norte': '/assets/logos/ac-norte.svg',
  'garritas al cielo': '/assets/logos/garritas.svg',
  'santiago filtros': '/assets/logos/santiago-filtros.svg',
  'kirey lashes': '/assets/logos/kirey-lashes.svg'
};

export const HERO_MIN_PROYECTOS = 3;
export const HERO_MAX_PROYECTOS = 5;

const PROYECTOS_SEMILLA = [
  {
    id: 1,
    titulo: 'Vinzer',
    categoria: 'Software y plataformas',
    descripcion: 'Plataforma tecnológica orientada a la gestión operativa de crematorios de mascotas, centralizando procesos, seguimiento de servicios y creación de memoriales digitales.',
    etiqueta_visual: 'SaaS · Gestión Operativa',
    enlace: 'https://vinzer.cl/',
    caso_url: 'proyectos/vinzer',
    plan_sugerido: 'Software a medida (A cotizar)',
    imagenes: [],
    logo: '/assets/logos/vinzer.svg',
    orden: 1,
    destacado_hero: 1,
    activo: 1
  },
  {
    id: 2,
    titulo: 'AC Norte',
    categoria: 'Desarrollo web',
    descripcion: 'Proyecto de presencia digital corporativa para AC Norte, con estructura de servicios, identidad visual clara, diseño responsive y navegación directa.',
    etiqueta_visual: 'Sitio Corporativo',
    enlace: 'https://acnorte.cl/',
    caso_url: '/proyectos/ac-norte',
    plan_sugerido: 'Plan Web Profesional ($249.990 CLP)',
    imagenes: [],
    logo: '/assets/logos/ac-norte.svg',
    orden: 2,
    destacado_hero: 1,
    activo: 1
  },
  {
    id: 3,
    titulo: 'Garritas al Cielo',
    categoria: 'Desarrollo web',
    descripcion: 'Desarrollo de presencia digital para crematorio de mascotas, orientada a comunicar sus servicios con cercanía y acompañar a las familias desde cualquier dispositivo.',
    etiqueta_visual: 'Servicios · Mobile-First',
    enlace: 'https://crematoriogarritasalcielo.cl/',
    caso_url: 'proyectos/garritas-al-cielo',
    plan_sugerido: 'Plan Web Profesional ($249.990 CLP)',
    imagenes: [],
    logo: '/assets/logos/garritas.svg',
    orden: 3,
    destacado_hero: 1,
    activo: 1
  },
  {
    id: 4,
    titulo: 'Santiago Filtros',
    categoria: 'Desarrollo web',
    descripcion: 'Proyecto digital comercial para empresa del rubro de filtros, enfocado en presentación comercial, organización de productos o servicios y navegación responsive.',
    etiqueta_visual: 'Sitio Comercial',
    enlace: 'https://santiagofiltros.cl/',
    caso_url: 'proyectos/santiago-filtros',
    plan_sugerido: 'Plan Web Profesional ($249.990 CLP)',
    imagenes: [],
    logo: '/assets/logos/santiago-filtros.svg',
    orden: 4,
    destacado_hero: 1,
    activo: 1
  },
  {
    id: 5,
    titulo: 'Kirey Lashes',
    categoria: 'Desarrollo web',
    descripcion: 'Presencia digital para negocio especializado en belleza y pestañas, destacando identidad visual, presentación de servicios, galería y experiencia móvil.',
    etiqueta_visual: 'Belleza & Servicios',
    enlace: 'https://kireylashes.cl/',
    caso_url: 'proyectos/kirey-lashes',
    plan_sugerido: 'Plan Web Inicial ($149.990 CLP)',
    imagenes: [],
    logo: '/assets/logos/kirey-lashes.svg',
    orden: 5,
    destacado_hero: 1,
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
        logo VARCHAR(255) DEFAULT '',
        orden INT DEFAULT 0,
        destacado_hero TINYINT(1) DEFAULT 0,
        activo TINYINT(1) DEFAULT 1,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Migraciones idempotentes para tablas existentes de portafolio
    try {
      await dbPool.execute(`ALTER TABLE portafolio_proyectos ADD COLUMN logo VARCHAR(255) DEFAULT '' AFTER imagenes`);
    } catch { /* Columna ya existe */ }
    let columnaDestacadoRecienCreada = false;
    try {
      await dbPool.execute(`ALTER TABLE portafolio_proyectos ADD COLUMN destacado_hero TINYINT(1) DEFAULT 0 AFTER orden`);
      columnaDestacadoRecienCreada = true;
    } catch { /* Columna ya existe */ }

    // Insertar semilla inicial si la tabla de portafolio está vacía
    const [rows] = await dbPool.execute('SELECT COUNT(*) AS total FROM portafolio_proyectos');
    if (rows[0].total === 0) {
      for (const item of PROYECTOS_SEMILLA) {
        await dbPool.execute(
          `INSERT INTO portafolio_proyectos (titulo, categoria, descripcion, etiqueta_visual, enlace, plan_sugerido, imagenes, logo, orden, destacado_hero, activo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.titulo,
            item.categoria,
            item.descripcion,
            item.etiqueta_visual,
            item.enlace,
            item.plan_sugerido,
            JSON.stringify(item.imagenes),
            item.logo || '',
            item.orden,
            item.destacado_hero ? 1 : 0,
            item.activo
          ]
        );
      }
      console.log('✓ [MySQL]: Proyectos iniciales del portafolio cargados.');
    } else {
      // Si se acaba de migrar o todavía no hay ningún destacado en Hero, activar hasta 5 iniciales y asignar logos conocidos faltantes
      const [heroRows] = await dbPool.execute(
        'SELECT COUNT(*) AS total FROM portafolio_proyectos WHERE activo = 1 AND destacado_hero = 1'
      );
      if (columnaDestacadoRecienCreada || heroRows[0].total === 0) {
        const [existentes] = await dbPool.execute(
          'SELECT id, titulo, logo FROM portafolio_proyectos WHERE activo = 1 ORDER BY orden ASC, id ASC'
        );
        for (let i = 0; i < existentes.length; i++) {
          const proj = existentes[i];
          const tituloLower = String(proj.titulo || '').trim().toLowerCase();
          const logoDefecto = (!proj.logo && LOGOS_CONOCIDOS[tituloLower]) ? LOGOS_CONOCIDOS[tituloLower] : (proj.logo || '');
          const activarHero = i < HERO_MAX_PROYECTOS ? 1 : 0;
          await dbPool.execute(
            'UPDATE portafolio_proyectos SET logo = ?, destacado_hero = ? WHERE id = ?',
            [logoDefecto, activarHero, proj.id]
          );
        }
        console.log('✓ [MySQL]: Logos por defecto y barra Hero inicial (máx. 5) sincronizados.');
      }
    }

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS planes_servicios (
        id INT PRIMARY KEY,
        nombre VARCHAR(120) NOT NULL,
        prefijo_precio VARCHAR(30) DEFAULT '',
        precio INT NOT NULL DEFAULT 0,
        tiene_descuento TINYINT(1) DEFAULT 0,
        precio_anterior INT DEFAULT NULL,
        etiqueta_descuento VARCHAR(40) DEFAULT '',
        subtitulo_badge VARCHAR(140) DEFAULT '',
        badge_superior VARCHAR(80) DEFAULT '',
        estilo_tarjeta VARCHAR(40) DEFAULT 'standard',
        caracteristicas JSON NOT NULL,
        texto_boton VARCHAR(80) DEFAULT 'Cotizar este plan',
        es_software TINYINT(1) DEFAULT 0,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Migraciones idempotentes de columnas para soportar estilos B2B y títulos largos
    try {
      await dbPool.execute(`ALTER TABLE planes_servicios MODIFY COLUMN nombre VARCHAR(120) NOT NULL`);
      await dbPool.execute(`ALTER TABLE planes_servicios MODIFY COLUMN subtitulo_badge VARCHAR(140) DEFAULT ''`);
      await dbPool.execute(`ALTER TABLE planes_servicios MODIFY COLUMN estilo_tarjeta VARCHAR(40) DEFAULT 'standard'`);
    } catch { /* Columnas ya actualizadas */ }

    const [planesExistentes] = await dbPool.execute('SELECT id, nombre FROM planes_servicios ORDER BY id ASC');
    const idsExistentes = new Set(planesExistentes.map((r) => Number(r.id)));

    if (planesExistentes.length === 0) {
      for (const plan of PLANES_SEMILLA) {
        await dbPool.execute(
          `INSERT INTO planes_servicios (id, nombre, prefijo_precio, precio, tiene_descuento, precio_anterior, etiqueta_descuento, subtitulo_badge, badge_superior, estilo_tarjeta, caracteristicas, texto_boton, es_software)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            plan.id,
            plan.nombre,
            plan.prefijo_precio,
            plan.precio,
            plan.tiene_descuento,
            plan.precio_anterior,
            plan.etiqueta_descuento,
            plan.subtitulo_badge,
            plan.badge_superior,
            plan.estilo_tarjeta,
            JSON.stringify(plan.caracteristicas),
            plan.texto_boton,
            plan.es_software
          ]
        );
      }
      console.log('✓ [MySQL]: Los 7 planes comerciales (3 Web + 4 B2B) fueron cargados.');
    } else {
      // Migrar IDs 1..3 solo si aún conservan los nombres legacy anteriores
      const nombresLegacy = new Set(['Plan Web Inicial', 'Plan Web Profesional', 'Plan Web Empresarial']);
      const tieneLegacyWeb = planesExistentes.some((r) => [1, 2, 3].includes(Number(r.id)) && nombresLegacy.has(r.nombre));
      if (tieneLegacyWeb) {
        for (const plan of PLANES_SEMILLA.filter((p) => p.id <= 3)) {
          await dbPool.execute(
            `UPDATE planes_servicios
             SET nombre = ?, prefijo_precio = ?, precio = ?, subtitulo_badge = ?, badge_superior = ?, estilo_tarjeta = ?, caracteristicas = ?, texto_boton = ?, es_software = ?
             WHERE id = ?`,
            [
              plan.nombre,
              plan.prefijo_precio,
              plan.precio,
              plan.subtitulo_badge,
              plan.badge_superior,
              plan.estilo_tarjeta,
              JSON.stringify(plan.caracteristicas),
              plan.texto_boton,
              plan.es_software,
              plan.id
            ]
          );
        }
        console.log('✓ [MySQL]: Planes web 1..3 migrados a Normal / Pro / Ultra ($70.000/año hosting).');
      }

      // Insertar IDs 4..7 faltantes sin sobrescribir planes ya editados
      let insertadosB2b = 0;
      for (const plan of PLANES_SEMILLA.filter((p) => p.id >= 4)) {
        if (!idsExistentes.has(plan.id)) {
          await dbPool.execute(
            `INSERT INTO planes_servicios (id, nombre, prefijo_precio, precio, tiene_descuento, precio_anterior, etiqueta_descuento, subtitulo_badge, badge_superior, estilo_tarjeta, caracteristicas, texto_boton, es_software)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              plan.id,
              plan.nombre,
              plan.prefijo_precio,
              plan.precio,
              plan.tiene_descuento,
              plan.precio_anterior,
              plan.etiqueta_descuento,
              plan.subtitulo_badge,
              plan.badge_superior,
              plan.estilo_tarjeta,
              JSON.stringify(plan.caracteristicas),
              plan.texto_boton,
              plan.es_software
            ]
          );
          insertadosB2b++;
        }
      }
      if (insertadosB2b > 0) {
        console.log(`✓ [MySQL]: Se agregaron ${insertadosB2b} planes B2B (IDs 4..7).`);
      }
    }

    try {
      await dbPool.execute(`ALTER TABLE leads_contacto ADD COLUMN empresa VARCHAR(150) DEFAULT 'No especificada' AFTER nombre`);
    } catch { /* Columna ya existe */ }
    try {
      await dbPool.execute(`ALTER TABLE leads_contacto ADD COLUMN presupuesto VARCHAR(100) DEFAULT 'No especificado' AFTER servicio`);
    } catch { /* Columna ya existe */ }

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS clientes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        proyecto_id INT NULL,
        nombre_cliente VARCHAR(160) NOT NULL,
        empresa VARCHAR(160) DEFAULT '',
        sitio_web VARCHAR(255) DEFAULT '',
        telefono VARCHAR(40) DEFAULT '',
        correo VARCHAR(160) DEFAULT '',
        estado_web VARCHAR(60) NOT NULL DEFAULT 'En producción',
        tipo_servicio VARCHAR(80) NOT NULL DEFAULT 'Desarrollo Web',
        precio_sitio_clp INT UNSIGNED DEFAULT 0,
        fecha_adquisicion DATE NULL,
        frecuencia_pago VARCHAR(40) NOT NULL DEFAULT 'Anual',
        fecha_proximo_pago DATE NULL,
        precio_renovacion_clp INT UNSIGNED DEFAULT 70000,
        logo VARCHAR(255) DEFAULT '',
        imagenes JSON DEFAULT NULL,
        observaciones TEXT,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    try {
      await dbPool.execute(`ALTER TABLE clientes ADD COLUMN logo VARCHAR(255) DEFAULT '' AFTER precio_renovacion_clp`);
    } catch { /* Columna ya existe */ }
    try {
      await dbPool.execute(`ALTER TABLE clientes ADD COLUMN imagenes JSON DEFAULT NULL AFTER logo`);
    } catch { /* Columna ya existe */ }

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS clientes_bitacora (
        id INT AUTO_INCREMENT PRIMARY KEY,
        cliente_id INT NOT NULL,
        tipo VARCHAR(50) NOT NULL DEFAULT 'Nota',
        detalle TEXT NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_bitacora_cliente (cliente_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await dbPool.execute(`
      CREATE TABLE IF NOT EXISTS archivos_media (
        nombre VARCHAR(255) PRIMARY KEY,
        mime VARCHAR(80) NOT NULL DEFAULT 'image/webp',
        contenido LONGBLOB NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log('✓ [MySQL]: Tablas `leads_contacto`, `portafolio_proyectos`, `planes_servicios`, `clientes`, `clientes_bitacora` y `archivos_media` verificadas.');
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
        `INSERT INTO leads_contacto (nombre, empresa, email, telefono, servicio, presupuesto, mensaje, ip_origen, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          lead.nombre,
          lead.empresa || 'No especificada',
          lead.email,
          lead.telefono,
          lead.servicio,
          lead.presupuesto || 'No especificado',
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
  const casosConocidos = {
    'vinzer': '/proyectos/vinzer',
    'ac norte': '/proyectos/ac-norte',
    'garritas al cielo': '/proyectos/garritas-al-cielo',
    'santiago filtros': '/proyectos/santiago-filtros',
    'kirey lashes': '/proyectos/kirey-lashes'
  };
  const tituloLower = String(row.titulo || '').trim().toLowerCase();
  const rawCasoUrl = row.caso_url || row.casoUrl || casosConocidos[tituloLower] || '';
  const casoUrl = rawCasoUrl && !rawCasoUrl.startsWith('/') && !rawCasoUrl.startsWith('http')
    ? `/${rawCasoUrl}`
    : rawCasoUrl;

  return {
    id: Number(row.id),
    titulo: row.titulo,
    categoria: row.categoria,
    descripcion: row.descripcion,
    etiquetaVisual: row.etiqueta_visual || row.etiquetaVisual || 'Desarrollo a medida',
    enlace: row.enlace || '',
    casoUrl,
    planSugerido: row.plan_sugerido || row.planSugerido || 'Software a medida (A cotizar)',
    imagenes: Array.isArray(imagenes) ? imagenes.slice(0, 3) : [],
    logo: row.logo || '',
    orden: Number(row.orden || 0),
    destacadoHero: Boolean(row.destacado_hero ?? row.destacadoHero ?? false),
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
  const logoRuta = typeof datos.logo === 'string' ? datos.logo.trim() : '';
  const destacadoHeroVal = datos.destacadoHero ? 1 : 0;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [result] = await dbPool.execute(
        `INSERT INTO portafolio_proyectos (titulo, categoria, descripcion, etiqueta_visual, enlace, plan_sugerido, imagenes, logo, orden, destacado_hero, activo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          datos.titulo,
          datos.categoria,
          datos.descripcion,
          datos.etiquetaVisual,
          datos.enlace || '',
          datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
          JSON.stringify(imagenesArray),
          logoRuta,
          Number(datos.orden || 1),
          destacadoHeroVal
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
    logo: logoRuta,
    orden: Number(datos.orden || nuevoId),
    destacado_hero: destacadoHeroVal,
    activo: 1
  };
  lista.push(nuevo);
  await escribirPortafolioJsonFallback(lista);
  return normalizarProyecto(nuevo);
}

export async function actualizarProyectoPortafolio(id, datos) {
  const numId = Number(id);
  const imagenesArray = Array.isArray(datos.imagenes) ? datos.imagenes.slice(0, 3) : [];
  const logoRuta = typeof datos.logo === 'string' ? datos.logo.trim() : '';
  const destacadoHeroVal = datos.destacadoHero ? 1 : 0;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute(
        `UPDATE portafolio_proyectos
         SET titulo = ?, categoria = ?, descripcion = ?, etiqueta_visual = ?, enlace = ?, plan_sugerido = ?, imagenes = ?, logo = ?, orden = ?, destacado_hero = ?
         WHERE id = ?`,
        [
          datos.titulo,
          datos.categoria,
          datos.descripcion,
          datos.etiquetaVisual,
          datos.enlace || '',
          datos.planSugerido || 'Software a Medida (Desde $250.000 CLP)',
          JSON.stringify(imagenesArray),
          logoRuta,
          Number(datos.orden || 1),
          destacadoHeroVal,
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
    logo: logoRuta,
    orden: Number(datos.orden || lista[idx].orden || 1),
    destacado_hero: destacadoHeroVal
  };
  await escribirPortafolioJsonFallback(lista);
  return normalizarProyecto(lista[idx]);
}

export async function actualizarDestacadoHeroProyecto(id, destacadoHero) {
  const numId = Number(id);
  const destacadoVal = destacadoHero ? 1 : 0;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute(
        'UPDATE portafolio_proyectos SET destacado_hero = ? WHERE id = ?',
        [destacadoVal, numId]
      );
      return await obtenerProyectoPorId(numId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Actualizando destacado Hero en JSON fallback:', err.message);
  }

  const lista = await leerPortafolioJsonFallback();
  const idx = lista.findIndex((p) => Number(p.id) === numId);
  if (idx === -1) return null;

  lista[idx] = {
    ...lista[idx],
    destacado_hero: destacadoVal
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

      // Si quedaron menos de 3 activos en Hero y existen otros proyectos, completar automáticamente hasta 3
      const [activosRows] = await dbPool.execute(
        'SELECT COUNT(*) AS total FROM portafolio_proyectos WHERE activo = 1 AND destacado_hero = 1'
      );
      const activosHero = activosRows[0]?.total || 0;
      if (activosHero < HERO_MIN_PROYECTOS) {
        const faltantes = Math.max(1, Math.min(HERO_MIN_PROYECTOS, HERO_MIN_PROYECTOS - activosHero));
        const [candidatos] = await dbPool.execute(
          `SELECT id FROM portafolio_proyectos WHERE activo = 1 AND destacado_hero = 0 ORDER BY orden ASC, id ASC LIMIT ${faltantes}`
        );
        for (const c of candidatos) {
          await dbPool.execute('UPDATE portafolio_proyectos SET destacado_hero = 1 WHERE id = ?', [c.id]);
        }
      }
      return true;
    }
  } catch {
    // Fallback
  }

  const lista = await leerPortafolioJsonFallback();
  const filtrada = lista.filter((p) => Number(p.id) !== numId);
  const activosHero = filtrada.filter((p) => p.activo !== 0 && Boolean(p.destacado_hero ?? p.destacadoHero)).length;
  if (activosHero < HERO_MIN_PROYECTOS) {
    let faltantes = HERO_MIN_PROYECTOS - activosHero;
    const ordenados = [...filtrada]
      .filter((p) => p.activo !== 0 && !Boolean(p.destacado_hero ?? p.destacadoHero))
      .sort((a, b) => (a.orden || 0) - (b.orden || 0));
    for (const item of ordenados) {
      if (faltantes <= 0) break;
      item.destacado_hero = 1;
      faltantes--;
    }
  }
  await escribirPortafolioJsonFallback(filtrada);
  return true;
}

/* ============================================================
   GESTIÓN DE PLANES COMERCIALES (3 WEB FIJOS + 4 B2B A COTIZAR)
   ============================================================ */
async function leerPlanesJsonFallback() {
  try {
    const contenido = await fs.readFile(FALLBACK_PLANES_FILE, 'utf-8');
    const parsed = JSON.parse(contenido);
    if (Array.isArray(parsed) && parsed.length === 7) return parsed;
  } catch {
    // Crear semilla inicial
  }
  await fs.mkdir(path.dirname(FALLBACK_PLANES_FILE), { recursive: true });
  await fs.writeFile(FALLBACK_PLANES_FILE, JSON.stringify(PLANES_SEMILLA, null, 2), 'utf-8');
  return [...PLANES_SEMILLA];
}

async function escribirPlanesJsonFallback(lista) {
  await fs.mkdir(path.dirname(FALLBACK_PLANES_FILE), { recursive: true });
  await fs.writeFile(FALLBACK_PLANES_FILE, JSON.stringify(lista.slice(0, 7), null, 2), 'utf-8');
}

function normalizarPlan(row) {
  let caracteristicas = [];
  if (Array.isArray(row.caracteristicas)) {
    caracteristicas = row.caracteristicas;
  } else if (typeof row.caracteristicas === 'string' && row.caracteristicas.trim()) {
    try {
      caracteristicas = JSON.parse(row.caracteristicas);
    } catch {
      caracteristicas = [];
    }
  }

  return {
    id: Number(row.id),
    nombre: row.nombre || '',
    prefijoPrecio: row.prefijo_precio ?? row.prefijoPrecio ?? '',
    precio: Number(row.precio || 0),
    tieneDescuento: Boolean(row.tiene_descuento ?? row.tieneDescuento),
    precioAnterior: row.precio_anterior !== null && row.precio_anterior !== undefined
      ? Number(row.precio_anterior)
      : (row.precioAnterior !== null && row.precioAnterior !== undefined ? Number(row.precioAnterior) : null),
    etiquetaDescuento: row.etiqueta_descuento ?? row.etiquetaDescuento ?? '',
    subtituloBadge: row.subtitulo_badge ?? row.subtituloBadge ?? '',
    badgeSuperior: row.badge_superior ?? row.badgeSuperior ?? '',
    estiloTarjeta: row.estilo_tarjeta || row.estiloTarjeta || 'standard',
    caracteristicas: Array.isArray(caracteristicas) ? caracteristicas : [],
    textoBoton: row.texto_boton || row.textoBoton || 'Cotizar este plan',
    esSoftware: Boolean(row.es_software ?? row.esSoftware)
  };
}

export async function listarPlanes() {
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute(
        'SELECT * FROM planes_servicios WHERE id IN (1, 2, 3, 4, 5, 6, 7) ORDER BY id ASC LIMIT 7'
      );
      if (rows.length >= 3) {
        return rows.map(normalizarPlan);
      }
    }
  } catch {
    // Fallback a JSON
  }

  const lista = await leerPlanesJsonFallback();
  return lista.slice(0, 7).sort((a, b) => a.id - b.id).map(normalizarPlan);
}

export async function obtenerPlanPorId(id) {
  const numId = Number(id);
  if (!PLANES_IDS_VALIDOS.includes(numId)) return null;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute('SELECT * FROM planes_servicios WHERE id = ?', [numId]);
      if (rows[0]) return normalizarPlan(rows[0]);
    }
  } catch {
    // Fallback
  }

  const lista = await leerPlanesJsonFallback();
  const encontrado = lista.find((p) => Number(p.id) === numId);
  return encontrado ? normalizarPlan(encontrado) : null;
}

const ESTILOS_PLAN_VALIDOS = new Set([
  'normal',
  'recommended',
  'software',
  'standard',
  'featured',
  'corporate',
  'b2b-erp',
  'b2b-integracion',
  'b2b-ia',
  'b2b-software'
]);

export async function actualizarPlan(id, datos) {
  const numId = Number(id);
  if (!PLANES_IDS_VALIDOS.includes(numId)) return null;

  const caracteristicasArray = Array.isArray(datos.caracteristicas)
    ? datos.caracteristicas.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const esB2b = Boolean(datos.esSoftware || numId >= 4);
  const precioNum = esB2b ? 0 : Math.max(0, Math.round(Number(datos.precio) || 0));
  const tieneDescuento = !esB2b && datos.tieneDescuento ? 1 : 0;
  const precioAnteriorNum =
    !esB2b && tieneDescuento && datos.precioAnterior !== null && datos.precioAnterior !== '' && Number(datos.precioAnterior) > 0
      ? Math.round(Number(datos.precioAnterior))
      : null;
  const etiquetaDesc = !esB2b && tieneDescuento ? (datos.etiquetaDescuento || '').trim() : '';
  const estiloFinal = ESTILOS_PLAN_VALIDOS.has(datos.estiloTarjeta) ? datos.estiloTarjeta : 'standard';

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute(
        `UPDATE planes_servicios
         SET nombre = ?, prefijo_precio = ?, precio = ?, tiene_descuento = ?, precio_anterior = ?, etiqueta_descuento = ?, subtitulo_badge = ?, badge_superior = ?, estilo_tarjeta = ?, caracteristicas = ?, texto_boton = ?, es_software = ?
         WHERE id = ?`,
        [
          datos.nombre.trim(),
          esB2b ? '' : (datos.prefijoPrecio || '').trim(),
          precioNum,
          tieneDescuento,
          precioAnteriorNum,
          etiquetaDesc,
          (datos.subtituloBadge || '').trim(),
          (datos.badgeSuperior || '').trim(),
          estiloFinal,
          JSON.stringify(caracteristicasArray),
          (datos.textoBoton || 'Cotizar este plan').trim(),
          esB2b ? 1 : 0,
          numId
        ]
      );
      return await obtenerPlanPorId(numId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Actualizando plan en JSON fallback:', err.message);
  }

  const lista = await leerPlanesJsonFallback();
  const idx = lista.findIndex((p) => Number(p.id) === numId);
  if (idx === -1) return null;

  lista[idx] = {
    ...lista[idx],
    nombre: datos.nombre.trim(),
    prefijo_precio: esB2b ? '' : (datos.prefijoPrecio || '').trim(),
    precio: precioNum,
    tiene_descuento: tieneDescuento,
    precio_anterior: precioAnteriorNum,
    etiqueta_descuento: etiquetaDesc,
    subtitulo_badge: (datos.subtituloBadge || '').trim(),
    badge_superior: (datos.badgeSuperior || '').trim(),
    estilo_tarjeta: estiloFinal,
    caracteristicas: caracteristicasArray,
    texto_boton: (datos.textoBoton || 'Cotizar este plan').trim(),
    es_software: esB2b ? 1 : 0
  };
  await escribirPlanesJsonFallback(lista);
  return normalizarPlan(lista[idx]);
}

/* ============================================================
   GESTIÓN DE CLIENTES, RENOVACIONES Y BITÁCORA
   ============================================================ */
const CLIENTES_RESPALDO_PATH = path.join(__dirname, '..', 'database', 'clientes_respaldo.json');

async function leerClientesJsonFallback() {
  try {
    const raw = await fs.readFile(CLIENTES_RESPALDO_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      clientes: Array.isArray(parsed?.clientes) ? parsed.clientes : [],
      bitacora: Array.isArray(parsed?.bitacora) ? parsed.bitacora : []
    };
  } catch {
    return { clientes: [], bitacora: [] };
  }
}

async function escribirClientesJsonFallback(data) {
  await fs.mkdir(path.dirname(CLIENTES_RESPALDO_PATH), { recursive: true });
  await fs.writeFile(CLIENTES_RESPALDO_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function formatearFechaIso(val) {
  if (!val) return '';
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return '';
    return val.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return '';
}

function parsearImagenesCliente(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).slice(0, 3);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(Boolean).slice(0, 3) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizarCliente(row) {
  return {
    id: Number(row.id),
    proyectoId: row.proyecto_id ? Number(row.proyecto_id) : null,
    proyectoTitulo: row.proyecto_titulo || '',
    nombreCliente: row.nombre_cliente || '',
    empresa: row.empresa || '',
    sitioWeb: row.sitio_web || '',
    telefono: row.telefono || '',
    correo: row.correo || '',
    estadoWeb: row.estado_web || 'En producción',
    tipoServicio: row.tipo_servicio || 'Desarrollo Web',
    precioSitioClp: Number(row.precio_sitio_clp || 0),
    fechaAdquisicion: formatearFechaIso(row.fecha_adquisicion),
    frecuenciaPago: row.frecuencia_pago || 'Anual',
    fechaProximoPago: formatearFechaIso(row.fecha_proximo_pago),
    precioRenovacionClp: Number(row.precio_renovacion_clp ?? 70000),
    logo: row.logo || '',
    imagenes: parsearImagenesCliente(row.imagenes),
    observaciones: row.observaciones || '',
    totalBitacora: Number(row.total_bitacora || 0),
    ultimaNota: row.ultima_nota || '',
    creadoEn: row.creado_en || null,
    actualizadoEn: row.actualizado_en || null
  };
}

function calcularProximaFecha(fechaBaseIso, frecuencia) {
  const baseStr = formatearFechaIso(fechaBaseIso) || new Date().toISOString().slice(0, 10);
  const [y, m, d] = baseStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const freq = String(frecuencia || 'Anual').toLowerCase();

  if (freq.includes('mensual')) {
    dt.setUTCMonth(dt.getUTCMonth() + 1);
  } else if (freq.includes('trimestral')) {
    dt.setUTCMonth(dt.getUTCMonth() + 3);
  } else if (freq.includes('semestral')) {
    dt.setUTCMonth(dt.getUTCMonth() + 6);
  } else if (freq.includes('único') || freq.includes('unico') || freq.includes('sin')) {
    return null;
  } else {
    dt.setUTCFullYear(dt.getUTCFullYear() + 1);
  }
  return dt.toISOString().slice(0, 10);
}

export async function listarClientes() {
  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute(`
        SELECT c.*,
               p.titulo AS proyecto_titulo,
               (SELECT COUNT(*) FROM clientes_bitacora b WHERE b.cliente_id = c.id) AS total_bitacora,
               (SELECT b2.detalle FROM clientes_bitacora b2 WHERE b2.cliente_id = c.id ORDER BY b2.creado_en DESC, b2.id DESC LIMIT 1) AS ultima_nota
        FROM clientes c
        LEFT JOIN portafolio_proyectos p ON p.id = c.proyecto_id
        ORDER BY
          CASE WHEN c.fecha_proximo_pago IS NULL THEN 1 ELSE 0 END ASC,
          c.fecha_proximo_pago ASC,
          c.id DESC
      `);
      return rows.map(normalizarCliente);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Listando clientes desde fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  return fb.clientes
    .map((c) => {
      const notas = fb.bitacora.filter((b) => Number(b.cliente_id) === Number(c.id));
      const ultima = notas.length ? notas[notas.length - 1].detalle : '';
      return normalizarCliente({ ...c, total_bitacora: notas.length, ultima_nota: ultima });
    })
    .sort((a, b) => Number(b.id) - Number(a.id));
}

export async function obtenerClientePorId(id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute(
        `SELECT c.*,
                p.titulo AS proyecto_titulo,
                (SELECT COUNT(*) FROM clientes_bitacora b WHERE b.cliente_id = c.id) AS total_bitacora
         FROM clientes c
         LEFT JOIN portafolio_proyectos p ON p.id = c.proyecto_id
         WHERE c.id = ? LIMIT 1`,
        [numId]
      );
      if (rows.length > 0) return normalizarCliente(rows[0]);
      return null;
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Leyendo cliente desde fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const found = fb.clientes.find((c) => Number(c.id) === numId);
  return found ? normalizarCliente(found) : null;
}

function construirPayloadCliente(datos, esCreacion = false) {
  const fechaAdq = formatearFechaIso(datos.fechaAdquisicion) || null;
  const frecuencia = (datos.frecuenciaPago || 'Anual').trim();
  const esPagoUnico = frecuencia.toLowerCase().includes('único') || frecuencia.toLowerCase().includes('unico');

  let fechaProx = null;
  if (!esPagoUnico) {
    fechaProx =
      formatearFechaIso(datos.fechaProximoPago) ||
      (esCreacion && fechaAdq ? calcularProximaFecha(fechaAdq, frecuencia) : null);
  }

  return {
    proyecto_id: datos.proyectoId ? Number(datos.proyectoId) : null,
    nombre_cliente: (datos.nombreCliente || '').trim(),
    empresa: (datos.empresa || '').trim(),
    sitio_web: (datos.sitioWeb || '').trim(),
    telefono: (datos.telefono || '').trim(),
    correo: (datos.correo || '').trim(),
    estado_web: (datos.estadoWeb || 'En producción').trim(),
    tipo_servicio: (datos.tipoServicio || 'Desarrollo Web').trim(),
    precio_sitio_clp: Math.max(0, Math.round(Number(datos.precioSitioClp || 0))),
    fecha_adquisicion: fechaAdq,
    frecuencia_pago: frecuencia,
    fecha_proximo_pago: fechaProx,
    precio_renovacion_clp: esPagoUnico ? 0 : Math.max(0, Math.round(Number(datos.precioRenovacionClp ?? 70000))),
    logo: (datos.logo || '').trim(),
    imagenes: parsearImagenesCliente(datos.imagenes),
    observaciones: (datos.observaciones || '').trim()
  };
}

export async function crearCliente(datos) {
  const payload = construirPayloadCliente(datos, true);

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [res] = await dbPool.execute(
        `INSERT INTO clientes
          (proyecto_id, nombre_cliente, empresa, sitio_web, telefono, correo, estado_web, tipo_servicio,
           precio_sitio_clp, fecha_adquisicion, frecuencia_pago, fecha_proximo_pago, precio_renovacion_clp,
           logo, imagenes, observaciones)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          payload.proyecto_id,
          payload.nombre_cliente,
          payload.empresa,
          payload.sitio_web,
          payload.telefono,
          payload.correo,
          payload.estado_web,
          payload.tipo_servicio,
          payload.precio_sitio_clp,
          payload.fecha_adquisicion,
          payload.frecuencia_pago,
          payload.fecha_proximo_pago,
          payload.precio_renovacion_clp,
          payload.logo,
          JSON.stringify(payload.imagenes),
          payload.observaciones
        ]
      );
      await agregarBitacoraCliente(res.insertId, 'Nota', `Cliente registrado (${payload.tipo_servicio} · ${payload.estado_web}).`);
      return await obtenerClientePorId(res.insertId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Creando cliente en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const nextId = fb.clientes.reduce((max, c) => Math.max(max, Number(c.id || 0)), 0) + 1;
  const nuevo = { id: nextId, ...payload, creado_en: new Date().toISOString() };
  fb.clientes.push(nuevo);
  fb.bitacora.push({
    id: Date.now(),
    cliente_id: nextId,
    tipo: 'Nota',
    detalle: `Cliente registrado (${payload.tipo_servicio} · ${payload.estado_web}).`,
    creado_en: new Date().toISOString()
  });
  await escribirClientesJsonFallback(fb);
  return normalizarCliente(nuevo);
}

export async function actualizarCliente(id, datos) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;

  const payload = construirPayloadCliente(datos, false);

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute(
        `UPDATE clientes SET
          proyecto_id = ?, nombre_cliente = ?, empresa = ?, sitio_web = ?, telefono = ?, correo = ?,
          estado_web = ?, tipo_servicio = ?, precio_sitio_clp = ?, fecha_adquisicion = ?,
          frecuencia_pago = ?, fecha_proximo_pago = ?, precio_renovacion_clp = ?,
          logo = ?, imagenes = ?, observaciones = ?
         WHERE id = ?`,
        [
          payload.proyecto_id,
          payload.nombre_cliente,
          payload.empresa,
          payload.sitio_web,
          payload.telefono,
          payload.correo,
          payload.estado_web,
          payload.tipo_servicio,
          payload.precio_sitio_clp,
          payload.fecha_adquisicion,
          payload.frecuencia_pago,
          payload.fecha_proximo_pago,
          payload.precio_renovacion_clp,
          payload.logo,
          JSON.stringify(payload.imagenes),
          payload.observaciones,
          numId
        ]
      );
      return await obtenerClientePorId(numId);
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Actualizando cliente en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const idx = fb.clientes.findIndex((c) => Number(c.id) === numId);
  if (idx === -1) return null;
  fb.clientes[idx] = { ...fb.clientes[idx], ...payload, actualizado_en: new Date().toISOString() };
  await escribirClientesJsonFallback(fb);
  return normalizarCliente(fb.clientes[idx]);
}

export async function eliminarCliente(id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute('DELETE FROM clientes_bitacora WHERE cliente_id = ?', [numId]);
      const [res] = await dbPool.execute('DELETE FROM clientes WHERE id = ?', [numId]);
      return res.affectedRows > 0;
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Eliminando cliente en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const prevLen = fb.clientes.length;
  fb.clientes = fb.clientes.filter((c) => Number(c.id) !== numId);
  fb.bitacora = fb.bitacora.filter((b) => Number(b.cliente_id) !== numId);
  await escribirClientesJsonFallback(fb);
  return fb.clientes.length < prevLen;
}

export async function listarBitacoraCliente(clienteId) {
  const numId = Number(clienteId);
  if (!Number.isInteger(numId) || numId <= 0) return [];

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [rows] = await dbPool.execute(
        'SELECT id, cliente_id, tipo, detalle, creado_en FROM clientes_bitacora WHERE cliente_id = ? ORDER BY creado_en DESC, id DESC',
        [numId]
      );
      return rows.map((r) => ({
        id: Number(r.id),
        clienteId: Number(r.cliente_id),
        tipo: r.tipo,
        detalle: r.detalle,
        creadoEn: r.creado_en
      }));
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Leyendo bitácora en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  return fb.bitacora
    .filter((b) => Number(b.cliente_id) === numId)
    .sort((a, b) => Number(b.id) - Number(a.id))
    .map((r) => ({
      id: Number(r.id),
      clienteId: Number(r.cliente_id),
      tipo: r.tipo,
      detalle: r.detalle,
      creadoEn: r.creado_en
    }));
}

export async function agregarBitacoraCliente(clienteId, tipo = 'Nota', detalle = '') {
  const numId = Number(clienteId);
  const texto = String(detalle || '').trim();
  if (!Number.isInteger(numId) || numId <= 0 || !texto) return null;

  const tipoLimpio = String(tipo || 'Nota').trim().slice(0, 50);

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [res] = await dbPool.execute(
        'INSERT INTO clientes_bitacora (cliente_id, tipo, detalle) VALUES (?, ?, ?)',
        [numId, tipoLimpio, texto]
      );
      return { id: res.insertId, clienteId: numId, tipo: tipoLimpio, detalle: texto, creadoEn: new Date().toISOString() };
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Agregando bitácora en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const nextId = fb.bitacora.reduce((max, b) => Math.max(max, Number(b.id || 0)), 0) + 1;
  const item = { id: nextId, cliente_id: numId, tipo: tipoLimpio, detalle: texto, creado_en: new Date().toISOString() };
  fb.bitacora.push(item);
  await escribirClientesJsonFallback(fb);
  return { id: nextId, clienteId: numId, tipo: tipoLimpio, detalle: texto, creadoEn: item.creado_en };
}

export async function eliminarBitacoraItem(entryId) {
  const numId = Number(entryId);
  if (!Number.isInteger(numId) || numId <= 0) return false;

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      const [res] = await dbPool.execute('DELETE FROM clientes_bitacora WHERE id = ?', [numId]);
      return res.affectedRows > 0;
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Eliminando bitácora en fallback:', err.message);
  }

  const fb = await leerClientesJsonFallback();
  const prev = fb.bitacora.length;
  fb.bitacora = fb.bitacora.filter((b) => Number(b.id) !== numId);
  await escribirClientesJsonFallback(fb);
  return fb.bitacora.length < prev;
}

export async function registrarPagoCliente(id, montoClp, notaExtra = '') {
  const cliente = await obtenerClientePorId(id);
  if (!cliente) return null;

  const monto = Number.isFinite(Number(montoClp)) ? Math.round(Number(montoClp)) : cliente.precioRenovacionClp;
  const baseFecha = cliente.fechaProximoPago || new Date().toISOString().slice(0, 10);
  const nuevaProximaFecha = calcularProximaFecha(baseFecha, cliente.frecuenciaPago);

  try {
    const dbPool = await obtenerPool();
    if (dbPool) {
      await dbPool.execute('UPDATE clientes SET fecha_proximo_pago = ? WHERE id = ?', [nuevaProximaFecha, cliente.id]);
    } else {
      const fb = await leerClientesJsonFallback();
      const idx = fb.clientes.findIndex((c) => Number(c.id) === cliente.id);
      if (idx !== -1) {
        fb.clientes[idx].fecha_proximo_pago = nuevaProximaFecha;
        await escribirClientesJsonFallback(fb);
      }
    }
  } catch (err) {
    console.warn('⚠️ [MySQL]: Actualizando próxima fecha de pago:', err.message);
  }

  const montoTxt = `$${Number(monto || 0).toLocaleString('es-CL')} CLP`;
  const proxTxt = nuevaProximaFecha ? ` Próximo cobro: ${nuevaProximaFecha}.` : '';
  const detalle = `Pago registrado por ${montoTxt} (${cliente.frecuenciaPago}).${proxTxt}${notaExtra ? ` ${notaExtra.trim()}` : ''}`;
  await agregarBitacoraCliente(cliente.id, 'Pago / Renovación', detalle);

  return await obtenerClientePorId(cliente.id);
}

/* ============================================================
   RESPALDO PERSISTENTE DE IMÁGENES WEBP / SVG EN MYSQL
   ============================================================ */
export async function guardarArchivoMediaDb(nombre, mime, buffer) {
  try {
    const dbPool = await obtenerPool();
    if (!dbPool || !nombre || !buffer) return false;
    await dbPool.execute(
      `INSERT INTO archivos_media (nombre, mime, contenido)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE mime = VALUES(mime), contenido = VALUES(contenido)`,
      [String(nombre).slice(0, 255), String(mime || 'image/webp').slice(0, 80), buffer]
    );
    return true;
  } catch (err) {
    console.warn('⚠️ [MySQL]: No se pudo respaldar media en BD:', err.message);
    return false;
  }
}

export async function obtenerArchivoMediaDb(nombre) {
  try {
    const dbPool = await obtenerPool();
    if (!dbPool || !nombre) return null;
    const [rows] = await dbPool.execute(
      'SELECT mime, contenido FROM archivos_media WHERE nombre = ? LIMIT 1',
      [String(nombre).slice(0, 255)]
    );
    if (rows.length === 0) return null;
    return { mime: rows[0].mime, contenido: rows[0].contenido };
  } catch {
    return null;
  }
}

export async function eliminarArchivoMediaDb(nombre) {
  try {
    const dbPool = await obtenerPool();
    if (!dbPool || !nombre) return false;
    await dbPool.execute('DELETE FROM archivos_media WHERE nombre = ?', [String(nombre).slice(0, 255)]);
    return true;
  } catch {
    return false;
  }
}

export async function obtenerEstadoMysql() {
  try {
    const dbPool = await obtenerPool();
    if (!dbPool) {
      return { conectado: false, modo: 'json-fallback' };
    }
    await dbPool.execute('SELECT 1 AS ok');
    return {
      conectado: true,
      modo: 'mysql',
      database: process.env.DB_NAME || 'diegoluque_db'
    };
  } catch (err) {
    return {
      conectado: false,
      modo: 'json-fallback',
      error: err.message
    };
  }
}
