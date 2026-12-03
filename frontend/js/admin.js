import { showToast } from './contacto.js';

const HERO_MIN_PROYECTOS = 3;
const HERO_MAX_PROYECTOS = 5;
const TAB_STORAGE_KEY = 'dl_admin_tab';

let proyectosCargados = [];
let imagenesConservadas = []; // URLs WebP ya guardadas en el servidor al editar
let archivosNuevos = [];      // [{ file, objectUrl, previewUrl, crop, cropState }]
let logoConservado = '';      // URL de logo actual en el servidor al editar
let archivoLogoNuevo = null;  // File de logo seleccionado localmente
let logoPreviewDataUrl = '';  // Data URL generada con FileReader para vista previa inmediata
let eliminarLogoFlag = false; // Indica si el usuario quitó el logo existente

let activarTabPorNombre = null;

document.addEventListener('DOMContentLoaded', () => {
  initEventosLogin();
  initEventosTabs();
  initEventosCropper();
  initEventosFormularioPortafolio();
  initEventosDescargaPlanesPdf();
  initEventosClientes();
  renderizarPreviewLogo();
  verificarSesion();
});

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function verificarSesion() {
  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');

  try {
    const res = await fetch('/api/admin/sesion', { credentials: 'same-origin' });
    if (res.ok) {
      const sesionData = await res.json();
      const dbPill = document.getElementById('admin-db-status-pill');
      if (dbPill && sesionData.mysql) {
        dbPill.style.display = 'inline-flex';
        if (sesionData.mysql.conectado) {
          dbPill.textContent = `✓ MySQL: ${sesionData.mysql.database || 'Conectado'}`;
          dbPill.style.background = 'rgba(16, 185, 129, 0.14)';
          dbPill.style.borderColor = 'rgba(16, 185, 129, 0.45)';
          dbPill.style.color = '#10B981';
        } else {
          const detalleErr = sesionData.mysql.error ? ` (${sesionData.mysql.error})` : '';
          dbPill.textContent = `⚠ Modo Respaldo JSON${detalleErr}`;
          dbPill.title = sesionData.mysql.error || 'Sin conexión a MySQL';
          dbPill.style.background = 'rgba(245, 158, 11, 0.16)';
          dbPill.style.borderColor = 'rgba(245, 158, 11, 0.45)';
          dbPill.style.color = '#F59E0B';
        }
      }
      loginView.style.display = 'none';
      dashboardView.style.display = 'block';
      await cargarProyectosAdmin();

      const tabGuardado = sessionStorage.getItem(TAB_STORAGE_KEY);
      if (tabGuardado && typeof activarTabPorNombre === 'function') {
        await activarTabPorNombre(tabGuardado);
      }
      return;
    }
  } catch {
    // Error de red
  }

  loginView.style.display = 'block';
  dashboardView.style.display = 'none';
}

function initEventosLogin() {
  const loginForm = document.getElementById('login-form');
  const logoutBtn = document.getElementById('btn-logout');

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const usuario = document.getElementById('admin-user').value.trim();
    const password = document.getElementById('admin-pass').value.trim();

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ usuario, password })
      });
      const data = await res.json();

      if (res.ok && data.ok) {
        showToast('Bienvenido al panel de administración', 'success');
        await verificarSesion();
      } else {
        showToast(data.error || 'Credenciales inválidas', 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor', 'error');
    }
  });

  logoutBtn?.addEventListener('click', async () => {
    sessionStorage.removeItem(TAB_STORAGE_KEY);
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    window.location.reload();
  });
}

function initEventosTabs() {
  const btnPortafolio = document.getElementById('tab-btn-portafolio');
  const btnPlanes = document.getElementById('tab-btn-planes');
  const btnClientes = document.getElementById('tab-btn-clientes');
  const btnLeads = document.getElementById('tab-btn-leads');
  const secPortafolio = document.getElementById('tab-portafolio');
  const secPlanes = document.getElementById('tab-planes');
  const secClientes = document.getElementById('tab-clientes');
  const secLeads = document.getElementById('tab-leads');

  const activarTab = (btnActivo, secActiva, displayStyle = 'block', tabKey = 'portafolio') => {
    [btnPortafolio, btnPlanes, btnClientes, btnLeads].forEach((b) => {
      if (b) b.className = b === btnActivo ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    });
    [secPortafolio, secPlanes, secClientes, secLeads].forEach((s) => {
      if (s) s.style.display = s === secActiva ? displayStyle : 'none';
    });
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, tabKey);
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  };

  activarTabPorNombre = async (tabKey) => {
    if (tabKey === 'planes') {
      activarTab(btnPlanes, secPlanes, 'block', 'planes');
      await cargarPlanesAdmin();
    } else if (tabKey === 'clientes') {
      activarTab(btnClientes, secClientes, 'block', 'clientes');
      await cargarClientesAdmin();
    } else if (tabKey === 'leads') {
      activarTab(btnLeads, secLeads, 'block', 'leads');
      await cargarLeadsAdmin();
    } else {
      activarTab(btnPortafolio, secPortafolio, 'grid', 'portafolio');
    }
  };

  btnPortafolio?.addEventListener('click', () => {
    activarTab(btnPortafolio, secPortafolio, 'grid', 'portafolio');
  });

  btnPlanes?.addEventListener('click', async () => {
    activarTab(btnPlanes, secPlanes, 'block', 'planes');
    await cargarPlanesAdmin();
  });

  btnClientes?.addEventListener('click', async () => {
    activarTab(btnClientes, secClientes, 'block', 'clientes');
    await cargarClientesAdmin();
  });

  btnLeads?.addEventListener('click', async () => {
    activarTab(btnLeads, secLeads, 'block', 'leads');
    await cargarLeadsAdmin();
  });
}

function obtenerInicialProyecto(titulo) {
  const limpio = String(titulo || '').trim();
  return limpio ? limpio.charAt(0).toUpperCase() : 'P';
}

function actualizarIndicadoresHero() {
  const heroActivos = proyectosCargados.filter((p) => p.destacadoHero).length;
  const heroPill = document.getElementById('hero-counter-pill');
  const formHint = document.getElementById('form-hero-hint');

  if (heroPill) {
    heroPill.textContent = `★ Barra Hero: ${heroActivos}/${HERO_MAX_PROYECTOS} (mín. ${HERO_MIN_PROYECTOS})`;
  }
  if (formHint) {
    formHint.textContent = `Activos ahora: ${heroActivos}/${HERO_MAX_PROYECTOS} (mínimo ${HERO_MIN_PROYECTOS}, máximo ${HERO_MAX_PROYECTOS}).`;
  }
}

function formatearPesoArchivo(bytes = 0) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function obtenerEtiquetaFormato(file) {
  const mime = String(file?.type || '').toLowerCase();
  if (mime.includes('png')) return 'PNG';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'JPG';
  if (mime.includes('webp')) return 'WebP';
  if (mime.includes('avif')) return 'AVIF';
  if (mime.includes('svg')) return 'SVG';
  const ext = String(file?.name || '').split('.').pop()?.toUpperCase();
  return ext || 'IMG';
}

function renderizarPreviewLogo() {
  const preview = document.getElementById('logo-hero-preview');
  const thumb = document.getElementById('logo-preview-thumb');
  const statusEl = document.getElementById('logo-file-status');
  const btnRemove = document.getElementById('btn-remove-logo');
  const tituloInput = document.getElementById('proy-titulo');
  if (!preview) return;

  const titulo = (tituloInput?.value || '').trim() || 'Nombre del Proyecto';
  const inicial = obtenerInicialProyecto(titulo);
  let logoSrc = '';
  let statusText = 'Sin logo seleccionado (usa inicial)';

  if (archivoLogoNuevo && logoPreviewDataUrl) {
    logoSrc = logoPreviewDataUrl;
    const fmt = obtenerEtiquetaFormato(archivoLogoNuevo);
    const peso = formatearPesoArchivo(archivoLogoNuevo.size);
    const sufijo = fmt === 'SVG' ? `${peso} · SVG` : `${fmt} ${peso} → WebP`;
    statusText = `✓ ${archivoLogoNuevo.name} (${sufijo})`;
  } else if (logoConservado && !eliminarLogoFlag) {
    logoSrc = logoConservado;
    const nombreArchivo = logoConservado.split('/').pop() || 'logo';
    statusText = `✓ Logo actual: ${nombreArchivo}`;
  }

  if (logoSrc) {
    const imgHero = document.createElement('img');
    imgHero.src = logoSrc;
    imgHero.alt = titulo;
    const spanHero = document.createElement('span');
    spanHero.textContent = titulo;
    preview.innerHTML = '';
    preview.appendChild(imgHero);
    preview.appendChild(spanHero);

    if (thumb) {
      const imgThumb = document.createElement('img');
      imgThumb.src = logoSrc;
      imgThumb.alt = `Vista previa logo ${titulo}`;
      thumb.innerHTML = '';
      thumb.appendChild(imgThumb);
    }

    if (statusEl) {
      statusEl.textContent = statusText;
      statusEl.classList.add('has-logo');
    }
    if (btnRemove) btnRemove.style.display = 'inline-flex';
  } else {
    preview.innerHTML = `
      <span class="logo-fallback-circle">${escapeHtml(inicial)}</span>
      <span>${escapeHtml(titulo)}</span>
    `;
    if (thumb) {
      thumb.innerHTML = `<span class="logo-fallback-circle" style="width: 36px; height: 36px; font-size: 1rem;">${escapeHtml(inicial)}</span>`;
    }
    if (statusEl) {
      statusEl.textContent = statusText;
      statusEl.classList.remove('has-logo');
    }
    if (btnRemove) btnRemove.style.display = 'none';
  }
}

function seleccionarArchivoLogo(file) {
  if (!file) return;
  const esImagenValida =
    /^image\/(svg\+xml|png|webp|jpeg|jpg|avif|gif)$/i.test(file.type) ||
    /\.(svg|png|webp|jpe?g|avif|gif)$/i.test(file.name || '');

  if (!esImagenValida) {
    showToast('Formato de logo no soportado. Usa SVG, PNG, WebP o JPG.', 'error');
    return;
  }

  archivoLogoNuevo = file;
  eliminarLogoFlag = false;

  const reader = new FileReader();
  reader.onload = (ev) => {
    logoPreviewDataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
    renderizarPreviewLogo();
  };
  reader.onerror = () => {
    logoPreviewDataUrl = URL.createObjectURL(file);
    renderizarPreviewLogo();
  };
  reader.readAsDataURL(file);
}

async function cargarProyectosAdmin() {
  const container = document.getElementById('admin-projects-container');
  const counter = document.getElementById('proyectos-counter');
  if (!container) return;

  try {
    const res = await fetch('/api/portafolio');
    const data = await res.json();
    proyectosCargados = data.proyectos || [];
    counter.textContent = `${proyectosCargados.length} proyectos publicados`;
    actualizarIndicadoresHero();

    container.innerHTML = '';

    proyectosCargados.forEach((p) => {
      const imgs = Array.isArray(p.imagenes) ? p.imagenes : [];
      const portada = imgs[0] || '';
      const estaEnHero = Boolean(p.destacadoHero);
      const logoHtml = p.logo
        ? `<img src="${escapeHtml(p.logo)}" alt="Logo ${escapeHtml(p.titulo)}">`
        : `<span class="logo-fallback-circle" style="width: 22px; height: 22px; font-size: 0.7rem;">${escapeHtml(obtenerInicialProyecto(p.titulo))}</span>`;

      const item = document.createElement('div');
      item.className = 'admin-proj-item';
      item.innerHTML = `
        <div class="admin-proj-thumb">
          ${
            portada
              ? `<img src="${escapeHtml(portada)}" alt="${escapeHtml(p.titulo)}">`
              : `<div style="text-align: center; color: var(--gris-texto); font-size: 0.8rem; padding: 12px;">
                   Sin fotos subidas<br><span style="color: var(--celeste-brillante);">(Usa ícono por defecto)</span>
                 </div>`
          }
          <span class="admin-proj-count">${imgs.length}/3 WebP (4:3)</span>
        </div>
        <div class="admin-proj-body">
          <div style="font-size: 0.72rem; color: var(--celeste-brillante); font-weight: 700; text-transform: uppercase; margin-bottom: 4px;">
            Orden #${p.orden} · ${escapeHtml(p.categoria)}
          </div>
          <div class="admin-proj-title-row">
            <span class="admin-proj-logo-chip" title="${p.logo ? 'Logo asignado' : 'Sin logo (usa inicial)'}">
              ${logoHtml}
            </span>
            <h3 style="font-size: 1.05rem;">${escapeHtml(p.titulo)}</h3>
          </div>
          <p style="font-size: 0.84rem; color: var(--gris-texto); line-height: 1.5; margin-bottom: 14px; flex-grow: 1;">
            ${escapeHtml(p.descripcion)}
          </p>
          <button type="button" class="btn-hero-toggle ${estaEnHero ? 'is-active' : ''}" data-toggle-hero-id="${p.id}">
            ${estaEnHero ? '★ Activo en barra Hero' : '☆ Activar en barra Hero'}
          </button>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn btn-secondary btn-sm" style="flex: 1;" data-edit-id="${p.id}">Editar / Logo</button>
            <button type="button" class="btn btn-outline btn-sm" style="color: #EF4444; border-color: rgba(239,68,68,0.35);" data-delete-id="${p.id}">Eliminar</button>
          </div>
        </div>
      `;
      container.appendChild(item);
    });

    container.querySelectorAll('[data-toggle-hero-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-toggle-hero-id'));
        const proy = proyectosCargados.find((x) => Number(x.id) === id);
        if (!proy) return;

        const nuevoEstado = !proy.destacadoHero;
        const heroActivos = proyectosCargados.filter((x) => x.destacadoHero).length;

        if (nuevoEstado && heroActivos >= HERO_MAX_PROYECTOS) {
          showToast(`Máximo ${HERO_MAX_PROYECTOS} proyectos activos en la barra Hero. Desactiva uno primero.`, 'error');
          return;
        }
        if (!nuevoEstado && proyectosCargados.length >= HERO_MIN_PROYECTOS && heroActivos <= HERO_MIN_PROYECTOS) {
          showToast(`Deben mantenerse al menos ${HERO_MIN_PROYECTOS} proyectos activos en la barra Hero.`, 'error');
          return;
        }

        btn.disabled = true;
        try {
          const resToggle = await fetch(`/api/portafolio/${id}/hero`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ destacadoHero: nuevoEstado })
          });
          const dataToggle = await resToggle.json();

          if (resToggle.ok && dataToggle.ok) {
            showToast(dataToggle.mensaje || 'Estado en Hero actualizado', 'success');
            if (document.getElementById('proy-id').value === String(id)) {
              document.getElementById('proy-destacado-hero').checked = nuevoEstado;
            }
            await cargarProyectosAdmin();
          } else {
            showToast(dataToggle.error || 'No se pudo actualizar la barra Hero', 'error');
            btn.disabled = false;
          }
        } catch {
          showToast('Error de red al actualizar la barra Hero', 'error');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-edit-id'));
        const proy = proyectosCargados.find((x) => Number(x.id) === id);
        if (proy) cargarEnFormulario(proy);
      });
    });

    container.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-delete-id'));
        const proy = proyectosCargados.find((x) => Number(x.id) === id);
        if (!proy) return;
        if (!confirm(`¿Seguro que deseas eliminar "${proy.titulo}" y sus imágenes?`)) return;

        const resDel = await fetch(`/api/portafolio/${id}`, { method: 'DELETE' });
        if (resDel.ok) {
          showToast('Proyecto eliminado', 'success');
          if (document.getElementById('proy-id').value === String(id)) {
            limpiarFormulario();
          }
          await cargarProyectosAdmin();
        } else {
          showToast('No se pudo eliminar el proyecto', 'error');
        }
      });
    });
  } catch {
    showToast('Error al cargar proyectos', 'error');
  }
}

function liberarUrlsArchivosNuevos() {
  archivosNuevos.forEach((entry) => {
    if (entry?.objectUrl) {
      try {
        URL.revokeObjectURL(entry.objectUrl);
      } catch {
        // Ignorar
      }
    }
  });
}

/* ============================================================
   EDITOR INTERACTIVO DE ENCUADRE 4:3 (ELEGIR ZONA VISIBLE)
   ============================================================ */
const cropperCtx = {
  indiceActivo: -1,
  colaIndices: [],
  imgW: 0,
  imgH: 0,
  stageW: 480,
  stageH: 360,
  baseScale: 1,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  startOffsetX: 0,
  startOffsetY: 0
};

function clampValor(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function actualizarTransformCropper() {
  const stageImg = document.getElementById('crop-stage-img');
  const zoomRange = document.getElementById('crop-zoom-range');
  const zoomLabel = document.getElementById('crop-zoom-label');
  if (!stageImg || !cropperCtx.imgW || !cropperCtx.imgH) return;

  const scale = cropperCtx.baseScale * cropperCtx.zoom;
  const dispW = cropperCtx.imgW * scale;
  const dispH = cropperCtx.imgH * scale;

  const minX = Math.min(0, cropperCtx.stageW - dispW);
  const minY = Math.min(0, cropperCtx.stageH - dispH);

  cropperCtx.offsetX = clampValor(cropperCtx.offsetX, minX, 0);
  cropperCtx.offsetY = clampValor(cropperCtx.offsetY, minY, 0);

  stageImg.style.width = `${dispW}px`;
  stageImg.style.height = `${dispH}px`;
  stageImg.style.transform = `translate3d(${cropperCtx.offsetX}px, ${cropperCtx.offsetY}px, 0)`;

  if (zoomRange) zoomRange.value = String(cropperCtx.zoom.toFixed(2));
  if (zoomLabel) zoomLabel.textContent = `${Math.round(cropperCtx.zoom * 100)}%`;
}

function aplicarZoomCropper(nuevoZoom) {
  const clampedZoom = clampValor(Number(nuevoZoom) || 1, 1, 3);
  const oldScale = cropperCtx.baseScale * cropperCtx.zoom;
  const newScale = cropperCtx.baseScale * clampedZoom;

  // Mantener centrado el punto que el usuario está mirando al hacer zoom
  const centerImgX = (cropperCtx.stageW / 2 - cropperCtx.offsetX) / oldScale;
  const centerImgY = (cropperCtx.stageH / 2 - cropperCtx.offsetY) / oldScale;

  cropperCtx.zoom = clampedZoom;
  cropperCtx.offsetX = cropperCtx.stageW / 2 - centerImgX * newScale;
  cropperCtx.offsetY = cropperCtx.stageH / 2 - centerImgY * newScale;

  actualizarTransformCropper();
}

function alinearCropper(posicion) {
  const scale = cropperCtx.baseScale * cropperCtx.zoom;
  const dispW = cropperCtx.imgW * scale;
  const dispH = cropperCtx.imgH * scale;

  if (posicion === 'top') {
    cropperCtx.offsetY = 0;
  } else if (posicion === 'bottom') {
    cropperCtx.offsetY = cropperCtx.stageH - dispH;
  } else if (posicion === 'left') {
    cropperCtx.offsetX = 0;
  } else if (posicion === 'right') {
    cropperCtx.offsetX = cropperCtx.stageW - dispW;
  } else {
    cropperCtx.offsetX = (cropperCtx.stageW - dispW) / 2;
    cropperCtx.offsetY = (cropperCtx.stageH - dispH) / 2;
  }
  actualizarTransformCropper();
}

function calcularRecorteNormalizadoActual() {
  const scale = cropperCtx.baseScale * cropperCtx.zoom;
  const xPx = -cropperCtx.offsetX / scale;
  const yPx = -cropperCtx.offsetY / scale;
  const wPx = cropperCtx.stageW / scale;
  const hPx = cropperCtx.stageH / scale;

  const x = clampValor(xPx / cropperCtx.imgW, 0, 0.98);
  const y = clampValor(yPx / cropperCtx.imgH, 0, 0.98);
  const w = clampValor(wPx / cropperCtx.imgW, 0.02, 1 - x);
  const h = clampValor(hPx / cropperCtx.imgH, 0.02, 1 - y);

  return {
    x: Number(x.toFixed(6)),
    y: Number(y.toFixed(6)),
    w: Number(w.toFixed(6)),
    h: Number(h.toFixed(6))
  };
}

function generarMiniaturaRecortada(imgEl, crop) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const sx = crop.x * imgEl.naturalWidth;
    const sy = crop.y * imgEl.naturalHeight;
    const sw = crop.w * imgEl.naturalWidth;
    const sh = crop.h * imgEl.naturalHeight;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.85);
  } catch {
    return '';
  }
}

function cerrarModalCropper() {
  const modal = document.getElementById('crop-modal');
  if (modal) modal.classList.remove('open');
  cropperCtx.indiceActivo = -1;
  cropperCtx.colaIndices = [];
  cropperCtx.dragging = false;
}

function abrirCropperParaIndice(indice, colaSiguientes = []) {
  const entry = archivosNuevos[indice];
  const modal = document.getElementById('crop-modal');
  const stage = document.getElementById('crop-stage');
  const stageImg = document.getElementById('crop-stage-img');
  const queueLabel = document.getElementById('crop-queue-indicator');
  const titleEl = document.getElementById('crop-modal-title');
  if (!entry || !modal || !stage || !stageImg) return;

  cropperCtx.indiceActivo = indice;
  cropperCtx.colaIndices = [...colaSiguientes];

  if (titleEl) {
    titleEl.textContent = `Elegir zona visible (4:3) · ${entry.file.name}`;
  }
  if (queueLabel) {
    const restantes = colaSiguientes.length;
    queueLabel.textContent =
      restantes > 0
        ? `Proporción final: 1200×900 WebP · Quedan ${restantes} más por encuadrar`
        : 'Proporción final: 1200×900 WebP';
  }

  modal.classList.add('open');

  const inicializarEnStage = () => {
    const rect = stage.getBoundingClientRect();
    cropperCtx.stageW = rect.width || 480;
    cropperCtx.stageH = rect.height || 360;
    cropperCtx.imgW = stageImg.naturalWidth || 1200;
    cropperCtx.imgH = stageImg.naturalHeight || 900;
    cropperCtx.baseScale = Math.max(
      cropperCtx.stageW / cropperCtx.imgW,
      cropperCtx.stageH / cropperCtx.imgH
    );

    if (entry.crop) {
      // Restaurar el encuadre previo exacto
      const scaleX = cropperCtx.stageW / (entry.crop.w * cropperCtx.imgW);
      const scaleY = cropperCtx.stageH / (entry.crop.h * cropperCtx.imgH);
      const restoredScale = Math.max(scaleX, scaleY);
      cropperCtx.zoom = clampValor(restoredScale / cropperCtx.baseScale, 1, 3);
      const finalScale = cropperCtx.baseScale * cropperCtx.zoom;
      cropperCtx.offsetX = -entry.crop.x * cropperCtx.imgW * finalScale;
      cropperCtx.offsetY = -entry.crop.y * cropperCtx.imgH * finalScale;
    } else {
      cropperCtx.zoom = 1;
      const dispW = cropperCtx.imgW * cropperCtx.baseScale;
      const dispH = cropperCtx.imgH * cropperCtx.baseScale;
      cropperCtx.offsetX = (cropperCtx.stageW - dispW) / 2;
      cropperCtx.offsetY = (cropperCtx.stageH - dispH) / 2;
    }

    actualizarTransformCropper();
  };

  stageImg.onload = inicializarEnStage;
  stageImg.src = entry.objectUrl;
  if (stageImg.complete && stageImg.naturalWidth > 0) {
    inicializarEnStage();
  }
}

function initEventosCropper() {
  const modal = document.getElementById('crop-modal');
  const stage = document.getElementById('crop-stage');
  const stageImg = document.getElementById('crop-stage-img');
  const zoomRange = document.getElementById('crop-zoom-range');
  const btnZoomIn = document.getElementById('btn-crop-zoom-in');
  const btnZoomOut = document.getElementById('btn-crop-zoom-out');
  const btnApply = document.getElementById('btn-crop-apply');
  const btnCancel = document.getElementById('btn-crop-cancel');
  const btnClose = document.getElementById('btn-crop-close');
  if (!modal || !stage || !stageImg) return;

  stage.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cropperCtx.dragging = true;
    cropperCtx.dragStartX = e.clientX;
    cropperCtx.dragStartY = e.clientY;
    cropperCtx.startOffsetX = cropperCtx.offsetX;
    cropperCtx.startOffsetY = cropperCtx.offsetY;
    stage.classList.add('dragging');
    stage.setPointerCapture?.(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!cropperCtx.dragging) return;
    const dx = e.clientX - cropperCtx.dragStartX;
    const dy = e.clientY - cropperCtx.dragStartY;
    cropperCtx.offsetX = cropperCtx.startOffsetX + dx;
    cropperCtx.offsetY = cropperCtx.startOffsetY + dy;
    actualizarTransformCropper();
  });

  const terminarArrastre = () => {
    if (!cropperCtx.dragging) return;
    cropperCtx.dragging = false;
    stage.classList.remove('dragging');
  };

  stage.addEventListener('pointerup', terminarArrastre);
  stage.addEventListener('pointercancel', terminarArrastre);

  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      aplicarZoomCropper(cropperCtx.zoom + delta);
    },
    { passive: false }
  );

  zoomRange?.addEventListener('input', (e) => {
    aplicarZoomCropper(Number(e.target.value));
  });

  btnZoomIn?.addEventListener('click', () => aplicarZoomCropper(cropperCtx.zoom + 0.15));
  btnZoomOut?.addEventListener('click', () => aplicarZoomCropper(cropperCtx.zoom - 0.15));

  modal.querySelectorAll('[data-crop-align]').forEach((btn) => {
    btn.addEventListener('click', () => {
      alinearCropper(btn.getAttribute('data-crop-align'));
    });
  });

  const avanzarOFinalizar = () => {
    const siguiente = cropperCtx.colaIndices.shift();
    if (siguiente !== undefined && archivosNuevos[siguiente]) {
      abrirCropperParaIndice(siguiente, cropperCtx.colaIndices);
    } else {
      cerrarModalCropper();
    }
  };

  btnApply?.addEventListener('click', () => {
    const entry = archivosNuevos[cropperCtx.indiceActivo];
    if (entry) {
      const crop = calcularRecorteNormalizadoActual();
      entry.crop = crop;
      const thumbUrl = generarMiniaturaRecortada(stageImg, crop);
      if (thumbUrl) entry.previewUrl = thumbUrl;
      renderizarSlotsPreview();
    }
    avanzarOFinalizar();
  });

  const cancelarOCerrar = () => {
    avanzarOFinalizar();
  };

  btnCancel?.addEventListener('click', cancelarOCerrar);
  btnClose?.addEventListener('click', cerrarModalCropper);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      cerrarModalCropper();
    }
  });
}

function renderizarSlotsPreview() {
  const slotsContainer = document.getElementById('preview-slots');
  if (!slotsContainer) return;
  slotsContainer.innerHTML = '';

  // 1. Imágenes ya existentes en el servidor
  imagenesConservadas.forEach((url, idx) => {
    const slot = document.createElement('div');
    slot.className = 'preview-slot';
    slot.innerHTML = `
      <img src="${escapeHtml(url)}" alt="Imagen guardada ${idx + 1}">
      <span class="preview-slot-badge">WebP 4:3</span>
      <button type="button" class="preview-slot-remove" title="Quitar imagen" data-remove-saved="${idx}">×</button>
    `;
    slotsContainer.appendChild(slot);
  });

  // 2. Archivos nuevos seleccionados localmente (con botón para re-encuadrar 4:3)
  archivosNuevos.forEach((entry, idx) => {
    const file = entry.file;
    const slot = document.createElement('div');
    slot.className = 'preview-slot';
    const srcMostrar = entry.previewUrl || entry.objectUrl;
    const fmt = obtenerEtiquetaFormato(file);
    const peso = formatearPesoArchivo(file.size);
    const etiqueta = entry.crop ? `Encuadre ✓ · ${fmt}→WebP` : `${fmt}→WebP · ${peso}`;

    slot.innerHTML = `
      <img src="${srcMostrar}" alt="Nueva imagen ${idx + 1}">
      <button type="button" class="preview-slot-crop" title="Elegir zona visible en la web (4:3)" data-crop-new="${idx}">✂ Encuadrar</button>
      <span class="preview-slot-badge">${escapeHtml(etiqueta)}</span>
      <button type="button" class="preview-slot-remove" title="Quitar imagen" data-remove-new="${idx}">×</button>
    `;
    slotsContainer.appendChild(slot);
  });

  slotsContainer.querySelectorAll('[data-remove-saved]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove-saved'));
      imagenesConservadas.splice(idx, 1);
      renderizarSlotsPreview();
    });
  });

  slotsContainer.querySelectorAll('[data-crop-new]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-crop-new'));
      if (archivosNuevos[idx]) {
        abrirCropperParaIndice(idx, []);
      }
    });
  });

  slotsContainer.querySelectorAll('[data-remove-new]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove-new'));
      const [eliminado] = archivosNuevos.splice(idx, 1);
      if (eliminado?.objectUrl) {
        try {
          URL.revokeObjectURL(eliminado.objectUrl);
        } catch {
          // Ignorar
        }
      }
      renderizarSlotsPreview();
    });
  });
}

function cargarEnFormulario(proy) {
  document.getElementById('form-modal-title').textContent = `Editando #${proy.id}`;
  document.getElementById('btn-cancel-edit').style.display = 'inline-flex';
  document.getElementById('btn-save-project').textContent = 'Actualizar Proyecto';

  document.getElementById('proy-id').value = proy.id;
  document.getElementById('proy-titulo').value = proy.titulo;
  document.getElementById('proy-categoria').value = proy.categoria;
  document.getElementById('proy-orden').value = proy.orden || 1;
  document.getElementById('proy-etiqueta').value = proy.etiquetaVisual || '';
  document.getElementById('proy-descripcion').value = proy.descripcion;
  document.getElementById('proy-enlace').value = proy.enlace || '';
  document.getElementById('proy-plan').value = proy.planSugerido || 'Software a Medida (A cotizar)';
  document.getElementById('proy-destacado-hero').checked = Boolean(proy.destacadoHero);

  imagenesConservadas = Array.isArray(proy.imagenes) ? [...proy.imagenes] : [];
  liberarUrlsArchivosNuevos();
  archivosNuevos = [];
  logoConservado = proy.logo || '';
  archivoLogoNuevo = null;
  logoPreviewDataUrl = '';
  eliminarLogoFlag = false;
  const inputLogo = document.getElementById('proy-logo');
  if (inputLogo) inputLogo.value = '';

  renderizarPreviewLogo();
  renderizarSlotsPreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpiarFormulario() {
  document.getElementById('form-modal-title').textContent = 'Nuevo Proyecto';
  document.getElementById('btn-cancel-edit').style.display = 'none';
  document.getElementById('btn-save-project').textContent = 'Guardar Proyecto';
  document.getElementById('portfolio-form').reset();
  document.getElementById('proy-id').value = '';
  document.getElementById('proy-destacado-hero').checked = false;
  imagenesConservadas = [];
  liberarUrlsArchivosNuevos();
  archivosNuevos = [];
  logoConservado = '';
  archivoLogoNuevo = null;
  logoPreviewDataUrl = '';
  eliminarLogoFlag = false;
  const inputLogo = document.getElementById('proy-logo');
  if (inputLogo) inputLogo.value = '';

  renderizarPreviewLogo();
  renderizarSlotsPreview();
}

function initEventosFormularioPortafolio() {
  const inputImagenes = document.getElementById('proy-imagenes');
  const inputLogo = document.getElementById('proy-logo');
  const logoUploadBox = document.getElementById('logo-upload-box');
  const btnRemoveLogo = document.getElementById('btn-remove-logo');
  const inputTitulo = document.getElementById('proy-titulo');
  const btnCancel = document.getElementById('btn-cancel-edit');
  const form = document.getElementById('portfolio-form');
  const btnSave = document.getElementById('btn-save-project');

  btnCancel?.addEventListener('click', limpiarFormulario);

  inputTitulo?.addEventListener('input', () => {
    renderizarPreviewLogo();
  });

  inputLogo?.addEventListener('change', (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    seleccionarArchivoLogo(file);
    inputLogo.value = '';
  });

  if (logoUploadBox) {
    logoUploadBox.addEventListener('dragover', (e) => {
      e.preventDefault();
      logoUploadBox.classList.add('drag-over');
    });
    logoUploadBox.addEventListener('dragleave', () => {
      logoUploadBox.classList.remove('drag-over');
    });
    logoUploadBox.addEventListener('drop', (e) => {
      e.preventDefault();
      logoUploadBox.classList.remove('drag-over');
      const file = (e.dataTransfer?.files || [])[0];
      if (file) seleccionarArchivoLogo(file);
    });
  }

  btnRemoveLogo?.addEventListener('click', () => {
    archivoLogoNuevo = null;
    logoPreviewDataUrl = '';
    logoConservado = '';
    eliminarLogoFlag = true;
    if (inputLogo) inputLogo.value = '';
    renderizarPreviewLogo();
  });

  const agregarArchivosImagenes = (listaArchivos) => {
    const validos = Array.from(listaArchivos || []).filter((f) => {
      const okMime = /^image\/(jpeg|jpg|pjpeg|png|x-png|webp|avif|gif)$/i.test(f.type || '');
      const okExt = /\.(jpe?g|png|webp|avif|gif)$/i.test(f.name || '');
      return okMime || okExt;
    });

    if (validos.length === 0) {
      showToast('Solo se admiten imágenes en formato JPEG, JPG, PNG, WebP o AVIF.', 'error');
      return;
    }

    const totalActual = imagenesConservadas.length + archivosNuevos.length;
    const disponibles = 3 - totalActual;

    if (disponibles <= 0) {
      showToast('Máximo 3 imágenes permitidas por proyecto. Quita una si deseas reemplazarla.', 'error');
      return;
    }

    if (validos.length > disponibles) {
      showToast(`Solo se agregaron ${disponibles} imagen(es) para no superar el límite de 3 por proyecto.`, 'error');
    }

    const seleccionados = validos.slice(0, disponibles);
    const indiceInicio = archivosNuevos.length;
    const nuevosIndices = [];

    seleccionados.forEach((file, i) => {
      archivosNuevos.push({
        file,
        objectUrl: URL.createObjectURL(file),
        previewUrl: '',
        crop: null
      });
      nuevosIndices.push(indiceInicio + i);
    });

    renderizarSlotsPreview();

    // Abrir automáticamente el editor visual de encuadre 4:3 para elegir qué parte mostrar en la web
    if (nuevosIndices.length > 0) {
      abrirCropperParaIndice(nuevosIndices[0], nuevosIndices.slice(1));
    }
  };

  inputImagenes?.addEventListener('change', (e) => {
    agregarArchivosImagenes(e.target.files);
    inputImagenes.value = '';
  });

  const dropzoneLabel = document.getElementById('dropzone-label');
  if (dropzoneLabel) {
    dropzoneLabel.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzoneLabel.classList.add('drag-over');
    });
    dropzoneLabel.addEventListener('dragleave', () => {
      dropzoneLabel.classList.remove('drag-over');
    });
    dropzoneLabel.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzoneLabel.classList.remove('drag-over');
      if (e.dataTransfer?.files?.length) {
        agregarArchivosImagenes(e.dataTransfer.files);
      }
    });
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const idEdicion = document.getElementById('proy-id').value.trim();
    const destacadoHero = Boolean(document.getElementById('proy-destacado-hero')?.checked);

    // Validación anticipada mín. 3 / máx. 5 en barra Hero
    const heroActivos = proyectosCargados.filter((p) => p.destacadoHero).length;
    const proyActual = idEdicion ? proyectosCargados.find((p) => String(p.id) === idEdicion) : null;
    const eraHero = Boolean(proyActual?.destacadoHero);

    if (destacadoHero && !eraHero && heroActivos >= HERO_MAX_PROYECTOS) {
      showToast(`Máximo ${HERO_MAX_PROYECTOS} proyectos activos en la barra Hero. Desactiva otro primero.`, 'error');
      return;
    }
    if (!destacadoHero && eraHero && proyectosCargados.length >= HERO_MIN_PROYECTOS && heroActivos <= HERO_MIN_PROYECTOS) {
      showToast(`Deben mantenerse al menos ${HERO_MIN_PROYECTOS} proyectos activos en la barra Hero.`, 'error');
      return;
    }

    const formData = new FormData();

    formData.append('titulo', document.getElementById('proy-titulo').value.trim());
    formData.append('categoria', document.getElementById('proy-categoria').value.trim());
    formData.append('orden', document.getElementById('proy-orden').value);
    formData.append('etiquetaVisual', document.getElementById('proy-etiqueta').value.trim());
    formData.append('descripcion', document.getElementById('proy-descripcion').value.trim());
    formData.append('enlace', document.getElementById('proy-enlace').value.trim());
    formData.append('planSugerido', document.getElementById('proy-plan').value);
    formData.append('destacadoHero', destacadoHero ? 'true' : 'false');

    if (archivoLogoNuevo) {
      formData.append('logo', archivoLogoNuevo);
    } else if (eliminarLogoFlag) {
      formData.append('eliminarLogo', 'true');
    }

    if (idEdicion) {
      formData.append('imagenesConservadas', JSON.stringify(imagenesConservadas));
    }

    const recortesPayload = archivosNuevos.map((entry) => entry.crop || null);
    formData.append('recortesImagenes', JSON.stringify(recortesPayload));

    archivosNuevos.forEach((entry) => {
      formData.append('imagenes', entry.file);
    });

    const textoOriginal = btnSave.textContent;
    btnSave.disabled = true;
    btnSave.textContent = 'Optimizando archivos y guardando...';

    try {
      const url = idEdicion ? `/api/portafolio/${idEdicion}` : '/api/portafolio';
      const method = idEdicion ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.ok) {
        showToast(data.mensaje || 'Proyecto guardado con éxito', 'success');
        limpiarFormulario();
        await cargarProyectosAdmin();
      } else {
        showToast(data.error || 'No se pudo guardar el proyecto', 'error');
      }
    } catch {
      showToast('Error de red al guardar el proyecto', 'error');
    } finally {
      btnSave.disabled = false;
      btnSave.textContent = textoOriginal;
    }
  });
}

async function cargarLeadsAdmin() {
  const tbody = document.getElementById('leads-tbody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/leads');
    const data = await res.json();
    const leads = data.leads || [];

    if (leads.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--gris-texto);">Aún no hay leads registrados.</td></tr>';
      return;
    }

    tbody.innerHTML = leads
      .map((l) => {
        const fecha = new Date(l.creado_en || l.fecha || Date.now()).toLocaleString('es-CL');
        return `
          <tr>
            <td style="white-space: nowrap; color: var(--text-secondary); font-size: 0.82rem;">${escapeHtml(fecha)}</td>
            <td style="font-weight: 600; color: var(--text-primary);">${escapeHtml(l.nombre)}</td>
            <td style="color: var(--accent-primary); font-weight: 600;">${escapeHtml(l.servicio)}</td>
            <td>
              <div><a href="mailto:${escapeHtml(l.email)}" style="color: var(--accent-primary); text-decoration: underline;">${escapeHtml(l.email)}</a></div>
              <div style="font-size: 0.82rem; color: var(--text-secondary);">${escapeHtml(l.telefono)}</div>
            </td>
            <td style="max-width: 340px; font-size: 0.85rem; color: var(--text-primary);">
              <div>${escapeHtml(l.mensaje)}</div>
              <button type="button" class="btn btn-secondary btn-sm btn-lead-to-client"
                data-nombre="${escapeHtml(l.nombre)}"
                data-email="${escapeHtml(l.email)}"
                data-telefono="${escapeHtml(l.telefono)}"
                data-servicio="${escapeHtml(l.servicio)}"
                data-empresa="${escapeHtml(l.empresa || '')}"
                style="margin-top: 6px; padding: 3px 9px; font-size: 0.74rem;">
                + Pasar a Clientes
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.btn-lead-to-client').forEach((btn) => {
      btn.addEventListener('click', () => {
        abrirModalCliente({
          nombreCliente: btn.dataset.nombre || '',
          empresa: btn.dataset.empresa === 'No especificada' ? '' : btn.dataset.empresa || '',
          correo: btn.dataset.email || '',
          telefono: btn.dataset.telefono || '',
          tipoServicio: mapearServicioLeadACliente(btn.dataset.servicio || ''),
          estadoWeb: 'En desarrollo'
        });
      });
    });
  } catch {
    tbody.innerHTML = '<tr><td colspan="5">Error cargando leads.</td></tr>';
  }
}

/* ============================================================
   DESCARGA DE ANÁLISIS PDF DE PLANES COMERCIALES
   ============================================================ */
function initEventosDescargaPlanesPdf() {
  const btnPdf = document.getElementById('btn-descargar-planes-pdf');
  if (!btnPdf) return;

  btnPdf.addEventListener('click', async () => {
    const labelSpan = btnPdf.querySelector('span');
    const textoOriginal = labelSpan ? labelSpan.textContent : btnPdf.textContent;
    btnPdf.disabled = true;
    if (labelSpan) labelSpan.textContent = 'Generando PDF...';

    try {
      const res = await fetch('/api/planes/pdf');
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'No se pudo generar el PDF de planes', 'error');
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const matchNombre = cd.match(/filename="?([^"]+)"?/i);
      const filename = matchNombre?.[1] || `analisis-planes-diegoluque-${new Date().toISOString().slice(0, 10)}.pdf`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      showToast('PDF de análisis de planes descargado correctamente', 'success');
    } catch {
      showToast('Error de red al descargar el PDF de planes', 'error');
    } finally {
      btnPdf.disabled = false;
      if (labelSpan) labelSpan.textContent = textoOriginal;
    }
  });
}

/* ============================================================
   CRUD DE PLANES COMERCIALES (3 WEB FIJOS + 4 B2B A COTIZAR)
   ============================================================ */
function formatearClpAdmin(valor) {
  return '$' + (Number(valor) || 0).toLocaleString('es-CL');
}

function renderResumenPrecioHeader(plan) {
  if (plan.esSoftware || plan.id >= 4) {
    return '<span class="plan-quote-badge">Modalidad: Precio a cotizar</span>';
  }
  const precioFmt = `${formatearClpAdmin(plan.precio)} CLP`;
  if (plan.tieneDescuento && plan.precioAnterior) {
    const pct = plan.etiquetaDescuento ? ` (${escapeHtml(plan.etiquetaDescuento)})` : '';
    return `
      <span>
        <s style="color: var(--text-secondary); font-size: 0.78rem; margin-right: 6px;">${formatearClpAdmin(plan.precioAnterior)}</s>
        <strong style="color: var(--accent-primary);">${precioFmt}</strong>
        <span style="color: var(--accent-tech); font-weight: 700; font-size: 0.76rem;">${pct}</span>
      </span>
    `;
  }
  return `<strong style="color: var(--accent-primary);">${precioFmt}</strong>`;
}

function initSubtabsPlanes() {
  const btnWeb = document.getElementById('subtab-btn-web');
  const btnB2b = document.getElementById('subtab-btn-b2b');
  const gridWeb = document.getElementById('admin-planes-web-grid');
  const gridB2b = document.getElementById('admin-planes-b2b-grid');
  if (!btnWeb || !btnB2b || !gridWeb || !gridB2b) return;

  if (btnWeb.dataset.bound === '1') return;
  btnWeb.dataset.bound = '1';

  const activarSubtab = (tipo) => {
    const esWeb = tipo === 'web';
    btnWeb.classList.toggle('active', esWeb);
    btnWeb.setAttribute('aria-selected', esWeb ? 'true' : 'false');
    btnB2b.classList.toggle('active', !esWeb);
    btnB2b.setAttribute('aria-selected', !esWeb ? 'true' : 'false');
    gridWeb.style.display = esWeb ? 'grid' : 'none';
    gridB2b.style.display = !esWeb ? 'grid' : 'none';
  };

  btnWeb.addEventListener('click', () => activarSubtab('web'));
  btnB2b.addEventListener('click', () => activarSubtab('b2b'));
}

async function cargarPlanesAdmin() {
  const gridWeb = document.getElementById('admin-planes-web-grid');
  const gridB2b = document.getElementById('admin-planes-b2b-grid');
  const webCounter = document.getElementById('planes-web-counter');
  const b2bCounter = document.getElementById('planes-b2b-counter');
  if (!gridWeb || !gridB2b) return;

  initSubtabsPlanes();

  try {
    const res = await fetch('/api/planes');
    const data = await res.json();
    const planes = data.planes || [];

    if (planes.length === 0) {
      gridWeb.innerHTML = '<p style="color: var(--text-secondary);">No se pudieron cargar los planes.</p>';
      gridB2b.innerHTML = '';
      return;
    }

    const planesWeb = planes.filter((p) => !p.esSoftware && p.id <= 3);
    const planesB2b = planes.filter((p) => p.esSoftware || p.id >= 4);

    if (webCounter) webCounter.textContent = `${planesWeb.length} Planes Web (Precio Fijo)`;
    if (b2bCounter) b2bCounter.textContent = `${planesB2b.length} Planes B2B (A Cotizar)`;

    gridWeb.innerHTML = '';
    gridB2b.innerHTML = '';

    planes.forEach((plan) => {
      const esB2b = Boolean(plan.esSoftware || plan.id >= 4);
      const esDestacado = plan.estiloTarjeta === 'recommended' || plan.estiloTarjeta === 'featured';

      const card = document.createElement('form');
      card.className = `admin-plan-card ${esDestacado ? 'recommended' : ''}`;
      card.setAttribute('data-plan-id', plan.id);

      const caracteristicasHtml = (plan.caracteristicas || [])
        .map((feat) => crearFilaCaracteristicaHtml(feat))
        .join('');

      const bloquePrecioHtml = esB2b
        ? ''
        : `
          <div style="display: grid; grid-template-columns: 100px 1fr; gap: 10px; margin-bottom: 12px;">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Prefijo</label>
              <input type="text" class="form-input" name="prefijoPrecio" value="${escapeHtml(plan.prefijoPrecio)}" placeholder="Ej: desde">
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Precio Final (CLP) *</label>
              <input type="number" class="form-input" name="precio" value="${Number(plan.precio || 0)}" min="1000" step="1000" required>
            </div>
          </div>

          <div class="admin-discount-box">
            <label style="display: flex; align-items: center; gap: 8px; font-size: 0.86rem; font-weight: 700; color: var(--accent-tech); cursor: pointer;">
              <input type="checkbox" name="tieneDescuento" ${plan.tieneDescuento ? 'checked' : ''} style="width: 16px; height: 16px; accent-color: #10b981;">
              Activar descuento / oferta
            </label>
            <div class="discount-fields" style="display: ${plan.tieneDescuento ? 'grid' : 'none'}; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">
              <div class="form-group" style="margin: 0;">
                <label class="form-label" style="font-size: 0.76rem;">Precio Anterior (CLP)</label>
                <input type="number" class="form-input" name="precioAnterior" value="${plan.precioAnterior ? Number(plan.precioAnterior) : ''}" min="0" step="1000" placeholder="Ej: 189990" style="padding: 8px 10px; font-size: 0.85rem;">
              </div>
              <div class="form-group" style="margin: 0;">
                <label class="form-label" style="font-size: 0.76rem;">Etiqueta Oferta</label>
                <input type="text" class="form-input" name="etiquetaDescuento" value="${escapeHtml(plan.etiquetaDescuento)}" placeholder="Ej: 20% OFF" style="padding: 8px 10px; font-size: 0.85rem;">
              </div>
            </div>
          </div>
        `;

      card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
          <span style="font-size: 0.76rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent-primary);">
            Plan #${plan.id} · ${esB2b ? 'B2B' : 'Web'}
          </span>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="plan-dirty-badge">Editado</span>
            <span style="font-size: 0.74rem; color: var(--text-secondary);">
              ${esDestacado ? '⭐ Destacado' : esB2b ? '🏢 Empresarial' : '🌐 Sitio Web'}
            </span>
          </div>
        </div>

        <div class="plan-price-preview-bar">
          <span style="font-size: 0.76rem; color: var(--text-secondary); font-weight: 600;">Vista previa:</span>
          <span class="plan-preview-value">${renderResumenPrecioHeader(plan)}</span>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="form-label">Nombre del Plan *</label>
          <input type="text" class="form-input" name="nombre" value="${escapeHtml(plan.nombre)}" required>
        </div>

        ${bloquePrecioHtml}

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="form-label">Cinta / Badge Superior</label>
          <input type="text" class="form-input" name="badgeSuperior" value="${escapeHtml(plan.badgeSuperior)}" placeholder="Ej: Recomendado (o dejar vacío)">
        </div>

        <div class="form-group" style="margin-bottom: 14px;">
          <label class="form-label">${esB2b ? 'Subtítulo Técnico' : 'Subtítulo / Badge Inferior'}</label>
          <input type="text" class="form-input" name="subtituloBadge" value="${escapeHtml(plan.subtituloBadge)}" placeholder="Ej: 1er año hosting gratis · Luego $70.000/año · SSL">
        </div>

        <div class="form-group" style="margin-bottom: 14px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <label class="form-label" style="margin: 0;">${esB2b ? 'Servicios Incluidos' : 'Características del Plan'}</label>
            <button type="button" class="btn btn-outline btn-sm btn-add-feat" style="padding: 4px 10px; font-size: 0.76rem;">+ Agregar</button>
          </div>
          <div class="features-list-editor">
            ${caracteristicasHtml}
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label class="form-label">Texto del Botón CTA</label>
          <input type="text" class="form-input" name="textoBoton" value="${escapeHtml(plan.textoBoton)}" required>
        </div>

        <button type="submit" class="btn btn-primary btn-save-plan" style="width: 100%;">
          Guardar cambios · Plan #${plan.id}
        </button>
      `;

      const marcarSucio = () => card.classList.add('is-dirty');
      card.addEventListener('input', marcarSucio);
      card.addEventListener('change', marcarSucio);

      // Controles de precio y descuento (solo para Planes Web 1..3)
      const chkDesc = card.querySelector('input[name="tieneDescuento"]');
      const boxDesc = card.querySelector('.discount-fields');
      const inputPrecio = card.querySelector('input[name="precio"]');
      const inputPrecioAnt = card.querySelector('input[name="precioAnterior"]');
      const inputEtiquetaDesc = card.querySelector('input[name="etiquetaDescuento"]');
      const previewValEl = card.querySelector('.plan-preview-value');

      const actualizarPreviewHeader = () => {
        if (!previewValEl || esB2b) return;
        previewValEl.innerHTML = renderResumenPrecioHeader({
          ...plan,
          precio: Number(inputPrecio?.value || 0),
          tieneDescuento: Boolean(chkDesc?.checked),
          precioAnterior: inputPrecioAnt?.value ? Number(inputPrecioAnt.value) : null,
          etiquetaDescuento: inputEtiquetaDesc?.value.trim() || ''
        });
      };

      if (!esB2b) {
        chkDesc?.addEventListener('change', () => {
          if (boxDesc) boxDesc.style.display = chkDesc.checked ? 'grid' : 'none';
          actualizarPreviewHeader();
        });

        const sugerirPorcentaje = () => {
          const pActual = Number(inputPrecio?.value || 0);
          const pAnt = Number(inputPrecioAnt?.value || 0);
          if (pAnt > pActual && pActual > 0 && (!inputEtiquetaDesc.value.trim() || /^\d+% OFF$/i.test(inputEtiquetaDesc.value.trim()))) {
            const pct = Math.round(((pAnt - pActual) / pAnt) * 100);
            if (pct > 0) inputEtiquetaDesc.value = `${pct}% OFF`;
          }
          actualizarPreviewHeader();
        };

        inputPrecioAnt?.addEventListener('input', sugerirPorcentaje);
        inputPrecio?.addEventListener('input', sugerirPorcentaje);
        inputEtiquetaDesc?.addEventListener('input', actualizarPreviewHeader);
      }

      // Agregar, reordenar (↑/↓) o quitar características dinámicamente
      const featuresContainer = card.querySelector('.features-list-editor');
      card.querySelector('.btn-add-feat')?.addEventListener('click', () => {
        featuresContainer.insertAdjacentHTML('beforeend', crearFilaCaracteristicaHtml(''));
        const inputs = featuresContainer.querySelectorAll('input[name="feat[]"]');
        inputs[inputs.length - 1]?.focus();
        marcarSucio();
      });

      featuresContainer?.addEventListener('click', (e) => {
        const btnRemove = e.target.closest('.btn-remove-feat');
        if (btnRemove) {
          const rows = featuresContainer.querySelectorAll('.feature-edit-row');
          if (rows.length <= 1) {
            showToast('El plan debe conservar al menos una característica.', 'error');
            return;
          }
          btnRemove.closest('.feature-edit-row')?.remove();
          marcarSucio();
          return;
        }

        const btnUp = e.target.closest('.btn-move-up');
        if (btnUp) {
          const row = btnUp.closest('.feature-edit-row');
          const prev = row?.previousElementSibling;
          if (row && prev) {
            featuresContainer.insertBefore(row, prev);
            marcarSucio();
          }
          return;
        }

        const btnDown = e.target.closest('.btn-move-down');
        if (btnDown) {
          const row = btnDown.closest('.feature-edit-row');
          const next = row?.nextElementSibling;
          if (row && next) {
            featuresContainer.insertBefore(next, row);
            marcarSucio();
          }
        }
      });

      // Guardar plan por PUT /api/planes/:id
      card.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btnSubmit = card.querySelector('.btn-save-plan');
        const textoOriginal = btnSubmit.textContent;

        const caracteristicas = Array.from(card.querySelectorAll('input[name="feat[]"]'))
          .map((inp) => inp.value.trim())
          .filter(Boolean);

        if (caracteristicas.length === 0) {
          showToast('Agrega al menos una característica válida.', 'error');
          return;
        }

        const payload = {
          nombre: card.querySelector('input[name="nombre"]').value.trim(),
          prefijoPrecio: esB2b ? '' : (card.querySelector('input[name="prefijoPrecio"]')?.value.trim() || ''),
          precio: esB2b ? 0 : Number(inputPrecio.value),
          tieneDescuento: esB2b ? false : Boolean(chkDesc?.checked),
          precioAnterior: !esB2b && chkDesc?.checked && inputPrecioAnt?.value ? Number(inputPrecioAnt.value) : null,
          etiquetaDescuento: !esB2b && chkDesc?.checked ? (inputEtiquetaDesc?.value.trim() || '') : '',
          badgeSuperior: card.querySelector('input[name="badgeSuperior"]').value.trim(),
          subtituloBadge: card.querySelector('input[name="subtituloBadge"]').value.trim(),
          estiloTarjeta: plan.estiloTarjeta,
          esSoftware: esB2b,
          textoBoton: card.querySelector('input[name="textoBoton"]').value.trim(),
          caracteristicas
        };

        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Guardando...';

        try {
          const resPut = await fetch(`/api/planes/${plan.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const dataPut = await resPut.json();

          if (resPut.ok && dataPut.ok) {
            card.classList.remove('is-dirty');
            showToast(dataPut.mensaje || 'Plan actualizado', 'success');
          } else {
            showToast(dataPut.error || 'Error al actualizar el plan', 'error');
          }
        } catch {
          showToast('Error de red al guardar el plan', 'error');
        } finally {
          btnSubmit.disabled = false;
          btnSubmit.textContent = textoOriginal;
        }
      });

      if (esB2b) {
        gridB2b.appendChild(card);
      } else {
        gridWeb.appendChild(card);
      }
    });
  } catch {
    gridWeb.innerHTML = '<p style="color: #EF4444;">Error al cargar los planes.</p>';
  }
}

function crearFilaCaracteristicaHtml(texto = '') {
  return `
    <div class="feature-edit-row">
      <input type="text" class="form-input" name="feat[]" value="${escapeHtml(texto)}" placeholder="Describe una característica..." required>
      <button type="button" class="btn-move-feat btn-move-up" title="Subir">↑</button>
      <button type="button" class="btn-move-feat btn-move-down" title="Bajar">↓</button>
      <button type="button" class="btn-remove-feat" title="Quitar característica">×</button>
    </div>
  `;
}

/* ============================================================
   GESTIÓN DE CLIENTES, RENOVACIONES Y BITÁCORA
   ============================================================ */
let clientesCargados = [];
let cliImagenesConservadas = [];
let cliArchivosNuevos = [];
let cliLogoConservado = '';
let cliArchivoLogoNuevo = null;
let cliLogoPreviewUrl = '';
let cliEliminarLogoFlag = false;

function mapearServicioLeadACliente(servicio = '') {
  const s = servicio.toLowerCase();
  if (s.includes('ia') || s.includes('inteligencia')) return 'Implementación de IA';
  if (s.includes('softland') || s.includes('erp') || s.includes('automat') || s.includes('intermediario')) return 'Automatización / ERP';
  if (s.includes('software')) return 'Software a Medida';
  if (s.includes('empresarial') || s.includes('pro') || s.includes('ultra')) return 'Web Empresarial';
  return 'Desarrollo Web';
}

function calcularFechaProximaUi(fechaAdq, frecuencia) {
  if (!fechaAdq) return '';
  const freq = String(frecuencia || 'Anual').toLowerCase();
  if (freq.includes('único') || freq.includes('unico')) return '';
  const [y, m, d] = fechaAdq.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (freq.includes('mensual')) dt.setUTCMonth(dt.getUTCMonth() + 1);
  else if (freq.includes('trimestral')) dt.setUTCMonth(dt.getUTCMonth() + 3);
  else if (freq.includes('semestral')) dt.setUTCMonth(dt.getUTCMonth() + 6);
  else dt.setUTCFullYear(dt.getUTCFullYear() + 1);
  return dt.toISOString().slice(0, 10);
}

function actualizarEstadoPagoUnicoUi() {
  const selectFreq = document.getElementById('cli-frecuencia');
  const inputFechaAdq = document.getElementById('cli-fecha-adq');
  const inputFechaProx = document.getElementById('cli-fecha-prox');
  const inputPrecioRenov = document.getElementById('cli-precio-renov');
  if (!selectFreq || !inputFechaProx || !inputPrecioRenov) return;

  const esPagoUnico = String(selectFreq.value || '').toLowerCase().includes('único');
  inputFechaProx.disabled = esPagoUnico;
  inputPrecioRenov.disabled = esPagoUnico;
  inputFechaProx.required = false;
  inputPrecioRenov.required = false;

  if (esPagoUnico) {
    inputFechaProx.value = '';
    inputPrecioRenov.value = '0';
    inputFechaProx.style.opacity = '0.5';
    inputPrecioRenov.style.opacity = '0.5';
  } else {
    inputFechaProx.style.opacity = '1';
    inputPrecioRenov.style.opacity = '1';
    if (Number(inputPrecioRenov.value || 0) === 0) {
      inputPrecioRenov.value = '70000';
    }
    if (!inputFechaProx.value && inputFechaAdq?.value) {
      inputFechaProx.value = calcularFechaProximaUi(inputFechaAdq.value, selectFreq.value);
    }
  }
}

function renderizarPreviewsClienteMedia() {
  const logoBox = document.getElementById('cli-logo-preview');
  const imgsBox = document.getElementById('cli-imagenes-preview');

  if (logoBox) {
    const src = cliLogoPreviewUrl || (!cliEliminarLogoFlag ? cliLogoConservado : '');
    if (src) {
      logoBox.style.display = 'flex';
      logoBox.innerHTML = `
        <img src="${escapeHtml(src)}" alt="Logo cliente" style="width: 46px; height: 46px; object-fit: contain; border-radius: 8px; border: 1px solid var(--border-color); background: #fff;">
        <span style="font-size: 0.78rem; color: var(--text-secondary);">Logo listo (WebP)</span>
        <button type="button" id="btn-cli-rm-logo" class="btn btn-danger btn-sm" style="padding: 2px 8px; font-size: 0.74rem;">×</button>
      `;
      document.getElementById('btn-cli-rm-logo')?.addEventListener('click', () => {
        cliArchivoLogoNuevo = null;
        cliLogoPreviewUrl = '';
        cliLogoConservado = '';
        cliEliminarLogoFlag = true;
        const inp = document.getElementById('cli-logo-input');
        if (inp) inp.value = '';
        renderizarPreviewsClienteMedia();
      });
    } else {
      logoBox.style.display = 'none';
      logoBox.innerHTML = '';
    }
  }

  if (imgsBox) {
    const cards = [];
    cliImagenesConservadas.forEach((url, idx) => {
      cards.push(`
        <div style="position: relative; width: 72px; height: 54px; border-radius: 6px; overflow: hidden; border: 1px solid var(--border-color);">
          <img src="${escapeHtml(url)}" alt="Captura" style="width: 100%; height: 100%; object-fit: cover;">
          <button type="button" class="btn-cli-rm-old-img" data-idx="${idx}" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border:none;border-radius:50%;background:rgba(239,68,68,0.9);color:#fff;cursor:pointer;font-size:11px;line-height:1;">×</button>
        </div>
      `);
    });
    cliArchivosNuevos.forEach((item, idx) => {
      cards.push(`
        <div style="position: relative; width: 72px; height: 54px; border-radius: 6px; overflow: hidden; border: 1px solid var(--accent-primary);">
          <img src="${escapeHtml(item.previewUrl)}" alt="Nueva captura" style="width: 100%; height: 100%; object-fit: cover;">
          <button type="button" class="btn-cli-rm-new-img" data-idx="${idx}" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border:none;border-radius:50%;background:rgba(239,68,68,0.9);color:#fff;cursor:pointer;font-size:11px;line-height:1;">×</button>
        </div>
      `);
    });
    imgsBox.innerHTML = cards.join('');

    imgsBox.querySelectorAll('.btn-cli-rm-old-img').forEach((b) => {
      b.addEventListener('click', () => {
        cliImagenesConservadas.splice(Number(b.dataset.idx), 1);
        renderizarPreviewsClienteMedia();
      });
    });
    imgsBox.querySelectorAll('.btn-cli-rm-new-img').forEach((b) => {
      b.addEventListener('click', () => {
        cliArchivosNuevos.splice(Number(b.dataset.idx), 1);
        renderizarPreviewsClienteMedia();
      });
    });
  }
}

function initEventosClientes() {
  const btnNuevo = document.getElementById('btn-nuevo-cliente');
  const modal = document.getElementById('cliente-modal');
  const btnClose = document.getElementById('btn-cli-modal-close');
  const btnCancel = document.getElementById('btn-cli-cancel');
  const form = document.getElementById('cliente-form');
  const selectProy = document.getElementById('cli-proyecto-id');
  const inputFechaAdq = document.getElementById('cli-fecha-adq');
  const selectFreq = document.getElementById('cli-frecuencia');
  const inputFechaProx = document.getElementById('cli-fecha-prox');
  const logoInput = document.getElementById('cli-logo-input');
  const imgsInput = document.getElementById('cli-imagenes-input');

  const inputSearch = document.getElementById('cli-search');
  const filterEstado = document.getElementById('cli-filter-estado');
  const filterTipo = document.getElementById('cli-filter-tipo');

  btnNuevo?.addEventListener('click', () => abrirModalCliente());
  const cerrarModal = () => modal?.classList.remove('is-open');
  btnClose?.addEventListener('click', cerrarModal);
  btnCancel?.addEventListener('click', cerrarModal);

  [inputSearch, filterEstado, filterTipo].forEach((el) => {
    el?.addEventListener('input', renderizarTablaClientes);
    el?.addEventListener('change', renderizarTablaClientes);
  });

  logoInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    cliArchivoLogoNuevo = file;
    cliEliminarLogoFlag = false;
    const reader = new FileReader();
    reader.onload = () => {
      cliLogoPreviewUrl = reader.result;
      renderizarPreviewsClienteMedia();
    };
    reader.readAsDataURL(file);
  });

  imgsInput?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    const disponibles = Math.max(0, 3 - cliImagenesConservadas.length - cliArchivosNuevos.length);
    if (disponibles <= 0) {
      showToast('Máximo 3 imágenes 4:3 por cliente.', 'error');
      imgsInput.value = '';
      return;
    }
    files.slice(0, disponibles).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        cliArchivosNuevos.push({ file, previewUrl: reader.result });
        renderizarPreviewsClienteMedia();
      };
      reader.readAsDataURL(file);
    });
    imgsInput.value = '';
  });

  // Autocompletar desde proyecto del portafolio (nombre, empresa, URL, tipo, logo e imágenes)
  selectProy?.addEventListener('change', () => {
    const proyId = Number(selectProy.value);
    if (!proyId) return;
    const proy = proyectosCargados.find((p) => Number(p.id) === proyId);
    if (!proy) return;

    const inpNombre = document.getElementById('cli-nombre');
    const inpEmpresa = document.getElementById('cli-empresa');
    const inpWeb = document.getElementById('cli-web');
    const selTipo = document.getElementById('cli-tipo');

    if (inpNombre) inpNombre.value = proy.titulo || '';
    if (inpEmpresa) inpEmpresa.value = proy.titulo || '';
    if (inpWeb) inpWeb.value = proy.enlace || '';
    if (selTipo) selTipo.value = mapearServicioLeadACliente(proy.categoria || '');

    if (!cliArchivoLogoNuevo && proy.logo) {
      cliLogoConservado = proy.logo;
      cliEliminarLogoFlag = false;
    }
    if (cliArchivosNuevos.length === 0 && Array.isArray(proy.imagenes) && proy.imagenes.length > 0) {
      cliImagenesConservadas = proy.imagenes.slice(0, 3);
    }
    renderizarPreviewsClienteMedia();
    showToast(`Datos importados desde "${proy.titulo}"`, 'success');
  });

  const recalcularSiAplica = () => {
    actualizarEstadoPagoUnicoUi();
    if (!selectFreq?.value.toLowerCase().includes('único') && inputFechaAdq?.value && inputFechaProx && !document.getElementById('cli-id')?.value) {
      inputFechaProx.value = calcularFechaProximaUi(inputFechaAdq.value, selectFreq.value);
    }
  };
  inputFechaAdq?.addEventListener('change', recalcularSiAplica);
  selectFreq?.addEventListener('change', recalcularSiAplica);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('cli-id').value;
    const btnSave = document.getElementById('btn-cli-save');
    btnSave.disabled = true;

    const esPagoUnico = String(document.getElementById('cli-frecuencia').value || '').toLowerCase().includes('único');
    const fd = new FormData();
    fd.append('proyectoId', document.getElementById('cli-proyecto-id').value || '');
    fd.append('nombreCliente', document.getElementById('cli-nombre').value.trim());
    fd.append('empresa', document.getElementById('cli-empresa').value.trim());
    fd.append('sitioWeb', document.getElementById('cli-web').value.trim());
    fd.append('telefono', document.getElementById('cli-telefono').value.trim());
    fd.append('correo', document.getElementById('cli-correo').value.trim());
    fd.append('estadoWeb', document.getElementById('cli-estado').value);
    fd.append('tipoServicio', document.getElementById('cli-tipo').value);
    fd.append('precioSitioClp', String(Number(document.getElementById('cli-precio-sitio').value || 0)));
    fd.append('fechaAdquisicion', document.getElementById('cli-fecha-adq').value || '');
    fd.append('frecuenciaPago', document.getElementById('cli-frecuencia').value);
    fd.append('fechaProximoPago', esPagoUnico ? '' : (document.getElementById('cli-fecha-prox').value || ''));
    fd.append('precioRenovacionClp', esPagoUnico ? '0' : String(Number(document.getElementById('cli-precio-renov').value || 0)));
    fd.append('observaciones', document.getElementById('cli-obs').value.trim());
    fd.append('imagenesConservadas', JSON.stringify(cliImagenesConservadas));
    fd.append('logoConservado', cliLogoConservado || '');
    fd.append('eliminarLogo', cliEliminarLogoFlag ? 'true' : 'false');

    if (cliArchivoLogoNuevo) {
      fd.append('logo', cliArchivoLogoNuevo);
    }
    cliArchivosNuevos.slice(0, 3).forEach((item) => {
      fd.append('imagenes', item.file);
    });

    try {
      const url = id ? `/api/clientes/${id}` : '/api/clientes';
      const method = id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'same-origin',
        body: fd
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        cerrarModal();
        showToast(data.mensaje || (id ? 'Cliente actualizado correctamente' : 'Cliente registrado en tu cartera'), 'success');
        await cargarClientesAdmin();
      } else {
        showToast(data.error || 'No se pudo guardar el cliente', 'error');
      }
    } catch {
      showToast('Error de red al guardar el cliente', 'error');
    } finally {
      btnSave.disabled = false;
    }
  });

  // Modal Bitácora
  const bitModal = document.getElementById('bitacora-modal');
  const btnBitClose = document.getElementById('btn-bit-close');
  const bitForm = document.getElementById('bitacora-form');
  btnBitClose?.addEventListener('click', () => bitModal?.classList.remove('is-open'));

  bitForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const clienteId = document.getElementById('bit-cliente-id').value;
    const tipo = document.getElementById('bit-tipo').value;
    const detalleEl = document.getElementById('bit-detalle');
    const detalle = detalleEl.value.trim();
    if (!clienteId || !detalle) return;

    try {
      const res = await fetch(`/api/clientes/${clienteId}/bitacora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ tipo, detalle })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        detalleEl.value = '';
        showToast('Nota agregada a la bitácora', 'success');
        await cargarBitacoraModal(clienteId);
        await cargarClientesAdmin();
      } else {
        showToast(data.error || 'Error al guardar nota', 'error');
      }
    } catch {
      showToast('Error de red al guardar en bitácora', 'error');
    }
  });
}

function poblarSelectProyectosCliente(selectedId = '') {
  const select = document.getElementById('cli-proyecto-id');
  if (!select) return;
  const opciones = ['<option value="">-- Seleccionar sitio existente para autocompletar --</option>'];
  proyectosCargados.forEach((p) => {
    opciones.push(`<option value="${p.id}">${escapeHtml(p.titulo)} (${escapeHtml(p.categoria)})</option>`);
  });
  select.innerHTML = opciones.join('');
  if (selectedId) select.value = String(selectedId);
}

async function abrirModalCliente(cliente = null) {
  const modal = document.getElementById('cliente-modal');
  const title = document.getElementById('cliente-modal-title');
  if (!modal) return;

  if (!Array.isArray(proyectosCargados) || proyectosCargados.length === 0) {
    try {
      const resP = await fetch('/api/portafolio');
      const dataP = await resP.json();
      if (dataP.ok && Array.isArray(dataP.proyectos)) {
        proyectosCargados = dataP.proyectos;
      }
    } catch { /* Ignorar */ }
  }

  poblarSelectProyectosCliente(cliente?.proyectoId || '');
  const hoyIso = new Date().toISOString().slice(0, 10);
  const esEdicion = Boolean(cliente?.id);

  cliImagenesConservadas = Array.isArray(cliente?.imagenes) ? [...cliente.imagenes] : [];
  cliArchivosNuevos = [];
  cliLogoConservado = cliente?.logo || '';
  cliArchivoLogoNuevo = null;
  cliLogoPreviewUrl = '';
  cliEliminarLogoFlag = false;
  const logoInp = document.getElementById('cli-logo-input');
  if (logoInp) logoInp.value = '';
  const imgsInp = document.getElementById('cli-imagenes-input');
  if (imgsInp) imgsInp.value = '';

  title.textContent = esEdicion ? `Editar Cliente #${cliente.id}` : 'Nuevo Cliente';
  document.getElementById('cli-id').value = esEdicion ? cliente.id : '';
  document.getElementById('cli-nombre').value = cliente?.nombreCliente || '';
  document.getElementById('cli-empresa').value = cliente?.empresa || '';
  document.getElementById('cli-web').value = cliente?.sitioWeb || '';
  document.getElementById('cli-telefono').value = cliente?.telefono || '';
  document.getElementById('cli-correo').value = cliente?.correo || '';
  document.getElementById('cli-estado').value = cliente?.estadoWeb || 'En producción';
  document.getElementById('cli-tipo').value = cliente?.tipoServicio || 'Desarrollo Web';
  document.getElementById('cli-precio-sitio').value = cliente?.precioSitioClp ?? 0;
  document.getElementById('cli-fecha-adq').value = cliente?.fechaAdquisicion || (esEdicion ? '' : hoyIso);
  document.getElementById('cli-frecuencia').value = cliente?.frecuenciaPago || 'Anual';
  document.getElementById('cli-fecha-prox').value =
    cliente?.fechaProximoPago || (esEdicion ? '' : calcularFechaProximaUi(hoyIso, 'Anual'));
  document.getElementById('cli-precio-renov').value = cliente?.precioRenovacionClp ?? 70000;
  document.getElementById('cli-obs').value = cliente?.observaciones || '';

  actualizarEstadoPagoUnicoUi();
  renderizarPreviewsClienteMedia();
  modal.classList.add('is-open');
}

async function cargarClientesAdmin() {
  const tbody = document.getElementById('clientes-tbody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/clientes', { credentials: 'same-origin' });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#EF4444;">Error al cargar clientes.</td></tr>';
      return;
    }

    clientesCargados = data.clientes || [];
    const kpis = data.kpis || {};
    document.getElementById('cli-kpi-total').textContent = String(kpis.total ?? clientesCargados.length);
    document.getElementById('cli-kpi-prod').textContent = String(kpis.enProduccion ?? 0);
    document.getElementById('cli-kpi-soon').textContent = String(kpis.proximos30Dias ?? 0);
    document.getElementById('cli-kpi-overdue').textContent = String(kpis.vencidos ?? 0);

    renderizarTablaClientes();
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#EF4444;">Error de red al cargar clientes.</td></tr>';
  }
}

function obtenerBadgeEstadoWeb(estado = '') {
  const low = estado.toLowerCase();
  if (low.includes('producci')) return 'is-prod';
  if (low.includes('desarrollo') || low.includes('mantenci')) return 'is-dev';
  if (low.includes('pendiente')) return 'is-warn';
  return 'is-down';
}

function obtenerBadgeProximoPago(fechaIso, frecuencia) {
  if (!fechaIso) {
    return { cls: 'is-ok', txt: frecuencia === 'Pago único' ? 'Pago único' : 'Sin fecha' };
  }
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const [y, m, d] = fechaIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const diffDias = Math.round((dt - hoy) / 86400000);

  if (diffDias < 0) return { cls: 'is-overdue', txt: `${fechaIso} (Vencido ${Math.abs(diffDias)}d)` };
  if (diffDias <= 30) return { cls: 'is-soon', txt: `${fechaIso} (En ${diffDias}d)` };
  return { cls: 'is-ok', txt: fechaIso };
}

function renderizarTablaClientes() {
  const tbody = document.getElementById('clientes-tbody');
  if (!tbody) return;

  const q = (document.getElementById('cli-search')?.value || '').trim().toLowerCase();
  const est = document.getElementById('cli-filter-estado')?.value || '';
  const tip = document.getElementById('cli-filter-tipo')?.value || '';

  const filtrados = clientesCargados.filter((c) => {
    if (est && c.estadoWeb !== est) return false;
    if (tip && c.tipoServicio !== tip) return false;
    if (q) {
      const hay = `${c.nombreCliente} ${c.empresa} ${c.sitioWeb} ${c.correo} ${c.telefono}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtrados.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color: var(--text-secondary); padding: 24px;">No hay clientes que coincidan con el filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = filtrados
    .map((c) => {
      const estCls = obtenerBadgeEstadoWeb(c.estadoWeb);
      const due = obtenerBadgeProximoPago(c.fechaProximoPago, c.frecuenciaPago);
      const telLimpio = (c.telefono || '').replace(/\D+/g, '');
      const waMsg = encodeURIComponent(
        `Hola ${c.nombreCliente}, te escribe Diego Luque respecto a ${c.sitioWeb || c.tipoServicio}.`
      );
      const waHtml = telLimpio
        ? `<a href="https://wa.me/${telLimpio}?text=${waMsg}" target="_blank" rel="noopener noreferrer" style="color:#10B981; font-weight:600; font-size:0.78rem;">WhatsApp ↗</a>`
        : '';

      const webLink = c.sitioWeb
        ? `<a href="${escapeHtml(c.sitioWeb.startsWith('http') ? c.sitioWeb : 'https://' + c.sitioWeb)}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-primary); font-size: 0.82rem; text-decoration: underline;">${escapeHtml(c.sitioWeb)}</a>`
        : '<span style="font-size:0.8rem; color:var(--text-secondary);">Sin URL</span>';

      const esPagoUnico = String(c.frecuenciaPago || '').toLowerCase().includes('único');
      const logoHtml = c.logo
        ? `<img src="${escapeHtml(c.logo)}" alt="" style="width:28px;height:28px;object-fit:contain;border-radius:6px;background:#fff;border:1px solid var(--border-color);flex-shrink:0;">`
        : '';

      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:10px;">
              ${logoHtml}
              <div>
                <div style="font-weight:700; color: var(--text-primary);">${escapeHtml(c.nombreCliente)}</div>
                ${c.empresa && c.empresa !== c.nombreCliente ? `<div style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(c.empresa)}</div>` : ''}
                <div>${webLink}</div>
              </div>
            </div>
          </td>
          <td>
            ${c.correo ? `<div><a href="mailto:${escapeHtml(c.correo)}" style="font-size:0.82rem; color:var(--accent-primary);">${escapeHtml(c.correo)}</a></div>` : ''}
            ${c.telefono ? `<div style="font-size:0.82rem; color:var(--text-secondary);">${escapeHtml(c.telefono)} ${waHtml}</div>` : ''}
          </td>
          <td>
            <div style="font-weight:600; font-size:0.84rem; margin-bottom:4px;">${escapeHtml(c.tipoServicio)}</div>
            <span class="cliente-status-pill ${estCls}">${escapeHtml(c.estadoWeb)}</span>
          </td>
          <td style="font-size:0.83rem;">
            <div>Sitio: <strong>$${Number(c.precioSitioClp || 0).toLocaleString('es-CL')}</strong></div>
            <div>${esPagoUnico ? 'Modalidad: <strong>Pago único</strong>' : `Renov.: <strong>$${Number(c.precioRenovacionClp || 0).toLocaleString('es-CL')}</strong> (${escapeHtml(c.frecuenciaPago)})`}</div>
          </td>
          <td>
            <span class="cliente-due-pill ${due.cls}">${escapeHtml(due.txt)}</span>
            ${c.fechaAdquisicion ? `<div style="font-size:0.74rem; color:var(--text-secondary); margin-top:4px;">Desde: ${escapeHtml(c.fechaAdquisicion)}</div>` : ''}
          </td>
          <td>
            <div class="cliente-actions-cell">
              <button type="button" class="btn btn-secondary btn-sm btn-cli-edit" data-id="${c.id}" style="padding:4px 9px; font-size:0.76rem;">Editar</button>
              <button type="button" class="btn btn-secondary btn-sm btn-cli-bit" data-id="${c.id}" style="padding:4px 9px; font-size:0.76rem;">Bitácora (${c.totalBitacora || 0})</button>
              ${esPagoUnico ? '' : `<button type="button" class="btn btn-primary btn-sm btn-cli-pago" data-id="${c.id}" style="padding:4px 9px; font-size:0.76rem;">Registrar Pago</button>`}
              ${c.sitioWeb ? `<button type="button" class="btn btn-secondary btn-sm btn-cli-check" data-id="${c.id}" style="padding:4px 9px; font-size:0.76rem;">Ping Web</button>` : ''}
              <button type="button" class="btn btn-danger btn-sm btn-cli-del" data-id="${c.id}" style="padding:4px 9px; font-size:0.76rem;">×</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.btn-cli-edit').forEach((b) => {
    b.addEventListener('click', () => {
      const cli = clientesCargados.find((x) => Number(x.id) === Number(b.dataset.id));
      if (cli) abrirModalCliente(cli);
    });
  });

  tbody.querySelectorAll('.btn-cli-bit').forEach((b) => {
    b.addEventListener('click', () => abrirModalBitacora(Number(b.dataset.id)));
  });

  tbody.querySelectorAll('.btn-cli-pago').forEach((b) => {
    b.addEventListener('click', async () => {
      const cli = clientesCargados.find((x) => Number(x.id) === Number(b.dataset.id));
      if (!cli) return;
      if (!confirm(`¿Registrar pago de $${Number(cli.precioRenovacionClp || 0).toLocaleString('es-CL')} CLP para ${cli.nombreCliente} y avanzar su próxima fecha (${cli.frecuenciaPago})?`)) return;
      const res = await fetch(`/api/clientes/${cli.id}/pago`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ montoClp: cli.precioRenovacionClp })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast('Pago registrado y próxima fecha actualizada', 'success');
        await cargarClientesAdmin();
      } else {
        showToast(data.error || 'Error al registrar pago', 'error');
      }
    });
  });

  tbody.querySelectorAll('.btn-cli-check').forEach((b) => {
    b.addEventListener('click', async () => {
      const orig = b.textContent;
      b.disabled = true;
      b.textContent = '...';
      try {
        const res = await fetch(`/api/clientes/${b.dataset.id}/verificar-web`, {
          method: 'POST',
          credentials: 'same-origin'
        });
        const data = await res.json();
        if (data.ok && data.online) {
          showToast(`Sitio online (${data.statusCode} OK · ${data.tiempoMs} ms)`, 'success');
        } else {
          showToast(`Alerta sitio: ${data.statusCode || data.detalle || 'Sin respuesta'}`, 'error');
        }
      } catch {
        showToast('Error al verificar el sitio', 'error');
      } finally {
        b.disabled = false;
        b.textContent = orig;
      }
    });
  });

  tbody.querySelectorAll('.btn-cli-del').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('¿Eliminar este cliente y toda su bitácora?')) return;
      const res = await fetch(`/api/clientes/${b.dataset.id}`, { method: 'DELETE', credentials: 'same-origin' });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast('Cliente eliminado', 'success');
        await cargarClientesAdmin();
      } else {
        showToast(data.error || 'No se pudo eliminar', 'error');
      }
    });
  });
}

async function abrirModalBitacora(clienteId) {
  const modal = document.getElementById('bitacora-modal');
  const cli = clientesCargados.find((c) => Number(c.id) === Number(clienteId));
  document.getElementById('bit-cliente-id').value = String(clienteId);
  document.getElementById('bitacora-cliente-sub').textContent = cli
    ? `${cli.nombreCliente}${cli.sitioWeb ? ' · ' + cli.sitioWeb : ''}`
    : '';
  modal?.classList.add('is-open');
  await cargarBitacoraModal(clienteId);
}

async function cargarBitacoraModal(clienteId) {
  const listEl = document.getElementById('bitacora-list');
  if (!listEl) return;
  listEl.innerHTML = '<p style="color:var(--text-secondary);">Cargando bitácora...</p>';

  try {
    const res = await fetch(`/api/clientes/${clienteId}/bitacora`, { credentials: 'same-origin' });
    const data = await res.json();
    const items = data.bitacora || [];
    if (items.length === 0) {
      listEl.innerHTML = '<p style="color:var(--text-secondary); font-size:0.86rem;">Sin registros en la bitácora aún.</p>';
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const fecha = new Date(item.creadoEn || Date.now()).toLocaleString('es-CL');
        return `
          <div class="bitacora-item">
            <div>
              <div class="bitacora-item-meta">
                <span class="bitacora-tipo-badge">${escapeHtml(item.tipo)}</span>
                <span>${escapeHtml(fecha)}</span>
              </div>
              <div style="font-size:0.88rem; color:var(--text-primary);">${escapeHtml(item.detalle)}</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm btn-bit-del" data-entry-id="${item.id}" style="padding:2px 8px; font-size:0.74rem;">×</button>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.btn-bit-del').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const resDel = await fetch(`/api/clientes/${clienteId}/bitacora/${btn.dataset.entryId}`, {
          method: 'DELETE',
          credentials: 'same-origin'
        });
        if (resDel.ok) {
          await cargarBitacoraModal(clienteId);
          await cargarClientesAdmin();
        }
      });
    });
  } catch {
    listEl.innerHTML = '<p style="color:#EF4444;">Error cargando bitácora.</p>';
  }
}

