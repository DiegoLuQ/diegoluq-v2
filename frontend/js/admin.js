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
  const btnPlanes = document.getElementById('tab-btn-planes');
  const btnLeads = document.getElementById('tab-btn-leads');
  const secPortafolio = document.getElementById('tab-portafolio');
  const secPlanes = document.getElementById('tab-planes');
  const secLeads = document.getElementById('tab-leads');

  const activarTab = (btnActivo, secActiva, displayStyle = 'block') => {
    [btnPortafolio, btnPlanes, btnLeads].forEach((b) => {
      if (b) b.className = b === btnActivo ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    });
    [secPortafolio, secPlanes, secLeads].forEach((s) => {
      if (s) s.style.display = s === secActiva ? displayStyle : 'none';
    });
  };

  btnPortafolio?.addEventListener('click', () => {
    activarTab(btnPortafolio, secPortafolio, 'grid');
  });

  btnPlanes?.addEventListener('click', async () => {
    activarTab(btnPlanes, secPlanes, 'block');
    await cargarPlanesAdmin();
  });

  btnLeads?.addEventListener('click', async () => {
    activarTab(btnLeads, secLeads, 'block');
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

/* ============================================================
   CRUD DE LOS 3 PLANES COMERCIALES FIJOS
   ============================================================ */
async function cargarPlanesAdmin() {
  const grid = document.getElementById('admin-planes-grid');
  if (!grid) return;

  try {
    const res = await fetch('/api/planes');
    const data = await res.json();
    const planes = data.planes || [];

    if (planes.length === 0) {
      grid.innerHTML = '<p style="color: var(--gris-texto);">No se pudieron cargar los planes.</p>';
      return;
    }

    grid.innerHTML = '';

    planes.forEach((plan) => {
      const card = document.createElement('form');
      card.className = `admin-plan-card ${plan.estiloTarjeta === 'recommended' ? 'recommended' : ''}`;
      card.setAttribute('data-plan-id', plan.id);

      const caracteristicasHtml = (plan.caracteristicas || [])
        .map((feat) => crearFilaCaracteristicaHtml(feat))
        .join('');

      card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
          <span style="font-size: 0.76rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--celeste-brillante);">
            Plan #${plan.id} (Fijo)
          </span>
          <span style="font-size: 0.74rem; color: var(--gris-texto);">
            ${plan.estiloTarjeta === 'recommended' ? '⭐ Destacado' : plan.esSoftware ? '💻 Software' : '🌐 Sitio Web'}
          </span>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="form-label">Nombre del Plan *</label>
          <input type="text" class="form-input" name="nombre" value="${escapeHtml(plan.nombre)}" required>
        </div>

        <div style="display: grid; grid-template-columns: 100px 1fr; gap: 10px; margin-bottom: 12px;">
          <div class="form-group">
            <label class="form-label">Prefijo</label>
            <input type="text" class="form-input" name="prefijoPrecio" value="${escapeHtml(plan.prefijoPrecio)}" placeholder="Ej: desde">
          </div>
          <div class="form-group">
            <label class="form-label">Precio Final (CLP) *</label>
            <input type="number" class="form-input" name="precio" value="${Number(plan.precio || 0)}" min="0" step="1000" required>
          </div>
        </div>

        <div class="admin-discount-box">
          <label style="display: flex; align-items: center; gap: 8px; font-size: 0.86rem; font-weight: 700; color: #34d399; cursor: pointer;">
            <input type="checkbox" name="tieneDescuento" ${plan.tieneDescuento ? 'checked' : ''} style="width: 16px; height: 16px; accent-color: #10b981;">
            Activar descuento / oferta
          </label>
          <div class="discount-fields" style="display: ${plan.tieneDescuento ? 'grid' : 'none'}; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">
            <div class="form-group">
              <label class="form-label" style="font-size: 0.76rem;">Precio Anterior (CLP)</label>
              <input type="number" class="form-input" name="precioAnterior" value="${plan.precioAnterior ? Number(plan.precioAnterior) : ''}" min="0" step="1000" placeholder="Ej: 150000" style="padding: 8px 10px; font-size: 0.85rem;">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size: 0.76rem;">Etiqueta Oferta</label>
              <input type="text" class="form-input" name="etiquetaDescuento" value="${escapeHtml(plan.etiquetaDescuento)}" placeholder="Ej: 20% OFF" style="padding: 8px 10px; font-size: 0.85rem;">
            </div>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="form-label">Cinta / Badge Superior</label>
          <input type="text" class="form-input" name="badgeSuperior" value="${escapeHtml(plan.badgeSuperior)}" placeholder="Ej: Recomendado (o dejar vacío)">
        </div>

        <div class="form-group" style="margin-bottom: 14px;">
          <label class="form-label">Subtítulo / Badge Inferior</label>
          <input type="text" class="form-input" name="subtituloBadge" value="${escapeHtml(plan.subtituloBadge)}" placeholder="Ej: Hosting 1er año incluido gratis">
        </div>

        <div class="form-group" style="margin-bottom: 14px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <label class="form-label" style="margin: 0;">Características del Plan</label>
            <button type="button" class="btn btn-outline btn-sm btn-add-feat" style="padding: 4px 10px; font-size: 0.76rem;">+ Agregar</button>
          </div>
          <div class="features-list-editor">
            ${caracteristicasHtml}
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label class="form-label">Texto del Botón</label>
          <input type="text" class="form-input" name="textoBoton" value="${escapeHtml(plan.textoBoton)}" required>
        </div>

        <button type="submit" class="btn btn-primary btn-save-plan" style="width: 100%;">
          Guardar Plan #${plan.id}
        </button>
      `;

      // Toggle campos de descuento y auto-cálculo sugerido de % OFF
      const chkDesc = card.querySelector('input[name="tieneDescuento"]');
      const boxDesc = card.querySelector('.discount-fields');
      const inputPrecio = card.querySelector('input[name="precio"]');
      const inputPrecioAnt = card.querySelector('input[name="precioAnterior"]');
      const inputEtiquetaDesc = card.querySelector('input[name="etiquetaDescuento"]');

      chkDesc?.addEventListener('change', () => {
        boxDesc.style.display = chkDesc.checked ? 'grid' : 'none';
      });

      const sugerirPorcentaje = () => {
        const pActual = Number(inputPrecio.value);
        const pAnt = Number(inputPrecioAnt.value);
        if (pAnt > pActual && pActual > 0 && (!inputEtiquetaDesc.value.trim() || /^\d+% OFF$/i.test(inputEtiquetaDesc.value.trim()))) {
          const pct = Math.round(((pAnt - pActual) / pAnt) * 100);
          if (pct > 0) inputEtiquetaDesc.value = `${pct}% OFF`;
        }
      };

      inputPrecioAnt?.addEventListener('input', sugerirPorcentaje);
      inputPrecio?.addEventListener('input', sugerirPorcentaje);

      // Agregar o quitar características dinámicamente
      const featuresContainer = card.querySelector('.features-list-editor');
      card.querySelector('.btn-add-feat')?.addEventListener('click', () => {
        featuresContainer.insertAdjacentHTML('beforeend', crearFilaCaracteristicaHtml(''));
        const inputs = featuresContainer.querySelectorAll('input[name="feat[]"]');
        inputs[inputs.length - 1]?.focus();
      });

      featuresContainer?.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-remove-feat');
        if (!btn) return;
        const rows = featuresContainer.querySelectorAll('.feature-edit-row');
        if (rows.length <= 1) {
          showToast('El plan debe conservar al menos una característica.', 'error');
          return;
        }
        btn.closest('.feature-edit-row')?.remove();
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
          prefijoPrecio: card.querySelector('input[name="prefijoPrecio"]').value.trim(),
          precio: Number(inputPrecio.value),
          tieneDescuento: chkDesc.checked,
          precioAnterior: chkDesc.checked && inputPrecioAnt.value ? Number(inputPrecioAnt.value) : null,
          etiquetaDescuento: chkDesc.checked ? inputEtiquetaDesc.value.trim() : '',
          badgeSuperior: card.querySelector('input[name="badgeSuperior"]').value.trim(),
          subtituloBadge: card.querySelector('input[name="subtituloBadge"]').value.trim(),
          estiloTarjeta: plan.estiloTarjeta,
          esSoftware: plan.esSoftware,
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

      grid.appendChild(card);
    });
  } catch {
    grid.innerHTML = '<p style="color: #EF4444;">Error al cargar los planes.</p>';
  }
}

function crearFilaCaracteristicaHtml(texto = '') {
  return `
    <div class="feature-edit-row">
      <input type="text" class="form-input" name="feat[]" value="${escapeHtml(texto)}" placeholder="Describe una característica..." required>
      <button type="button" class="btn-remove-feat" title="Quitar característica">×</button>
    </div>
  `;
}

