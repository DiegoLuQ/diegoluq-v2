import { CONFIG } from './config.js';

document.addEventListener('DOMContentLoaded', () => {
  initContactForm();
});

function initContactForm() {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('btn-submit-contacto');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = form.nombre.value.trim();
    const email = form.email.value.trim();
    const telefono = form.telefono.value.trim();
    const servicio = form.servicio.value;
    const mensaje = form.mensaje.value.trim();

    // Validaciones del cliente
    if (!nombre) {
      showToast('Por favor ingrese su nombre.', 'error');
      form.nombre.focus();
      return;
    }

    if (!email || !email.includes('@') || !email.includes('.')) {
      showToast('Por favor ingrese un correo electrónico válido.', 'error');
      form.email.focus();
      return;
    }

    if (!mensaje) {
      showToast('Por favor describa brevemente su requerimiento.', 'error');
      form.mensaje.focus();
      return;
    }

    // Estado cargando
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
        <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
        <path d="M12 2a10 10 0 0 1 10 10"></path>
      </svg>
      Enviando solicitud...
    `;

    try {
      const response = await fetch('/api/contacto', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ nombre, email, telefono, servicio, mensaje })
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        showToast(data.mensaje || '¡Solicitud recibida! Te contactaremos a la brevedad.', 'success');
        form.reset();
      } else {
        showToast(data.error || 'Ocurrió un inconveniente al enviar. Intenta por WhatsApp.', 'error');
      }
    } catch (err) {
      console.error('Error de red:', err);
      showToast('No se pudo conectar con el servidor. Puedes escribirnos directamente por WhatsApp.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

/**
 * Toast flotante no intrusivo
 */
export function showToast(mensaje, tipo = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;

  const iconSvg = tipo === 'success'
    ? `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`
    : `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;

  toast.innerHTML = `
    ${iconSvg}
    <div>
      <div class="toast-title">${tipo === 'success' ? 'Mensaje enviado con éxito' : 'Atención'}</div>
      <div class="toast-message">${mensaje}</div>
    </div>
  `;

  container.appendChild(toast);

  // Animación de entrada
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  // Autodescarte tras 5 segundos
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 5000);
}
