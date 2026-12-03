import { CONFIG } from './config.js';

document.addEventListener('DOMContentLoaded', () => {
  initContactDataSync();
  initNavbar();
  initArchitectureEcosystem();
  initProcessTimeline();
  initScrollEffects();
  initFaqAccordion();
  initPlanes();
  initPortfolio();
  initWhatsAppLinks();
  initServicePreselectionFromUrl();
  initSmoothScroll();
});

/**
 * Escapa texto para evitar inyección HTML (XSS) al renderizar datos dinámicos
 */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Sincroniza teléfono, correo y año desde CONFIG en todo el DOM
 */
function initContactDataSync() {
  document.querySelectorAll('[data-config-phone]').forEach((el) => {
    el.textContent = CONFIG.contacto.whatsappVisible;
  });

  document.querySelectorAll('[data-config-email]').forEach((el) => {
    el.textContent = CONFIG.contacto.email;
  });

  const footerYear = document.getElementById('footer-year');
  if (footerYear) {
    footerYear.textContent = String(CONFIG.empresa.anio);
  }
}

/**
 * Control del Navbar y Menú Móvil
 */
function initNavbar() {
  const header = document.querySelector('.site-header');
  const heroEl = document.querySelector('.hero');
  if (heroEl) {
    document.body.classList.add('has-hero');
  } else {
    document.body.classList.add('no-hero');
  }

  const menuBtn = document.querySelector('.menu-toggle');
  const drawer = document.querySelector('.mobile-drawer');
  const overlay = document.querySelector('.mobile-nav-overlay');
  const closeBtn = document.querySelector('.drawer-close');
  const drawerLinks = document.querySelectorAll('.drawer-link');
  const navItems = document.querySelectorAll('.nav-item');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }

    const sections = ['hero', 'nosotros', 'portafolio', 'servicios', 'planes', 'blog', 'contacto'];
    const scrollPos = window.scrollY + 140;

    sections.forEach((secId) => {
      const el = document.getElementById(secId);
      if (el) {
        const top = el.offsetTop;
        const height = el.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          navItems.forEach((link) => {
            if (link.getAttribute('href') === `#${secId}`) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });
        }
      }
    });
  });

  menuBtn?.addEventListener('click', () => {
    drawer?.classList.add('open');
    overlay?.classList.add('open');
    document.body.classList.add('menu-open');
  });

  const closeDrawer = () => {
    drawer?.classList.remove('open');
    overlay?.classList.remove('open');
    document.body.classList.remove('menu-open');
  };

  closeBtn?.addEventListener('click', closeDrawer);
  overlay?.addEventListener('click', closeDrawer);

  drawerLinks.forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('open')) {
      closeDrawer();
    }
  });
}

/**
 * Microinteracción elegante entre los 3 bloques de enfoque y las 3 capas
 * del ecosistema tecnológico (hover / focus sincronizado sin animaciones excesivas)
 */
function initArchitectureEcosystem() {
  const layout = document.querySelector('[data-diff-interactive]');
  if (!layout) return;

  const ecosystem = layout.querySelector('.arch-ecosystem');
  const blocks = layout.querySelectorAll('.diff-block[data-arch-stage]');
  const stages = layout.querySelectorAll('.arch-stage[data-arch-stage]');
  if (!ecosystem || blocks.length === 0 || stages.length === 0) return;

  const activarEtapa = (stageId) => {
    ecosystem.classList.add('has-focus');
    blocks.forEach((b) => b.classList.toggle('is-highlighted', b.getAttribute('data-arch-stage') === stageId));
    stages.forEach((s) => s.classList.toggle('is-highlighted', s.getAttribute('data-arch-stage') === stageId));
  };

  const limpiarEtapa = () => {
    ecosystem.classList.remove('has-focus');
    blocks.forEach((b) => b.classList.remove('is-highlighted'));
    stages.forEach((s) => s.classList.remove('is-highlighted'));
  };

  [...blocks, ...stages].forEach((el) => {
    const stageId = el.getAttribute('data-arch-stage');
    el.addEventListener('mouseenter', () => activarEtapa(stageId));
    el.addEventListener('focus', () => activarEtapa(stageId));
    el.addEventListener('mouseleave', limpiarEtapa);
    el.addEventListener('blur', limpiarEtapa);
  });
}

/**
 * Acordeón Interactivo de Preguntas Frecuentes (FAQ)
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');
  const categoryTabs = document.querySelectorAll('[data-faq-cat]');

  faqItems.forEach((item) => {
    const questionBtn = item.querySelector('.faq-question');

    questionBtn?.addEventListener('click', () => {
      const isActive = item.classList.contains('active');

      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('active');
        }
      });

      if (isActive) {
        item.classList.remove('active');
      } else {
        item.classList.add('active');
      }
    });
  });

  if (categoryTabs.length > 0) {
    categoryTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const cat = tab.getAttribute('data-faq-cat');
        categoryTabs.forEach((t) => t.classList.toggle('active', t === tab));

        let primerVisible = true;
        faqItems.forEach((item) => {
          const pertenece = item.getAttribute('data-faq-group') === cat;
          item.style.display = pertenece ? 'block' : 'none';
          if (pertenece && primerVisible) {
            item.classList.add('active');
            primerVisible = false;
          } else {
            item.classList.remove('active');
          }
        });
      });
    });
  }
}

/**
 * Generador Dinámico de Enlaces de WhatsApp y Pre-selección del Formulario
 */
function initWhatsAppLinks() {
  const numero = CONFIG.contacto.whatsappNumero;
  const selectServicio = document.getElementById('servicio');

  const floatBtn = document.querySelector('.whatsapp-float');
  if (floatBtn) {
    const msg = encodeURIComponent(`Hola, Diego. Estoy interesado en conocer más sobre tus servicios tecnológicos.`);
    floatBtn.setAttribute('href', `https://wa.me/${numero}?text=${msg}`);
    floatBtn.setAttribute('target', '_blank');
    floatBtn.setAttribute('rel', 'noopener noreferrer');
  }

  const planButtons = document.querySelectorAll('[data-plan-quote]');
  planButtons.forEach((btn) => {
    const planName = btn.getAttribute('data-plan-quote');
    const planPrice = btn.getAttribute('data-plan-price') || '';
    const msg = encodeURIComponent(
      planPrice
        ? `Hola ${CONFIG.empresa.nombre}, me interesa cotizar el ${planName} (${planPrice}) para mi negocio.`
        : `Hola ${CONFIG.empresa.nombre}, me interesa consultar por: ${planName}.`
    );
    btn.setAttribute('href', `https://wa.me/${numero}?text=${msg}`);
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener noreferrer');

    if (!btn.dataset.waBound) {
      btn.dataset.waBound = '1';
      btn.addEventListener('click', () => {
        if (!selectServicio) return;
        const low = planName.toLowerCase();
        if (low.includes('normal') || low.includes('pro') || low.includes('ultra') || low.includes('inicial') || low.includes('profesional') || low.includes('empresarial') || low.includes('web')) {
          selectServicio.value = 'Desarrollo web';
        } else if (low.includes('softland') || low.includes('erp')) {
          selectServicio.value = 'Reportes Softland / Extracción ERP';
        } else if (low.includes('intermediario') || low.includes('integracion') || low.includes('integración')) {
          selectServicio.value = 'Integraciones e Intermediarios de software';
        } else if (low.includes('inteligencia artificial') || /\bia\b/.test(low)) {
          selectServicio.value = 'Integración de Inteligencia Artificial (IA)';
        } else if (low.includes('software')) {
          selectServicio.value = 'Software a medida';
        } else if (low.includes('automat')) {
          selectServicio.value = 'Automatización y reportes por correo';
        }
      });
    }
  });

  const B2B_SERVICE_MAP = {
    4: 'Reportes Softland / Extracción ERP',
    5: 'Integraciones e Intermediarios de software',
    6: 'Integración de Inteligencia Artificial (IA)',
    7: 'Software a medida'
  };

  const b2bButtons = document.querySelectorAll('[data-b2b-plan-id]');
  b2bButtons.forEach((btn) => {
    if (btn.dataset.b2bBound) return;
    btn.dataset.b2bBound = '1';
    btn.addEventListener('click', (e) => {
      const planId = Number(btn.getAttribute('data-b2b-plan-id'));
      const planName = btn.getAttribute('data-plan-name') || 'Solución B2B';
      const targetContacto = document.getElementById('contacto');

      if (!targetContacto) {
        return; // En páginas secundarias (ej. precios.html) navega a index.html#contacto
      }

      e.preventDefault();
      if (selectServicio && B2B_SERVICE_MAP[planId]) {
        selectServicio.value = B2B_SERVICE_MAP[planId];
      }

      const textareaMensaje = document.getElementById('mensaje');
      if (textareaMensaje && (!textareaMensaje.value.trim() || textareaMensaje.dataset.autofilled === '1')) {
        textareaMensaje.value = `Hola Diego, me interesa cotizar la solución "${planName}" para nuestra empresa. Actualmente trabajamos con: `;
        textareaMensaje.dataset.autofilled = '1';
      }

      const headerOffset = 80;
      const elementPosition = targetContacto.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });

      setTimeout(() => {
        const inputNombre = document.getElementById('nombre');
        if (inputNombre && !inputNombre.value.trim()) {
          inputNombre.focus({ preventScroll: true });
        } else if (textareaMensaje) {
          textareaMensaje.focus({ preventScroll: true });
        }
      }, 450);
    });
  });

  const softwareButtons = document.querySelectorAll('[data-software-quote]');
  softwareButtons.forEach((btn) => {
    const msg = encodeURIComponent(`Hola ${CONFIG.empresa.nombre}, me gustaría evaluar y cotizar un proyecto de software a medida o automatización para mi empresa.`);
    btn.setAttribute('href', `https://wa.me/${numero}?text=${msg}`);
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener noreferrer');

    if (!btn.dataset.waBound) {
      btn.dataset.waBound = '1';
      btn.addEventListener('click', () => {
        if (selectServicio) {
          selectServicio.value = 'Software a medida';
        }
      });
    }
  });
}

/**
 * Renderiza la barra inferior del Hero únicamente con los proyectos activados
 * en el panel de administración (mínimo 3, máximo 5, cada uno con su logo y nombre).
 */
function renderHeroFeaturedBar(proyectos = []) {
  const bar = document.getElementById('hero-featured-bar');
  const logosContainer = document.getElementById('hero-featured-logos');
  if (!logosContainer) return;

  const MIN_HERO = 3;
  const MAX_HERO = 5;

  const activos = proyectos.filter((p) => Boolean(p.destacadoHero));
  let seleccionados = activos.slice(0, MAX_HERO);

  // Garantizar mínimo 3 elementos si existen al menos 3 proyectos publicados
  if (seleccionados.length < MIN_HERO && proyectos.length > seleccionados.length) {
    const idsIncluidos = new Set(seleccionados.map((p) => p.id));
    for (const p of proyectos) {
      if (seleccionados.length >= Math.min(MIN_HERO, proyectos.length)) break;
      if (!idsIncluidos.has(p.id)) {
        seleccionados.push(p);
        idsIncluidos.add(p.id);
      }
    }
  }

  if (seleccionados.length === 0) {
    if (bar) bar.style.display = 'none';
    return;
  }

  if (bar) bar.style.display = '';
  logosContainer.innerHTML = seleccionados
    .map((p) => {
      const tituloSeguro = escapeHtml(p.titulo);
      const inicial = escapeHtml(String(p.titulo || 'P').trim().charAt(0).toUpperCase() || 'P');
      const logoMarkup = p.logo
        ? `<img src="${escapeHtml(p.logo)}" alt="${tituloSeguro}" width="24" height="24" />`
        : `<span class="hero-featured-fallback-logo" aria-hidden="true">${inicial}</span>`;

      return `
        <a href="#portafolio" class="hero-featured-item">
          ${logoMarkup}
          <span>${tituloSeguro}</span>
        </a>
      `;
    })
    .join('');
}

/**
 * Carga dinámica del Portafolio Autoadministrable desde /api/portafolio
 * con paginación estricta de 6 ítems por página y galería de hasta 3 imágenes WebP (4:3)
 */
async function initPortfolio() {
  const container = document.getElementById('portfolio-container');
  const paginationContainer = document.getElementById('portfolio-pagination');
  const filtersContainer = document.getElementById('portfolio-filters');
  const heroLogosContainer = document.getElementById('hero-featured-logos');
  if (!container && !heroLogosContainer) return;

  const ITEMS_POR_PAGINA = 6;
  let paginaActual = 1;
  let filtroActual = 'todos';
  let proyectos = CONFIG.portafolio || [];

  try {
    const res = await fetch('/api/portafolio');
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.proyectos) && data.proyectos.length > 0) {
        proyectos = data.proyectos;
      }
    }
  } catch {
    // Si el sitio se abre sin servidor Node, usa el respaldo de CONFIG.portafolio
  }

  renderHeroFeaturedBar(proyectos);

  if (!container) return;

  function coincideFiltro(item, filtro) {
    if (filtro === 'todos') return true;
    const cat = String(item.categoria || '').toLowerCase();
    if (filtro === 'desarrollo-web') {
      return cat.includes('web') || cat.includes('corporativo') || cat.includes('comercial') || cat.includes('landing');
    }
    if (filtro === 'software') {
      return cat.includes('software') || cat.includes('saas') || cat.includes('plataforma') || cat.includes('erp') || cat.includes('crm');
    }
    if (filtro === 'automatizacion') {
      return cat.includes('automat') || cat.includes('bot') || cat.includes('ia') || cat.includes('inteligencia');
    }
    return true;
  }

  function obtenerProyectosFiltrados() {
    return proyectos.filter((p) => coincideFiltro(p, filtroActual));
  }

  let transitionTimer = null;

  function renderizarPagina(pagina, hacerScroll = false, animarCambio = false) {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ejecutarRender = () => {
      const filtrados = obtenerProyectosFiltrados();
      const totalPaginas = Math.max(1, Math.ceil(filtrados.length / ITEMS_POR_PAGINA));
      paginaActual = Math.min(Math.max(1, pagina), totalPaginas);
      const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
      const itemsPagina = filtrados.slice(inicio, inicio + ITEMS_POR_PAGINA);

      container.innerHTML = '';

      if (itemsPagina.length === 0) {
        container.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 36px 20px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radio-lg);">
            <p style="margin-bottom: 14px;">Próximamente publicaremos casos en esta categoría. ¿Buscas una solución en este ámbito?</p>
            <a href="#contacto" class="btn btn-primary btn-sm">Consultar por mi proyecto</a>
          </div>
        `;
        renderizarControlesPaginacion(totalPaginas);
        container.classList.remove('is-transitioning');
        return;
      }

      itemsPagina.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'portfolio-card';

      const tituloSeguro = escapeHtml(item.titulo);
      const categoriaSegura = escapeHtml(item.categoria);
      const descSegura = escapeHtml(item.descripcion);
      const etiquetaSegura = escapeHtml(item.etiquetaVisual || `Caso #${String(item.id).padStart(2, '0')}`);
      const imagenes = Array.isArray(item.imagenes) ? item.imagenes.filter(Boolean).slice(0, 3) : [];

      let mediaInteriorHtml = '';
      if (imagenes.length > 0) {
        const slidesHtml = imagenes
          .map(
            (src, idx) =>
              `<img src="${escapeHtml(src)}" alt="${tituloSeguro} - Imagen ${idx + 1}" loading="lazy" width="1200" height="900" class="portfolio-slide ${idx === 0 ? 'active' : ''}" data-slide-idx="${idx}">`
          )
          .join('');

        const controlesHtml =
          imagenes.length > 1
            ? `
              <button type="button" class="portfolio-slider-btn prev" aria-label="Imagen anterior">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button type="button" class="portfolio-slider-btn next" aria-label="Imagen siguiente">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <div class="portfolio-slider-dots">
                ${imagenes
                  .map(
                    (_, idx) =>
                      `<button type="button" class="portfolio-dot ${idx === 0 ? 'active' : ''}" data-dot-idx="${idx}" aria-label="Ver imagen ${idx + 1}"></button>`
                  )
                  .join('')}
              </div>
            `
            : '';

        mediaInteriorHtml = `
          <div class="portfolio-slider">
            ${slidesHtml}
            ${controlesHtml}
          </div>
        `;
      } else {
        mediaInteriorHtml = `
          <div class="portfolio-placeholder-art">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
            <span class="placeholder-badge">${etiquetaSegura}</span>
          </div>
        `;
      }

      const tieneEnlaceExterno = item.enlace && item.enlace.trim() !== '#' && item.enlace.trim() !== '';
      const rawCasoUrl = item.casoUrl && item.casoUrl.trim() !== '' ? item.casoUrl.trim() : '';
      const casoUrl = rawCasoUrl
        ? (rawCasoUrl.startsWith('/') || rawCasoUrl.startsWith('http') ? rawCasoUrl : `/${rawCasoUrl}`)
        : '';

      const btnSitioHtml = tieneEnlaceExterno
        ? `<a href="${escapeHtml(item.enlace)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
             Visitar sitio
             <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
           </a>`
        : '';

      const btnCasoHtml = casoUrl
        ? `<a href="${escapeHtml(casoUrl)}" class="btn btn-primary btn-sm">Ver caso de estudio</a>`
        : `<a href="#contacto" class="btn btn-primary btn-sm" data-portfolio-inquiry="${tituloSeguro}" data-portfolio-plan="${escapeHtml(item.planSugerido || '')}">
             Cotizar similar
           </a>`;

      card.innerHTML = `
        <div class="portfolio-media">
          <span class="portfolio-category">${categoriaSegura}</span>
          ${mediaInteriorHtml}
        </div>
        <div class="portfolio-body">
          <h3 class="portfolio-title">${tituloSeguro}</h3>
          <p class="portfolio-desc">${descSegura}</p>
          <div class="portfolio-actions">
            ${btnCasoHtml}
            ${btnSitioHtml}
          </div>
        </div>
      `;

      if (imagenes.length > 1) {
        let currentSlide = 0;
        const slides = card.querySelectorAll('.portfolio-slide');
        const dots = card.querySelectorAll('.portfolio-dot');
        const prevBtn = card.querySelector('.portfolio-slider-btn.prev');
        const nextBtn = card.querySelector('.portfolio-slider-btn.next');

        const goToSlide = (index) => {
          currentSlide = (index + slides.length) % slides.length;
          slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
          dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
        };

        prevBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          goToSlide(currentSlide - 1);
        });

        nextBtn?.addEventListener('click', (e) => {
          e.stopPropagation();
          goToSlide(currentSlide + 1);
        });

        dots.forEach((dot, idx) => {
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            goToSlide(idx);
          });
        });
      }

      if (animarCambio && !prefersReduced) {
        card.classList.add('is-entering');
        card.style.setProperty('--card-delay', `${idx * 55}ms`);
      }
      container.appendChild(card);
    });

    // Conectar evento "Cotizar solución similar" en los 6 ítems renderizados
    container.querySelectorAll('[data-portfolio-inquiry]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const proyecto = btn.getAttribute('data-portfolio-inquiry');
        const planSugerido = btn.getAttribute('data-portfolio-plan');
        const selectServicio = document.getElementById('servicio');
        const textareaMensaje = document.getElementById('mensaje');
        const seccionContacto = document.getElementById('contacto');

        if (selectServicio && planSugerido) {
          selectServicio.value = planSugerido;
        }
        if (textareaMensaje && !textareaMensaje.value.trim()) {
          textareaMensaje.value = `Hola Diego, vi en tu portafolio "${proyecto}" y me gustaría cotizar una solución similar para mi negocio.`;
        }
        if (seccionContacto) {
          const offsetPosition = seccionContacto.getBoundingClientRect().top + window.pageYOffset - 80;
          window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
        }
      });
    });

      renderizarControlesPaginacion(totalPaginas);
      container.classList.remove('is-transitioning');

      if (hacerScroll) {
        const secPortafolio = document.getElementById('portafolio');
        if (secPortafolio) {
          smoothScrollToTarget(secPortafolio);
        }
      }
    };

    if (animarCambio && !prefersReduced) {
      clearTimeout(transitionTimer);
      container.classList.add('is-transitioning');
      transitionTimer = setTimeout(ejecutarRender, 190);
    } else {
      ejecutarRender();
    }
  }

  function renderizarControlesPaginacion(totalPaginas) {
    if (!paginationContainer) return;

    if (totalPaginas <= 1) {
      paginationContainer.style.display = 'none';
      paginationContainer.innerHTML = '';
      return;
    }

    paginationContainer.style.display = 'flex';
    let html = `
      <button type="button" class="portfolio-page-btn" data-page="${paginaActual - 1}" ${paginaActual === 1 ? 'disabled' : ''}>
        ← Anterior
      </button>
    `;

    for (let i = 1; i <= totalPaginas; i++) {
      html += `
        <button type="button" class="portfolio-page-btn ${i === paginaActual ? 'active' : ''}" data-page="${i}">
          ${i}
        </button>
      `;
    }

    html += `
      <button type="button" class="portfolio-page-btn" data-page="${paginaActual + 1}" ${paginaActual === totalPaginas ? 'disabled' : ''}>
        Siguiente →
      </button>
    `;

    paginationContainer.innerHTML = html;

    paginationContainer.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const targetPage = Number(btn.getAttribute('data-page'));
        if (targetPage !== paginaActual) {
          renderizarPagina(targetPage, true, true);
        }
      });
    });
  }

  if (filtersContainer) {
    filtersContainer.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroActual = btn.getAttribute('data-filter') || 'todos';
        filtersContainer.querySelectorAll('[data-filter]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderizarPagina(1, false, true);
      });
    });
  }

  renderizarPagina(1, false);
}

/**
 * Formatea un número entero a formato moneda chilena ($120.000)
 */
function formatearClp(valor) {
  const num = Number(valor) || 0;
  return '$' + num.toLocaleString('es-CL');
}

/**
 * Carga dinámica de los 3 Planes Web (fijos) y 4 Planes B2B (a cotizar) desde /api/planes
 */
async function initPlanes() {
  const webGrid = document.getElementById('pricing-grid');
  const b2bGrid = document.getElementById('b2b-planes-grid');
  if (!webGrid && !b2bGrid) return;

  try {
    const res = await fetch('/api/planes');
    if (!res.ok) return;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.planes) || data.planes.length === 0) return;

    const planesWeb = data.planes.filter((p) => !p.esSoftware && Number(p.id) <= 3);
    const planesB2b = data.planes.filter((p) => p.esSoftware || Number(p.id) >= 4);

    if (webGrid && planesWeb.length > 0) {
      webGrid.innerHTML = '';
      planesWeb.forEach((plan) => {
        const card = document.createElement('article');
        const isFeatured = plan.estiloTarjeta === 'featured' || plan.estiloTarjeta === 'recommended';
        let claseCard = 'pricing-card';
        if (isFeatured) claseCard += ' recommended featured';
        if (plan.estiloTarjeta === 'corporate') claseCard += ' corporate';
        card.className = claseCard;

        const nombreSeguro = escapeHtml(plan.nombre);
        const prefijoSeguro = escapeHtml(plan.prefijoPrecio);
        const precioTexto = formatearClp(plan.precio);
        const badgeSuperiorSeguro = escapeHtml(plan.badgeSuperior);
        const subtituloSeguro = escapeHtml(plan.subtituloBadge);
        const textoBotonSeguro = escapeHtml(plan.textoBoton || 'Cotizar este plan');

        const badgeTopHtml = badgeSuperiorSeguro
          ? `<div class="pricing-ribbon">${badgeSuperiorSeguro}</div>`
          : '';

        let descuentoHtml = '';
        if (plan.tieneDescuento && (plan.precioAnterior || plan.etiquetaDescuento)) {
          const oldPriceHtml = plan.precioAnterior
            ? `<span class="plan-old-price">${formatearClp(plan.precioAnterior)} CLP</span>`
            : '';
          const pillHtml = plan.etiquetaDescuento
            ? `<span class="plan-discount-pill">${escapeHtml(plan.etiquetaDescuento)}</span>`
            : '';
          descuentoHtml = `<div class="plan-discount-row">${oldPriceHtml}${pillHtml}</div>`;
        }

        const featuresHtml = (plan.caracteristicas || [])
          .map(
            (feat) => `
            <li class="feature-item">
              <svg class="feature-icon" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
              <span>${escapeHtml(feat)}</span>
            </li>`
          )
          .join('');

        const btnClass = isFeatured ? 'btn btn-primary' : 'btn btn-secondary';
        const precioParaQuote = `${prefijoSeguro ? prefijoSeguro + ' ' : ''}${precioTexto} CLP`;
        const dataAttrs = `data-plan-quote="${nombreSeguro}" data-plan-price="${escapeHtml(precioParaQuote)}"`;

        card.innerHTML = `
          ${badgeTopHtml}
          <div class="plan-header">
            <h3 class="plan-name">${nombreSeguro}</h3>
            ${descuentoHtml}
            <div class="plan-price-wrapper">
              ${prefijoSeguro ? `<span class="plan-price-prefix">${prefijoSeguro}</span>` : ''}
              <span class="plan-price">${precioTexto}</span>
              <span class="plan-currency">CLP</span>
            </div>
            ${subtituloSeguro ? `<span class="plan-badge-hosting">${subtituloSeguro}</span>` : ''}
          </div>

          <div class="plan-divider"></div>

          <ul class="plan-features">
            ${featuresHtml}
          </ul>

          <a href="#" class="${btnClass}" ${dataAttrs}>
            ${textoBotonSeguro}
          </a>
        `;

        webGrid.appendChild(card);
      });
    }

    if (b2bGrid && planesB2b.length > 0) {
      b2bGrid.innerHTML = '';
      const hasContactoEnPagina = Boolean(document.getElementById('contacto'));
      const fallbackHref = hasContactoEnPagina ? '#contacto' : 'index.html#contacto';

      planesB2b.forEach((plan) => {
        const card = document.createElement('article');
        const estiloClase = plan.estiloTarjeta ? ` ${escapeHtml(plan.estiloTarjeta)}` : '';
        card.className = `pricing-card pricing-software-card quote-service-card${estiloClase}`;

        const nombreSeguro = escapeHtml(plan.nombre);
        const prefijoSeguro = escapeHtml(plan.prefijoPrecio);
        const badgeSuperiorSeguro = escapeHtml(plan.badgeSuperior);
        const subtituloSeguro = escapeHtml(plan.subtituloBadge);
        const textoBotonSeguro = escapeHtml(plan.textoBoton || 'Solicitar cotización');

        const badgeTopHtml = badgeSuperiorSeguro
          ? `<div class="software-badge-tag">${badgeSuperiorSeguro}</div>`
          : '';

        const caracteristicas = Array.isArray(plan.caracteristicas) ? plan.caracteristicas : [];
        const visibleLimit = 2;
        const extraCount = Math.max(0, caracteristicas.length - visibleLimit);

        const featuresHtml = caracteristicas
          .map(
            (feat, idx) => `
            <li class="feature-item${idx >= visibleLimit ? ' is-extra-feature' : ''}">
              <svg class="feature-icon" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
              <span>${escapeHtml(feat)}</span>
            </li>`
          )
          .join('');

        const toggleBtnHtml =
          extraCount > 0
            ? `<button type="button" class="b2b-toggle-btn" aria-expanded="false" data-more-label="Ver más (${extraCount})" data-less-label="Ver menos">
                <span class="b2b-toggle-text">Ver más (${extraCount})</span>
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>
              </button>`
            : '';

        card.innerHTML = `
          ${badgeTopHtml}
          <div class="plan-header">
            <h3 class="plan-name">${nombreSeguro}</h3>
            <div class="plan-price-wrapper">
              ${prefijoSeguro ? `<span class="plan-price-prefix">${prefijoSeguro}</span>` : ''}
              <span class="plan-price plan-price-quote">A cotizar</span>
            </div>
            ${subtituloSeguro ? `<p class="b2b-card-subtitle">${subtituloSeguro}</p>` : ''}
          </div>

          <div class="plan-divider"></div>

          <ul class="plan-features b2b-features-list">
            ${featuresHtml}
          </ul>
          ${toggleBtnHtml}

          <a href="${fallbackHref}" class="btn btn-secondary" data-b2b-plan-id="${Number(plan.id)}" data-plan-name="${nombreSeguro}">
            ${textoBotonSeguro}
          </a>
        `;

        b2bGrid.appendChild(card);
      });
    }

    // Re-enlazar los botones de WhatsApp, cotización B2B y toggles "Ver más"
    initWhatsAppLinks();
    initB2bCardToggles();
  } catch {
    // Mantiene el HTML estático de respaldo si falla la red
    initB2bCardToggles();
  }
}

/**
 * Toggle "Ver más / Ver menos" en las tarjetas B2B (#b2b-planes-grid)
 */
function initB2bCardToggles() {
  const b2bGrid = document.getElementById('b2b-planes-grid');
  if (!b2bGrid) return;

  b2bGrid.querySelectorAll('.pricing-software-card').forEach((card) => {
    const list = card.querySelector('.b2b-features-list');
    if (!list) return;

    const items = list.querySelectorAll('.feature-item');
    if (items.length <= 2) return;

    // Si es HTML estático de respaldo sin botón, marcar extras e inyectar botón
    if (!card.querySelector('.b2b-toggle-btn')) {
      let extraCount = 0;
      items.forEach((item, idx) => {
        if (idx >= 2) {
          item.classList.add('is-extra-feature');
          extraCount += 1;
        }
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'b2b-toggle-btn';
      btn.setAttribute('aria-expanded', 'false');
      btn.dataset.moreLabel = `Ver más (${extraCount})`;
      btn.dataset.lessLabel = 'Ver menos';
      btn.innerHTML = `<span class="b2b-toggle-text">Ver más (${extraCount})</span><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>`;
      list.insertAdjacentElement('afterend', btn);
    }

    const toggleBtn = card.querySelector('.b2b-toggle-btn');
    if (toggleBtn && !toggleBtn.dataset.toggleBound) {
      toggleBtn.dataset.toggleBound = '1';
      toggleBtn.addEventListener('click', () => {
        const expanded = card.classList.toggle('is-expanded');
        toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        const labelEl = toggleBtn.querySelector('.b2b-toggle-text');
        if (labelEl) {
          labelEl.textContent = expanded
            ? toggleBtn.dataset.lessLabel || 'Ver menos'
            : toggleBtn.dataset.moreLabel || 'Ver más';
        }
      });
    }
  });
}

/**
 * Animación progresiva del timeline de Metodología de Trabajo al entrar en viewport
 */
function initProcessTimeline() {
  const wrapper = document.getElementById('process-timeline-wrapper');
  if (!wrapper) return;

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    wrapper.classList.add('is-in-view');
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          wrapper.classList.add('is-in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  );

  observer.observe(wrapper);
}

/**
 * Efecto elegante de aparición al hacer scroll (Scroll Reveal por sección y elementos)
 */
function initScrollEffects() {
  const sections = document.querySelectorAll('main section:not(.hero), section.section:not(.hero), section.trust-strip');
  if (!sections.length) return;

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const itemSelector = [
    '.section-header',
    '.trust-metric-card',
    '.diff-editorial',
    '.arch-ecosystem',
    '.diff-footer-bar',
    '.service-card',
    '.sw-card',
    '.sw-cap-card',
    '.sw-cta-banner',
    '.process-cta-card',
    '.blog-card',
    '.faq-item',
    '.contact-info-card',
    '.contact-form-wrapper',
    '.hosting-policy-banner'
  ].join(', ');

  sections.forEach((sec) => {
    sec.classList.add('reveal-section');
    const items = sec.querySelectorAll(itemSelector);
    items.forEach((item, idx) => {
      item.classList.add('reveal-item');
      item.style.setProperty('--reveal-delay', `${Math.min(idx, 6) * 65}ms`);
    });
  });

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    sections.forEach((sec) => sec.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
  );

  sections.forEach((sec) => observer.observe(sec));
}

/**
 * Scroll suave con curva easeInOutCubic y destello elegante al llegar a la sección
 */
function smoothScrollToTarget(targetEl, targetId = '') {
  if (!targetEl) return;

  targetEl.classList.add('is-visible');

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const headerOffset = 80;
  const startY = window.pageYOffset;
  const targetY = Math.max(0, targetEl.getBoundingClientRect().top + startY - headerOffset);

  const highlightArrival = () => {
    targetEl.classList.remove('section-arrived');
    // Forzar reflow para reiniciar animación si se vuelve a la misma sección
    void targetEl.offsetWidth;
    targetEl.classList.add('section-arrived');
    setTimeout(() => targetEl.classList.remove('section-arrived'), 1200);
    if (targetId && targetId.startsWith('#') && window.history?.replaceState) {
      window.history.replaceState(null, '', targetId);
    }
  };

  if (prefersReduced || Math.abs(targetY - startY) < 4) {
    window.scrollTo(0, targetY);
    highlightArrival();
    return;
  }

  const duration = Math.min(780, Math.max(460, Math.abs(targetY - startY) * 0.35));
  let startTime = null;

  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function step(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);

    window.scrollTo(0, startY + (targetY - startY) * eased);

    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      highlightArrival();
    }
  }

  window.requestAnimationFrame(step);
}

/**
 * Preselecciona el campo #servicio cuando se llega con ?servicio=... en la URL
 */
function initServicePreselectionFromUrl() {
  const selectServicio = document.getElementById('servicio');
  if (!selectServicio) return;

  const params = new URLSearchParams(window.location.search);
  const servicioParam = params.get('servicio');
  if (!servicioParam) return;

  const opciones = Array.from(selectServicio.options);
  const targetLow = servicioParam.trim().toLowerCase();

  let match = opciones.find((opt) => opt.value.toLowerCase() === targetLow);
  if (!match) {
    match = opciones.find((opt) => {
      const val = opt.value.toLowerCase();
      if (targetLow.includes('web') && (val.includes('web') || val.includes('página'))) return true;
      if (targetLow.includes('software') && val.includes('software')) return true;
      if ((targetLow.includes('ia') || targetLow.includes('inteligencia')) && (val.includes('inteligencia') || /\bia\b/.test(val))) return true;
      if (targetLow.includes('automat') && val.includes('automat')) return true;
      return false;
    });
  }

  if (match) {
    selectServicio.value = match.value;
  }
}

/**
 * Scroll Suave con Compensación de Header
 */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        smoothScrollToTarget(targetEl, targetId);
      }
    });
  });
}
