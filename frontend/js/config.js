/**
 * ARCHIVO DE CONFIGURACIÓN EDITABLE
 * Modifica estos valores para personalizar los datos de contacto, enlaces y proyectos.
 */

export const CONFIG = {
  empresa: {
    nombre: "Diego Luque",
    subtitulo: "Desarrollo Web · Software a Medida · Automatización e IA",
    ubicacion: "Iquique, Chile",
    descripcion: "Desarrollo web, software a medida y automatización para empresas que quieren trabajar mejor. Desde Iquique para todo Chile.",
    anio: new Date().getFullYear()
  },

  contacto: {
    whatsappNumero: "56982395940",
    whatsappVisible: "+56 9 8239 5940",
    email: "contacto@diegoluque.cl",
    horarioAtencion: "Lunes a Viernes de 09:00 a 18:30 hrs"
  },

  redes: {
    linkedin: "#",
    github: "#",
    instagram: "#"
  },

  // Respaldo estático del Portafolio (si el API /api/portafolio no responde)
  portafolio: [
    {
      id: 1,
      titulo: "Vinzer",
      categoria: "Software y plataformas",
      descripcion: "Plataforma tecnológica orientada a la gestión operativa de crematorios de mascotas, centralizando procesos, seguimiento de servicios y creación de memoriales digitales.",
      etiquetaVisual: "SaaS · Gestión Operativa",
      enlace: "https://vinzer.cl/",
      casoUrl: "proyectos/vinzer",
      planSugerido: "Software a medida (A cotizar)",
      imagenes: [],
      logo: "/assets/logos/vinzer.svg",
      orden: 1,
      destacadoHero: true
    },
    {
      id: 2,
      titulo: "AC Norte",
      categoria: "Desarrollo web",
      descripcion: "Proyecto de presencia digital corporativa para AC Norte, con estructura de servicios, identidad visual clara, diseño responsive y navegación directa.",
      etiquetaVisual: "Sitio Corporativo",
      enlace: "https://acnorte.cl/",
      casoUrl: "proyectos/acnorte",
      planSugerido: "Plan Web Profesional ($249.990 CLP)",
      imagenes: [],
      logo: "/assets/logos/ac-norte.svg",
      orden: 2,
      destacadoHero: true
    },
    {
      id: 3,
      titulo: "Garritas al Cielo",
      categoria: "Desarrollo web",
      descripcion: "Desarrollo de presencia digital para crematorio de mascotas, orientada a comunicar sus servicios con cercanía y acompañar a las familias desde cualquier dispositivo.",
      etiquetaVisual: "Servicios · Mobile-First",
      enlace: "https://crematoriogarritasalcielo.cl/",
      casoUrl: "proyectos/garritas-al-cielo",
      planSugerido: "Plan Web Profesional ($249.990 CLP)",
      imagenes: [],
      logo: "/assets/logos/garritas.svg",
      orden: 3,
      destacadoHero: true
    },
    {
      id: 4,
      titulo: "Santiago Filtros",
      categoria: "Desarrollo web",
      descripcion: "Proyecto digital comercial para empresa del rubro de filtros, enfocado en presentación comercial, organización de productos o servicios y navegación responsive.",
      etiquetaVisual: "Sitio Comercial",
      enlace: "https://santiagofiltros.cl/",
      casoUrl: "proyectos/santiago-filtros",
      planSugerido: "Plan Web Profesional ($249.990 CLP)",
      imagenes: [],
      logo: "/assets/logos/santiago-filtros.svg",
      orden: 4,
      destacadoHero: true
    },
    {
      id: 5,
      titulo: "Kirey Lashes",
      categoria: "Desarrollo web",
      descripcion: "Presencia digital para negocio especializado en belleza y pestañas, destacando identidad visual, presentación de servicios, galería y experiencia móvil.",
      etiquetaVisual: "Belleza & Servicios",
      enlace: "https://kireylashes.cl/",
      casoUrl: "proyectos/kirey-lashes",
      planSugerido: "Plan Web Inicial ($149.990 CLP)",
      imagenes: [],
      logo: "/assets/logos/kirey-lashes.svg",
      orden: 5,
      destacadoHero: true
    }
  ]
};
