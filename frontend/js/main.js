import { CONFIG } from './config.js';

document.addEventListener('DOMContentLoaded', () => {
  initContactDataSync();
  initNavbar();
  initFaqAccordion();
  initPlanes();
  initPortfolio();
  initWhatsAppLinks();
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

    const sections = ['planes', 'servicios', 'software', 'portafolio', 'nosotros', 'blog', 'faq'];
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
 * Acordeón Interactivo de Preguntas Frecuentes (FAQ)
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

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
}

/**
 * Generador Dinámico de Enlaces de WhatsApp y Pre-selección del Formulario
 */
function initWhatsAppLinks() {
  const numero = CONFIG.contacto.whatsappNumero;
  const selectServicio = document.getElementById('servicio');

  const floatBtn = document.querySelector('.whatsapp-float');
  if (floatBtn) {
    const msg = encodeURIComponent(`Hola ${CONFIG.empresa.nombre}, me comunico desde tu sitio web diegoluque.cl para consultar por tus servicios tecnológicos.`);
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

    btn.addEventListener('click', () => {
      if (!selectServicio) return;
      if (planName.toLowerCase().includes('inicial')) {
        selectServicio.value = 'Plan Inicial ($120.000 CLP)';
      } else if (planName.toLowerCase().includes('profesional')) {
        selectServicio.value = 'Plan Profesional ($180.000 CLP)';
      } else if (planName.toLowerCase().includes('software')) {
        selectServicio.value = 'Software a Medida (Desde $250.000 CLP)';
      }
    });
  });

  const softwareButtons = document.querySelectorAll('[data-software-quote]');
  softwareButtons.forEach((btn) => {
    const msg = encodeURIComponent(`Hola ${CONFIG.empresa.nombre}, me gustaría evaluar y cotizar un proyecto de software a medida o automatización para mi empresa.`);
    btn.setAttribute('href', `https://wa.me/${numero}?text=${msg}`);
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener noreferrer');

    btn.addEventListener('click', () => {
      if (selectServicio) {
        selectServicio.value = 'Software a Medida (Desde $250.000 CLP)';
      }
    });
  });
}

/**
 * Carga dinámica del Portafolio Autoadministrable desde /api/portafolio
 * con paginación estricta de 6 ítems por página y galería de hasta 3 imágenes WebP (4:3)
 */
async function initPortfolio() {
  const container = document.getElementById('portfolio-container');
  const paginationContainer = document.getElementById('portfolio-pagination');
  if (!container) return;

  const ITEMS_POR_PAGINA = 6;
  let paginaActual = 1;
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

  const totalPaginas = Math.max(1, Math.ceil(proyectos.length / ITEMS_POR_PAGINA));

  function renderizarPagina(pagina, hacerScroll = false) {
    paginaActual = Math.min(Math.max(1, pagina), totalPaginas);
    const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const itemsPagina = proyectos.slice(inicio, inicio + ITEMS_POR_PAGINA);

    container.innerHTML = '';

    itemsPagina.forEach((item) => {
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

      const actionHtml = tieneEnlaceExterno
        ? `<a href="${escapeHtml(item.enlace)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
             Visitar proyecto
             <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
           </a>`
        : `<a href="#contacto" class="btn btn-outline btn-sm" data-portfolio-inquiry="${tituloSeguro}" data-portfolio-plan="${escapeHtml(item.planSugerido || '')}">
             Cotizar solución similar
             <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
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
            <span style="font-size: 0.78rem; color: var(--celeste-brillante); font-weight: 600;">${etiquetaSegura}</span>
            ${actionHtml}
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

    renderizarControlesPaginacion();

    if (hacerScroll) {
      const secPortafolio = document.getElementById('portafolio');
      if (secPortafolio) {
        const top = secPortafolio.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
  }

  function renderizarControlesPaginacion() {
    if (!paginationContainer) return;

    // Si hay 6 o menos proyectos (1 sola página), ocultamos los botones de página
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
          renderizarPagina(targetPage, true);
        }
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
 * Carga dinámica de los 3 Planes Comerciales desde /api/planes
 */
async function initPlanes() {
  const grid = document.getElementById('pricing-grid');
  if (!grid) return;

  try {
    const res = await fetch('/api/planes');
    if (!res.ok) return;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.planes) || data.planes.length !== 3) return;

    grid.innerHTML = '';

    data.planes.forEach((plan) => {
      const card = document.createElement('article');
      let claseCard = 'pricing-card';
      if (plan.estiloTarjeta === 'recommended') claseCard += ' recommended';
      if (plan.estiloTarjeta === 'software') claseCard += ' pricing-software-card';
      card.className = claseCard;

      const nombreSeguro = escapeHtml(plan.nombre);
      const prefijoSeguro = escapeHtml(plan.prefijoPrecio);
      const precioTexto = formatearClp(plan.precio);
      const badgeSuperiorSeguro = escapeHtml(plan.badgeSuperior);
      const subtituloSeguro = escapeHtml(plan.subtituloBadge);
      const textoBotonSeguro = escapeHtml(plan.textoBoton || 'Cotizar este plan');

      let badgeTopHtml = '';
      if (badgeSuperiorSeguro) {
        if (plan.estiloTarjeta === 'recommended') {
          badgeTopHtml = `<div class="pricing-ribbon">${badgeSuperiorSeguro}</div>`;
        } else if (plan.estiloTarjeta === 'software') {
          badgeTopHtml = `<div class="software-badge-tag">${badgeSuperiorSeguro}</div>`;
        } else {
          badgeTopHtml = `<div class="pricing-ribbon">${badgeSuperiorSeguro}</div>`;
        }
      }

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

      const btnClass = plan.estiloTarjeta === 'recommended' ? 'btn btn-primary' : 'btn btn-secondary';
      const precioParaQuote = `${prefijoSeguro ? prefijoSeguro + ' ' : ''}${precioTexto} CLP`;
      const dataAttrs = plan.esSoftware
        ? `data-software-quote data-plan-quote="${nombreSeguro}" data-plan-price="${escapeHtml(precioParaQuote)}"`
        : `data-plan-quote="${nombreSeguro}" data-plan-price="${escapeHtml(precioParaQuote)}"`;

      const subtituloClass = plan.esSoftware ? 'plan-badge-hosting software-pill' : 'plan-badge-hosting';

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
          ${subtituloSeguro ? `<span class="${subtituloClass}">${subtituloSeguro}</span>` : ''}
        </div>

        <div class="plan-divider"></div>

        <ul class="plan-features">
          ${featuresHtml}
        </ul>

        <a href="${plan.esSoftware ? '#contacto' : '#'}" class="${btnClass}" ${dataAttrs}>
          ${textoBotonSeguro}
        </a>
      `;

      grid.appendChild(card);
    });

    // Re-enlazar los botones de WhatsApp recién renderizados con sus nuevos precios/nombres
    initWhatsAppLinks();
  } catch {
    // Mantiene el HTML estático de index.html si falla la red
  }
}

/**
 * Scroll Suave con Compensación de Header
 */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        const headerOffset = 80;
        const elementPosition = targetEl.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });
}
