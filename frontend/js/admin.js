import { showToast } from './contacto.js';

let proyectosCargados = [];
let imagenesConservadas = []; // URLs WebP ya guardadas en el servidor al editar
let archivosNuevos = [];      // Archivos File seleccionados localmente antes de subir

document.addEventListener('DOMContentLoaded', () => {
  verificarSesion();
  initEventosLogin();
  initEventosTabs();
  initEventosFormularioPortafolio();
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
    const res = await fetch('/api/admin/sesion');
    if (res.ok) {
      loginView.style.display = 'none';
      dashboardView.style.display = 'block';
      await cargarProyectosAdmin();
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
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.reload();
  });
}

function initEventosTabs() {
  const btnPortafolio = document.getElementById('tab-btn-portafolio');
  const btnLeads = document.getElementById('tab-btn-leads');
  const secPortafolio = document.getElementById('tab-portafolio');
  const secLeads = document.getElementById('tab-leads');

  btnPortafolio?.addEventListener('click', () => {
    btnPortafolio.className = 'btn btn-primary btn-sm';
    btnLeads.className = 'btn btn-secondary btn-sm';
    secPortafolio.style.display = 'grid';
    secLeads.style.display = 'none';
  });

  btnLeads?.addEventListener('click', async () => {
    btnLeads.className = 'btn btn-primary btn-sm';
    btnPortafolio.className = 'btn btn-secondary btn-sm';
    secPortafolio.style.display = 'none';
    secLeads.style.display = 'block';
    await cargarLeadsAdmin();
  });
}

async function cargarProyectosAdmin() {
  const container = document.getElementById('admin-projects-container');
  const counter = document.getElementById('proyectos-counter');
  if (!container) return;

  try {
    const res = await fetch('/api/portafolio');
    const data = await res.json();
    proyectosCargados = data.proyectos || [];
    counter.textContent = `${proyectosCargados.length} proyectos activos`;

    container.innerHTML = '';

    proyectosCargados.forEach((p) => {
      const imgs = Array.isArray(p.imagenes) ? p.imagenes : [];
      const portada = imgs[0] || '';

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
          <h3 style="font-size: 1.05rem; margin-bottom: 8px;">${escapeHtml(p.titulo)}</h3>
          <p style="font-size: 0.84rem; color: var(--gris-texto); line-height: 1.5; margin-bottom: 16px; flex-grow: 1;">
            ${escapeHtml(p.descripcion)}
          </p>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn btn-secondary btn-sm" style="flex: 1;" data-edit-id="${p.id}">Editar / Fotos</button>
            <button type="button" class="btn btn-outline btn-sm" style="color: #EF4444; border-color: rgba(239,68,68,0.35);" data-delete-id="${p.id}">Eliminar</button>
          </div>
        </div>
      `;
      container.appendChild(item);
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
        if (!confirm(`¿Seguro que deseas eliminar "${proy.titulo}" y sus imágenes WebP?`)) return;

        const resDel = await fetch(`/api/portafolio/${id}`, { method: 'DELETE' });
        if (resDel.ok) {
          showToast('Proyecto eliminado', 'success');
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

  // 2. Archivos nuevos seleccionados localmente
  archivosNuevos.forEach((file, idx) => {
    const slot = document.createElement('div');
    slot.className = 'preview-slot';
    const blobUrl = URL.createObjectURL(file);
    slot.innerHTML = `
      <img src="${blobUrl}" alt="Nueva imagen ${idx + 1}">
      <span class="preview-slot-badge">Nueva → 4:3</span>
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

  slotsContainer.querySelectorAll('[data-remove-new]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove-new'));
      archivosNuevos.splice(idx, 1);
      renderizarSlotsPreview();
    });
  });
}

function cargarEnFormulario(proy) {
  document.getElementById('form-modal-title').textContent = `Editando #${proy.id}`;
  document.getElementById('btn-cancel-edit').style.display = 'inline-flex';
  document.getElementById('btn-save-project').textContent = 'Actualizar Proyecto e Imágenes';

  document.getElementById('proy-id').value = proy.id;
  document.getElementById('proy-titulo').value = proy.titulo;
  document.getElementById('proy-categoria').value = proy.categoria;
  document.getElementById('proy-orden').value = proy.orden || 1;
  document.getElementById('proy-etiqueta').value = proy.etiquetaVisual || '';
  document.getElementById('proy-descripcion').value = proy.descripcion;
  document.getElementById('proy-enlace').value = proy.enlace || '';
  document.getElementById('proy-plan').value = proy.planSugerido || 'Software a Medida (Desde $250.000 CLP)';

  imagenesConservadas = Array.isArray(proy.imagenes) ? [...proy.imagenes] : [];
  archivosNuevos = [];
  renderizarSlotsPreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpiarFormulario() {
  document.getElementById('form-modal-title').textContent = 'Nuevo Proyecto';
  document.getElementById('btn-cancel-edit').style.display = 'none';
  document.getElementById('btn-save-project').textContent = 'Guardar Proyecto';
  document.getElementById('portfolio-form').reset();
  document.getElementById('proy-id').value = '';
  imagenesConservadas = [];
  archivosNuevos = [];
  renderizarSlotsPreview();
}

function initEventosFormularioPortafolio() {
  const inputImagenes = document.getElementById('proy-imagenes');
  const btnCancel = document.getElementById('btn-cancel-edit');
  const form = document.getElementById('portfolio-form');
  const btnSave = document.getElementById('btn-save-project');

  btnCancel?.addEventListener('click', limpiarFormulario);

  inputImagenes?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    const totalActual = imagenesConservadas.length + archivosNuevos.length;
    const disponibles = 3 - totalActual;

    if (disponibles <= 0) {
      showToast('Máximo 3 imágenes permitidas por proyecto. Quita una si deseas reemplazarla.', 'error');
      inputImagenes.value = '';
      return;
    }

    if (files.length > disponibles) {
      showToast(`Solo se agregaron ${disponibles} imagen(es) para no superar el límite de 3 por proyecto.`, 'error');
    }

    archivosNuevos.push(...files.slice(0, disponibles));
    inputImagenes.value = '';
    renderizarSlotsPreview();
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const idEdicion = document.getElementById('proy-id').value.trim();
    const formData = new FormData();

    formData.append('titulo', document.getElementById('proy-titulo').value.trim());
    formData.append('categoria', document.getElementById('proy-categoria').value.trim());
    formData.append('orden', document.getElementById('proy-orden').value);
    formData.append('etiquetaVisual', document.getElementById('proy-etiqueta').value.trim());
    formData.append('descripcion', document.getElementById('proy-descripcion').value.trim());
    formData.append('enlace', document.getElementById('proy-enlace').value.trim());
    formData.append('planSugerido', document.getElementById('proy-plan').value);

    if (idEdicion) {
      formData.append('imagenesConservadas', JSON.stringify(imagenesConservadas));
    }

    archivosNuevos.forEach((file) => {
      formData.append('imagenes', file);
    });

    const textoOriginal = btnSave.textContent;
    btnSave.disabled = true;
    btnSave.textContent = 'Optimizando a WebP (4:3) y guardando...';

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
            <td style="white-space: nowrap; color: var(--gris-texto); font-size: 0.8rem;">${escapeHtml(fecha)}</td>
            <td style="font-weight: 600;">${escapeHtml(l.nombre)}</td>
            <td style="color: var(--celeste-brillante); font-weight: 600;">${escapeHtml(l.servicio)}</td>
            <td>
              <div><a href="mailto:${escapeHtml(l.email)}" style="color: #fff; text-decoration: underline;">${escapeHtml(l.email)}</a></div>
              <div style="font-size: 0.8rem; color: var(--gris-texto);">${escapeHtml(l.telefono)}</div>
            </td>
            <td style="max-width: 340px; font-size: 0.85rem; color: var(--gris-suave);">${escapeHtml(l.mensaje)}</td>
          </tr>
        `;
      })
      .join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="5">Error cargando leads.</td></tr>';
  }
}

