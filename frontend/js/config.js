/**
 * ARCHIVO DE CONFIGURACIÓN EDITABLE
 * Modifica estos valores para personalizar los datos de contacto, enlaces y proyectos.
 */

export const CONFIG = {
  // Información General de la Empresa
  empresa: {
    nombre: "Diego Luque",
    subtitulo: "Tecnología & Software",
    ubicacion: "Iquique, Chile",
    descripcion: "Desarrollo de sitios web profesionales, software a medida y automatizaciones inteligentes para empresas que buscan crecer y optimizar sus procesos.",
    anio: new Date().getFullYear()
  },

  // Canales de Contacto Directo
  contacto: {
    // Número internacional sin espacios ni signos especiales para enlaces wa.me
    whatsappNumero: "56982395940",
    whatsappVisible: "+56 9 8239 5940",
    email: "contacto@diegoluque.cl",
    horarioAtencion: "Lunes a Viernes de 09:00 a 18:30 hrs"
  },

  // Redes Sociales (dejar en "#" o colocar URL completa)
  redes: {
    linkedin: "#",
    github: "#",
    instagram: "#"
  },

  // Proyectos Destacados y Soluciones Desarrolladas (Fácilmente editables)
  portafolio: [
    {
      id: 1,
      titulo: "Sistema de Gestión para Crematorio de Mascotas",
      categoria: "Software a Medida",
      descripcion: "Plataforma integral para trazabilidad de servicios, registro de clientes, control operativo por etapas, generación de certificados PDF y memoriales digitales.",
      etiquetaVisual: "ERP · Trazabilidad & Certificados",
      enlace: "", // Coloca aquí URL pública si deseas mostrar acceso externo
      planSugerido: "Software a Medida (Desde $250.000 CLP)"
    },
    {
      id: 2,
      titulo: "Bot de Reportes Financieros & Correo Automático",
      categoria: "Automatización & IA",
      descripcion: "Sistema automatizado que procesa cierres contables, consolida indicadores clave en archivos PDF/Excel y envía reportes ejecutivos por correo sin intervención humana.",
      etiquetaVisual: "Bot · Reportes PDF/Excel",
      enlace: "",
      planSugerido: "Automatización e Inteligencia Artificial"
    },
    {
      id: 3,
      titulo: "Plataforma de Gestión Administrativa para Colegios",
      categoria: "Software Educativo",
      descripcion: "Sistema web con control de roles y permisos para optimizar procesos administrativos, seguimiento documental, reportes internos y comunicación institucional.",
      etiquetaVisual: "Intranet · Multi-Rol",
      enlace: "",
      planSugerido: "Software a Medida (Desde $250.000 CLP)"
    },
    {
      id: 4,
      titulo: "Portal Comercial & Control de Ventas B2B",
      categoria: "Software Empresarial",
      descripcion: "Herramienta para empresas proveedoras con gestión de cartera de clientes corporativos, cotizaciones rápidas, estados de pedidos e historial comercial centralizado.",
      etiquetaVisual: "CRM · Cotizaciones B2B",
      enlace: "",
      planSugerido: "Software a Medida (Desde $250.000 CLP)"
    },
    {
      id: 5,
      titulo: "Sitio Web Corporativo de Alta Conversión",
      categoria: "Diseño & Desarrollo Web",
      descripcion: "Página web empresarial ultrarrápida (100/100 en rendimiento), adaptable a móviles, optimizada para SEO local en Chile y motores de IA con contacto directo a WhatsApp.",
      etiquetaVisual: "Web Pro · SEO & WhatsApp",
      enlace: "",
      planSugerido: "Plan Profesional ($180.000 CLP)"
    },
    {
      id: 6,
      titulo: "Asistente de Análisis Operativo con IA",
      categoria: "Inteligencia Artificial",
      descripcion: "Integración de modelos de IA en flujos de trabajo internos para clasificar solicitudes, resumir documentos extensos y acelerar la toma de decisiones.",
      etiquetaVisual: "IA · Flujos Inteligentes",
      enlace: "",
      planSugerido: "Automatización e Inteligencia Artificial"
    }
  ]
};
