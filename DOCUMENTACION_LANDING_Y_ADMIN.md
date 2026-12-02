# Documentación Funcional, Comercial y Técnica — `diegoluque.cl`

Documento de referencia completo sobre el **propósito, funcionamiento, arquitectura y flujos** de la **Landing Page pública (`/`)** y del **Panel Autoadministrable (`/admin`)** de **Diego Luque**.

---

## Tabla de Contenidos

1. [Arquitectura General del Sistema](#1-arquitectura-general-del-sistema)
2. [PARTE I — Landing Page (`/` / `frontend/index.html`)](#2-parte-i--landing-page--frontendindexhtml)
   - [2.1 Objetivo Estratégico y Comercial](#21-objetivo-estratégico-y-comercial)
   - [2.2 Recorrido Narrativo y Mapa de Secciones](#22-recorrido-narrativo-y-mapa-de-secciones)
   - [2.3 Detalle Sección por Sección (Qué hace y para qué sirve)](#23-detalle-sección-por-sección-qué-hace-y-para-qué-sirve)
   - [2.4 Funcionalidades Transversales del Frontend](#24-funcionalidades-transversales-del-frontend)
   - [2.5 SEO Técnico, URLs Limpias y Subpáginas](#25-seo-técnico-urls-limpias-y-subpáginas)
3. [PARTE II — Panel Autoadministrable (`/admin` / `frontend/admin.html`)](#3-parte-ii--panel-autoadministrable-admin-frontendadminhtml)
   - [3.1 Objetivo del Panel Admin](#31-objetivo-del-panel-admin)
   - [3.2 Autenticación Persistente y Seguridad (JWT HS256)](#32-autenticación-persistente-y-seguridad-jwt-hs256)
   - [3.3 Pestaña 1: Gestión del Portafolio de Proyectos](#33-pestaña-1-gestión-del-portafolio-de-proyectos)
   - [3.4 Pestaña 2: Planes y Precios (3 Fijos) + Análisis PDF](#34-pestaña-2-planes-y-precios-3-fijos--análisis-pdf)
   - [3.5 Pestaña 3: Leads Recibidos (MySQL)](#35-pestaña-3-leads-recibidos-mysql)
4. [Modelo de Datos y Respaldo Híbrido (MySQL + JSON Fallback)](#4-modelo-de-datos-y-respaldo-híbrido-mysql--json-fallback)
5. [Mapa Completo de Endpoints API](#5-mapa-completo-de-endpoints-api)

---

## 1. Arquitectura General del Sistema

El proyecto funciona como una aplicación web unificada sobre **Node.js (v20.9+)** y **Express 5**, sirviendo tanto el frontend estático optimizado como las APIs REST dinámicas conectadas a **MySQL** (con respaldo automático en JSON si MySQL no está disponible).

- **Servidor principal:** `server.js`
- **Frontend público:** `frontend/index.html`, `frontend/css/` (`variables.css`, `base.css`, `components.css`, `responsive.css`, `blog.css`), `frontend/js/` (`theme.js`, `config.js`, `main.js`, `contacto.js`)
- **Panel administrativo:** `frontend/admin.html` + `frontend/js/admin.js`
- **Backend / APIs:** `src/auth.js`, `src/db.js`, `src/imagenes.js`, `src/pdfPlanes.js`, `src/correo.js`, `src/bots.js`, `src/routes/` (`portafolio.js`, `planes.js`, `contacto.js`)
- **Almacenamiento multimedia:** `uploads/portafolio/` (imágenes WebP 4:3 de proyectos y logos optimizados) y `frontend/assets/` (recursos estáticos propios de la marca)

---

## 2. PARTE I — Landing Page (`/` / `frontend/index.html`)

### 2.1 Objetivo Estratégico y Comercial

El objetivo de la landing page es **convertir visitantes (dueños de negocios, gerentes, profesionales y PYMEs) en consultas comerciales calificadas** (vía formulario o WhatsApp directo), comunicando una propuesta clara en pocos segundos:

> *Diego Luque no solo programa páginas web; analiza los procesos reales de cada empresa para construir sitios web, software a medida, integraciones y automatizaciones con IA que resuelven problemas operativos.*

Objetivos específicos que cumple la página:
1. **Posicionamiento de marca personal** desde Iquique hacia todo Chile.
2. **Demostración tangible de experiencia** mediante proyectos reales cargados dinámicamente desde base de datos.
3. **Diferenciación clara entre servicios** (qué se desarrolla) y **soluciones por industria** (para qué tipo de negocio aplica).
4. **Transparencia comercial** separando planes web de precio fijo (CLP) frente a desarrollos de software/automatización a cotizar.
5. **Captación directa sin fricción** con múltiples puntos de entrada a contacto y pre-selección automática del servicio según lo que el usuario estaba viendo.

---

### 2.2 Recorrido Narrativo y Mapa de Secciones

La página está ordenada para guiar al visitante por una historia comercial lógica de principio a fin:

| Orden | ID de Sección | Nombre | Rol en el embudo de conversión |
| :--- | :--- | :--- | :--- |
| **0** | Header flotante | Barra de navegación + selector de tema | Navegación rápida y acceso directo a *Solicitar cotización* |
| **1** | `#hero` | **Hero Principal + Barra de Clientes** | Captar atención en 3 segundos, mostrar propuesta de valor y prueba social |
| **1.1** | `.trust-strip` | **Indicadores de Capacidad** | Reforzar cobertura, sectores, stack moderno e identidad regional |
| **2** | `#nosotros` | **Diferenciación & Enfoque** | Explicar *cómo piensas* los problemas antes de programar + ecosistema técnico |
| **3** | `#portafolio` | **Portafolio de Proyectos** | Prueba real de trabajo con casos navegables, fotos WebP y filtros |
| **4** | `#servicios` | **Soluciones Tecnológicas** | Qué servicios concretos ofreces (Web, Software a medida, Automatización/IA) |
| **5** | `#software` | **Soluciones por Industria** | En qué rubros aplicas el software + CTA de evaluación |
| **6** | `#planes` | **Precios y Planes Comerciales** | Oferta comercial transparente en CLP + servicios a cotizar + condiciones |
| **7** | `#proceso` | **Metodología de Trabajo** | Reducir incertidumbre mostrando las 5 etapas del proyecto |
| **8** | `#sobre-mi` | **Sobre Mí** | Conexión humana y profesional con Diego Luque |
| **9** | `#blog` | **Blog & Guías SEO** | Autoridad temática, captación orgánica (SEO/GEO) y educación al cliente |
| **10** | `#faq` | **Preguntas Frecuentes** | Resolver objeciones comunes antes de escribir |
| **11** | `#contacto` | **Contacto Directo & Formulario** | Conversión final (WhatsApp + envío de lead a MySQL y correo) |
| **12** | `footer` | **Pie de página** | Navegación secundaria, enlaces y datos de contacto |

---

### 2.3 Detalle Sección por Sección (Qué hace y para qué sirve)

#### 0. Header Flotante (`site-header`) y Drawer Móvil
- **Qué hace:** Dock superior con glassmorphism que se adapta al hacer scroll (`.scrolled`) y resalta automáticamente la sección visible en pantalla (`active`).
- **Componentes:**
  - Isotipo oficial `LOGO-DL.webp` + título *Diego Luque* (*Desarrollo · Software · IA*).
  - Menú desktop: `Inicio`, `Sobre mí`, `Portafolio`, `Servicios`, `Precios`, `Blog`, `Contacto`.
  - Selector de tema **Claro / Oscuro** (`js/theme.js`) sincronizado con `localStorage` (`dl-theme`) y preferencia del sistema operativo.
  - Botón CTA **`Solicitar cotización →`** hacia `#contacto`.
  - En móviles (`<= 1024px`), se transforma en un menú lateral deslizante (`.mobile-drawer`) con cierre por botón, overlay o tecla `Escape`.

#### 1. Hero Principal (`#hero`)
- **Qué hace:** Presenta el mensaje central (*"Desarrollo web, software y automatización para empresas que quieren crecer."*) sobre la imagen `hero-main.webp` (y `hero-main-mobile.webp` en móvil).
- **Elementos clave:**
  - Badge de ubicación: *Desde Iquique para todo Chile*.
  - 4 tarjetas flotantes (*Automatización*, *IA*, *Software*, *Web*) destacando visualmente *Automatización*.
  - 2 CTAs: **`Solicitar cotización →`** (`#contacto`) y **`▶ Ver proyectos`** (`#portafolio`).
  - **Barra inferior dinámica (`#hero-featured-logos`):** Se hidrata en vivo desde `/api/portafolio` mostrando **entre 3 y 5 proyectos activados desde `/admin`**, cada uno con su **logo** y nombre en tipografía corporativa itálica (`Montserrat` Italic). Al hacer clic, lleva a `#portafolio`.

#### 1.1 Franja de Confianza (`.trust-strip`)
- **Qué hace:** Resume en 4 tarjetas con borde luminoso celeste/azul eléctrico los pilares operativos: *Proyectos en Producción*, *Sectores Diversos*, *Stack Moderno* y *Tarapacá & Todo Chile*.

#### 2. Diferenciación & Enfoque (`#nosotros`)
- **Qué hace:** Comunica la filosofía de trabajo (*"No desarrollo por desarrollar. Creo tecnología que resuelve problemas."*) en composición de dos columnas:
  - **Columna izquierda:** Propuesta de valor + 4 pilares interactivos (*Análisis de necesidades*, *Soluciones personalizadas*, *Integración tecnológica*, *Acompañamiento y evolución*).
  - **Columna derecha:** Panel interactivo de **Arquitectura de Solución** que representa el flujo:
    `01. Sistemas y datos` (*Bases de datos, APIs, ERP*) → `02. Integraciones y automatización` (*Automatizaciones, Inteligencia artificial*) → `03. Resultados y gestión` (*Dashboards y reportes*).
  - **Microinteracción (`initArchitectureEcosystem` en `main.js`):** Al pasar el cursor o enfocar cualquiera de los 4 pilares de la izquierda, se ilumina la etapa correspondiente del ecosistema en la derecha (y viceversa).
  - **Franja inferior:** Ubicación (*Iquique, Chile · Atención remota y presencial · Proyectos en todo Chile*) + CTAs **`Hablemos de tu proyecto`** y **`Ver proyectos realizados`**.

#### 3. Portafolio de Proyectos (`#portafolio`)
- **Qué hace:** Muestra los proyectos reales almacenados en MySQL (o `portafolio_respaldo.json` / `CONFIG.portafolio` si falla la red).
- **Funcionalidades técnicas (`initPortfolio` en `main.js`):**
  - **Filtros por categoría:** `Todos`, `Desarrollo web`, `Software y plataformas`, `Automatización`.
  - **Paginación automática:** Máximo **6 proyectos por página** (`ITEMS_POR_PAGINA = 6`).
  - **Galería interna por tarjeta:** Hasta **3 fotografías WebP 4:3** por proyecto con botones anterior/siguiente y puntos indicadores. Si un proyecto no tiene fotos subidas, renderiza un mockup SVG limpio acorde a su categoría.
  - **Acciones por proyecto:** Enlace al caso de estudio (`/proyectos/...`) si existe, enlace al sitio en producción (`enlace`) o botón de cotización contextual que pre-selecciona el servicio en el formulario.

#### 4. Soluciones Tecnológicas / Servicios (`#servicios`)
- **Qué hace:** Presenta los 3 servicios principales en tarjetas de igual altura con borde luminoso animado (`@property --service-border-angle`) e identidad cromática diferenciada:
  1. **Desarrollo web** (celeste/azul eléctrico) + ilustración `desarrollo-web.webp` → CTA **`Ver planes de desarrollo web`** (`#planes`).
  2. **Software a medida** (índigo/azul) + ilustración `software-a-medida.webp` → CTA **`Cotizar software a medida`** (`#contacto`, pre-selecciona *Software a medida*).
  3. **Automatización e inteligencia artificial** (verde turquesa destacado) + ilustración `automatizacion-ia.webp` → CTA **`Automatizar mi negocio`** (`#contacto`).

#### 5. Soluciones por Industria (`#software`)
- **Qué hace:** Traduce las capacidades técnicas a **rubros específicos** para que el visitante se identifique con su industria:
  - *Crematorios de mascotas*
  - *Finanzas y contabilidad*
  - *Colegios e instituciones educativas*
  - *Ventas B2B*
- **Diseño:** Cada tarjeta incluye ícono Lucide, descripción orientada a negocio y una mini-representación esquemática de software (flujo de trazabilidad, barras de reporte financiero, módulos internos, embudo B2B).
- **Cierre:** Banner CTA *«¿Qué cambiarías de la forma en que trabaja tu empresa?»* con botón **`Quiero mejorar mi negocio`** hacia `#contacto`.

#### 6. Planes y Precios (`#planes`)
- **Qué hace:** Hidrata en tiempo real los **3 planes comerciales fijos** desde `GET /api/planes` (`initPlanes` en `main.js`), manteniendo fallback visual en el HTML si el servidor no responde:
  - **Plan Web Inicial:** `$149.990 CLP`
  - **Plan Web Profesional (Recomendado):** `$249.990 CLP`
  - **Plan Web Empresarial (Corporativo):** `$399.990 CLP`
- **Soporte dinámico de ofertas:** Si en `/admin` se activa un descuento en cualquier plan, la tarjeta muestra automáticamente el precio anterior tachado, la etiqueta de oferta (ej. `20% OFF`) y el precio final actualizado.
- **Bloque "A cotizar":** Separa explícitamente *Software a medida* y *Automatización e inteligencia artificial* como proyectos evaluados según alcance.
- **Transparencia comercial:** Caja de renovación de hosting referencial (`$60.000 CLP anuales`), enlace a condiciones completas (`/precios`) y listado de condiciones tributarias/dominio/mantenimiento.
- **Acción de botones:** Cada botón abre WhatsApp con un mensaje prellenado con el nombre y precio del plan, y además pre-selecciona el tipo de servicio en el formulario.

#### 7. Metodología de Trabajo (`#proceso`)
- **Qué hace:** Explica el flujo de trabajo en **5 etapas numeradas** (`01. Análisis`, `02. Planificación`, `03. Desarrollo`, `04. Implementación`, `05. Acompañamiento`) + aviso de evaluación sin costo para software a medida y automatización.

#### 8. Sobre Mí (`#sobre-mi`)
- **Qué hace:** Humaniza la marca personal presentando la forma de pensar y trabajar de Diego Luque, acompañada de una tarjeta de perfil con el logo oficial (`LOGO-DL.webp`), 4 atributos clave (*Desarrollo y pensamiento tecnológico*, *Análisis de procesos empresariales*, *Integración de plataformas*, *Automatización y soluciones con IA*) y enlace directo a contacto.

#### 9. Blog & Guías SEO (`#blog`)
- **Qué hace:** Muestra los 3 artículos estratégicos principales orientados a posicionamiento orgánico en Google y motores generativos (GEO), con enlace al índice completo `/blog/`.

#### 10. Preguntas Frecuentes (`#faq`)
- **Qué hace:** Acordeón interactivo (`initFaqAccordion` en `main.js`) filtrado por 3 pestañas (`Desarrollo web`, `Software`, `Automatización`) con 17 preguntas reales sobre precios, plazos, hosting, dominios, bases de datos, integraciones e IA.

#### 11. Contacto Directo & Formulario (`#contacto`)
- **Qué hace:** Ofrece dos canales complementarios:
  - **Canal rápido:** Tarjeta lateral con ubicación, correo (`contacto@diegoluque.cl`), WhatsApp (`+56 9 8239 5940`) y botón directo **`Escribirme por WhatsApp`**.
  - **Formulario web (`#contact-form`):** Campos `Nombre *`, `Empresa`, `Correo electrónico *`, `WhatsApp (opcional)`, `Tipo de proyecto` (*Desarrollo web, Software a medida, Automatización, Inteligencia artificial, Integración de sistemas, Otro*), `Presupuesto estimado (opcional)` y `Descripción de la necesidad *`.
  - **Flujo al enviar (`js/contacto.js` → `POST /api/contacto`):**
    1. Valida campos en frontend y bloquea doble envío.
    2. Incluye campo oculto anti-spam (`website` honeypot).
    3. Guarda el lead en la tabla `leads_contacto` de MySQL (o `database/leads_respaldo.json`).
    4. Envía notificación por correo vía Nodemailer (`src/correo.js`).
    5. Muestra notificación toast flotante de confirmación o error.

---

### 2.4 Funcionalidades Transversales del Frontend

- **Modo Claro / Oscuro (`js/theme.js`):** Carga en `<head>` antes del render para evitar parpadeos (Anti-FOUC). Aplica `data-theme="light"` o `data-theme="dark"` en `<html>`.
- **Botón flotante de WhatsApp (`.whatsapp-float`):** Enlace permanente en todas las páginas, sincronizado con `CONFIG.contacto.whatsappNumero`.
- **Sincronización de datos (`initContactDataSync`):** Actualiza teléfonos, correos y año del copyright automáticamente desde `frontend/js/config.js`.
- **Seguridad XSS en renderizado:** Todas las inserciones dinámicas desde APIs pasan por `escapeHtml()`.

---

### 2.5 SEO Técnico, URLs Limpias y Subpáginas

Configurado en `server.js`:
- **Redirección 301 canónica de `www.` → sin `www`**.
- **Redirección 301 canónica de `*.html` → URLs limpias** (ej. `/precios.html` → `/precios`, `/index.html` → `/`), sirviendo archivos estáticos con `extensions: ['html']`.
- **Página 404 real (`frontend/404.html`):** Evita Soft-404 devolviendo código HTTP `404`.
- **Caché diferenciada:** 7 días `immutable` para imágenes/fuentes, `no-cache` en desarrollo para JS/CSS y `no-cache` para HTML.
- **Datos estructurados JSON-LD:** `WebSite`, `Person` y `ProfessionalService` en `index.html`.
- **Subpáginas dedicadas:** Servicios (`/desarrollo-web`, `/software-a-medida`, `/automatizacion-empresarial`, etc.), casos de estudio (`/proyectos/...`), `/precios`, `/sobre-mi`, `/contacto`, `/blog/`.

---

## 3. PARTE II — Panel Autoadministrable (`/admin` / `frontend/admin.html`)

### 3.1 Objetivo del Panel Admin

El panel `/admin` permite al administrador (Diego Luque) **gestionar en tiempo real el contenido comercial y los prospectos del sitio sin tocar código**, centralizando:
1. Los **proyectos del portafolio** (textos, orden, fotos WebP 4:3 con encuadre personalizado y logos).
2. La **barra destacada del Hero** (selección controlada de mínimo 3 y máximo 5 proyectos visibles en portada).
3. Los **3 planes comerciales y sus precios/ofertas** reflejados al instante en la web pública, además de la generación de un **reporte PDF ejecutivo**.
4. La consulta de **leads y cotizaciones recibidas** desde el formulario de contacto.

El panel cuenta además con **Modo Claro / Modo Oscuro** integrado en la barra superior (`theme-switcher`), identidad oficial (`LOGO-DL.webp`) y navegación por pestañas segmentadas que recuerdan la pestaña activa al recargar (`sessionStorage`).

---

### 3.2 Autenticación Persistente y Seguridad (JWT HS256)

Implementado en `src/auth.js` y `src/routes/portafolio.js`:

- **Login (`POST /api/admin/login`):** Valida `usuario` y `password` contra las variables de entorno `ADMIN_USER` y `ADMIN_PASSWORD` (`.env`).
- **Token JWT firmado (`HS256`):**
  - Emite un JSON Web Token firmado con HMAC-SHA256 usando `JWT_SECRET` (o un secreto determinista derivado de `.env` para sobrevivir reinicios del servidor Node `--watch`).
  - Se almacena en una cookie **`dl_admin_jwt`** con atributos `HttpOnly`, `SameSite=Lax`, `Path=/` (y `Secure` en producción).
  - **Vigencia:** **7 días** (`604800` segundos por defecto, configurable con `ADMIN_JWT_TTL_SECONDS`).
  - **Persistencia al recargar:** Al actualizar la página (`F5` / `Ctrl + F5`) o reiniciar el servidor, `GET /api/admin/sesion` valida el JWT y mantiene al administrador dentro del panel sin enviarlo al login.
- **Cierre de sesión y revocación (`POST /api/admin/logout`):**
  - Agrega el identificador único del token (`jti`) a la lista de revocados en memoria hasta su expiración y limpia la cookie `dl_admin_jwt`.
- **Protección de rutas:** Todas las operaciones de escritura (`POST`, `PUT`, `PATCH`, `DELETE`), el listado de leads y la descarga del PDF pasan por `middlewareRequiereAdmin` (responde `401` si no hay JWT válido).

---

### 3.3 Pestaña 1: Gestión del Portafolio de Proyectos

Permite crear, editar, ordenar, destacar en el Hero y eliminar proyectos del portafolio.

#### A. Formulario de Creación / Edición (`#portfolio-form`)
- **Campos de datos:**
  - `Título del Proyecto *` (`#proy-titulo`)
  - `Categoría *` (`#proy-categoria`, ej. *Software a Medida*, *Desarrollo web*)
  - `Orden` (`#proy-orden`, numérico ascendente)
  - `Subtítulo / Etiqueta Técnica` (`#proy-etiqueta`)
  - `Descripción Comercial *` (`#proy-descripcion`)
  - `Enlace Externo (Opcional)` (`#proy-enlace` — si se deja vacío, la tarjeta pública muestra botón de cotizar)
  - `Plan Sugerido al Cotizar` (`#proy-plan`)

- **Gestión del Logo del Proyecto (para la barra inferior del Hero):**
  - Acepta arrastrar y soltar (drag & drop) o selección de archivo (`SVG`, `PNG`, `WebP`, `JPG`, `AVIF`).
  - **Vista previa inmediata (`FileReader`):** Al instante muestra el logo en una miniatura de `68×68 px` sobre fondo cuadriculado oscuro + una simulación real de cómo se verá en la barra del Hero junto al nombre del proyecto + el peso y conversión (`PNG 42 KB → WebP`).
  - Permite quitar el logo existente (`Quitar logo` → envía `eliminarLogo: true`) para usar la inicial estilizada por defecto.
  - **Procesamiento en servidor (`procesarLogoProyectoDetallado` en `src/imagenes.js`):**
    - Si es **SVG**, sanitiza etiquetas `<script>`, atributos `on*` y `javascript:`, y lo guarda como `.svg`.
    - Si es **JPEG / JPG / PNG / WebP / AVIF / GIF**, lo redimensiona a `160×160 px` (`fit: 'contain'` con fondo transparente) y lo convierte a `.webp` optimizado.

- **Control de visibilidad en la Barra Principal del Hero:**
  - Casilla `#proy-destacado-hero` (*"Mostrar en la barra principal del Hero"*).
  - Muestra en tiempo real cuántos proyectos están activos (`Activos ahora: X/5 (mínimo 3, máximo 5)`).

- **Subida de Imágenes del Proyecto (Máximo 3 fotos, WebP 4:3) + Editor Visual de Encuadre:**
  - Acepta **hasta 3 imágenes** (por selección o drag & drop) en formatos `JPEG`, `JPG`, `PNG`, `WebP`, `AVIF` o `GIF` (máx. 15 MB por archivo original).
  - **Editor interactivo de encuadre 4:3 (`#crop-modal`):**
    - Al subir cada imagen nueva (o al hacer clic en **`✂ Encuadrar`** sobre su miniatura), se abre un visor interactivo con proporción exacta `4:3` y cuadrícula de tercios.
    - Permite **arrastrar la imagen**, aplicar **zoom (100% – 300%)** con slider, botones `−/+` o rueda del mouse, y usar atajos de alineación (**Arriba · Centro · Abajo · Izquierda · Derecha**).
    - Calcula las coordenadas normalizadas `{ x, y, w, h }` en `0..1` y las envía en `recortesImagenes`.
  - **Procesamiento en servidor (`procesarImagenesPortafolioDetallado` en `src/imagenes.js`):**
    - Auto-orienta por EXIF, extrae exactamente la región seleccionada (o centrado si no se ajustó manualmente), redimensiona a **`1200×900 px`**, comprime a **`.webp`** (`quality: 80`, `effort: 6`, `smartSubsample: true`) y guarda de forma atómica desde buffer en `uploads/portafolio/`.
    - Devuelve en la respuesta el ahorro real de peso (ej. *`3 imagen(es) convertida(s) a WebP (480 KB → 62 KB, -87%)`*).
    - Al editar o eliminar un proyecto, las imágenes o logos descartados se eliminan físicamente del disco (`eliminarImagenesDisco`).

#### B. Lista de Proyectos Publicados (`#admin-projects-container`)
- Muestra contador de proyectos publicados y badge de estado de la barra Hero (`★ Barra Hero: X/5 (mín. 3)`).
- Cada tarjeta incluye:
  - Miniatura de portada + contador `X/3 WebP (4:3)`.
  - Logo o inicial junto al título, orden y categoría.
  - **Botón rápido de activación en Hero (`PATCH /api/portafolio/:id/hero`):** Alterna `★ Activo en barra Hero` / `☆ Activar en barra Hero` sin necesidad de abrir el formulario completo.
  - Botones **`Editar / Logo`** (carga todos los datos en el formulario) y **`Eliminar`** (con confirmación y limpieza de archivos en disco; si el eliminado estaba en el Hero y quedan menos de 3 activos, el backend autocompleta hasta 3 con el siguiente proyecto por orden).

---

### 3.4 Pestaña 2: Planes y Precios (3 Fijos) + Análisis PDF

Implementada sobre `src/routes/planes.js` y `src/pdfPlanes.js`:

- **Regla de integridad:** Siempre existen **estrictamente 3 planes editables** (ID `1`, `2` y `3`). No se permite crear ni eliminar planes desde el panel para proteger la estructura comercial del sitio.
- **Campos editables por cada plan:**
  - `Nombre del Plan *`
  - `Prefijo` (ej. `desde`) y `Precio Final (CLP) *`
  - **Módulo de Descuento / Oferta:** Checkbox *Activar descuento / oferta*, `Precio Anterior (CLP)` y `Etiqueta Oferta` (auto-sugiere el porcentaje `% OFF` al ingresar el precio anterior).
  - `Cinta / Badge Superior` (ej. *Recomendado*, *Corporativo*) y `Subtítulo / Badge Inferior` (ej. *Hosting 1er año incluido · SSL*).
  - **Editor dinámico de características:** Permite editar cada ítem, agregar nuevos (`+ Agregar`) o eliminar existentes (`×`), exigiendo mínimo 1 característica por plan.
  - `Texto del Botón` CTA.
- **Descarga de Análisis en PDF (`Descargar Análisis PDF` → `GET /api/planes/pdf`):**
  - Genera en el servidor un documento **PDF A4 corporativo con `pdfkit`** en tiempo real con la información vigente en base de datos.
  - **Contenido del PDF:**
    1. Encabezado corporativo con logo `DL`, datos de contacto y fecha/hora de generación.
    2. **4 KPIs ejecutivos:** Plan de entrada, Plan destacado, Plan superior y Ticket promedio / estado de ofertas.
    3. **1. Matriz Comparativa de Planes:** tabla resumen con tipo/cinta, precio final, oferta/precio anterior, subtítulo y número de ítems.
    4. **Escalera de Precios y Diferenciales:** cálculo automático de saltos en CLP y porcentaje entre Plan #1 → #2 y Plan #2 → #3, amplitud total de cartera y total de características.
    5. **2. Detalle Completo de Servicios y Características por Plan:** ficha individual de cada plan con precio, oferta, texto de CTA y todas sus viñetas, con paginación limpia (*Página X de Y*).

---

### 3.5 Pestaña 3: Leads Recibidos (MySQL)

Implementada mediante `GET /api/admin/leads`:

- Muestra en tabla ordenados del más reciente al más antiguo (límite 200 registros) todos los prospectos enviados desde el formulario `#contact-form`.
- **Columnas visibles:**
  - `Fecha` (formateada a zona local `es-CL`)
  - `Cliente / Empresa`
  - `Servicio` solicitado
  - `Contacto` (enlace directo `mailto:` y teléfono/WhatsApp)
  - `Mensaje` completo del prospecto

---

## 4. Modelo de Datos y Respaldo Híbrido (MySQL + JSON Fallback)

Definido en `src/db.js`. Si `AUTO_MIGRAR` no es `'false'`, el servidor crea y migra las tablas automáticamente al iniciar. Si MySQL no está disponible, opera transparentemente sobre archivos locales en `database/`:

| Tabla MySQL | Archivo Respaldo JSON | Campos principales |
| :--- | :--- | :--- |
| `portafolio_proyectos` | `database/portafolio_respaldo.json` | `id`, `titulo`, `categoria`, `descripcion`, `etiqueta_visual`, `enlace`, `plan_sugerido`, `imagenes` (JSON máx 3), `logo`, `orden`, `destacado_hero`, `activo`, `creado_en`, `actualizado_en` |
| `planes_servicios` | `database/planes_respaldo.json` | `id` (1, 2, 3), `nombre`, `prefijo_precio`, `precio`, `tiene_descuento`, `precio_anterior`, `etiqueta_descuento`, `subtitulo_badge`, `badge_superior`, `estilo_tarjeta`, `caracteristicas` (JSON), `texto_boton`, `es_software`, `actualizado_en` |
| `leads_contacto` | `database/leads_respaldo.json` | `id`, `nombre`, `empresa`, `email`, `telefono`, `servicio`, `presupuesto`, `mensaje`, `ip_origen`, `user_agent`, `estado`, `creado_en` |

---

## 5. Mapa Completo de Endpoints API

### Endpoints Públicos
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/salud` | Estado del servidor y timestamp |
| `GET` | `/api/portafolio` | Lista proyectos activos + `heroConfig` (`min: 3`, `max: 5`, `activos`) |
| `GET` | `/api/planes` | Lista estrictamente los 3 planes comerciales |
| `POST` | `/api/contacto` | Valida honeypot y campos, guarda lead en MySQL/JSON y envía email |

### Endpoints Protegidos (Requieren JWT en cookie `dl_admin_jwt` o `Authorization: Bearer`)
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Autentica credenciales y emite cookie JWT `HttpOnly` (7 días) |
| `POST` | `/api/admin/logout` | Revoca el JWT (`jti`) y limpia la cookie de sesión |
| `GET` | `/api/admin/sesion` | Verifica si la sesión JWT actual sigue vigente |
| `GET` | `/api/admin/leads` | Lista los últimos 200 leads de contacto |
| `POST` | `/api/portafolio` | Crea proyecto, recorta/convierte hasta 3 fotos a WebP 4:3 y procesa logo |
| `PUT` | `/api/portafolio/:id` | Actualiza proyecto, conserva/agrega fotos WebP, cambia/quita logo y limpia descartados |
| `PATCH` | `/api/portafolio/:id/hero` | Activa o desactiva un proyecto en la barra Hero validando mín. 3 / máx. 5 |
| `DELETE` | `/api/portafolio/:id` | Elimina proyecto, borra sus WebP/logo del disco y mantiene mín. 3 en Hero |
| `PUT` | `/api/planes/:id` | Actualiza uno de los 3 planes fijos (ID 1, 2 o 3), precios, ofertas y características |
| `GET` | `/api/planes/pdf` | Genera y descarga el PDF ejecutivo de análisis de planes y precios |
