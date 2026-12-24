import { initPage } from '../core/page.js';
import { CONFIG } from '../core/config.js';
import { http } from '../core/http.js';
import { $ } from '../core/dom.js';
import { sanitizeHTML } from '../core/sanitize.js';
import { getLevelBadgeClass } from '../core/badges.js';

function setGuideMeta(url, title) {
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = url;
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.content = url;
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = `${title} | eLDeSiempre`;
  const ogType = document.querySelector('meta[property="og:type"]');
  if (ogType) ogType.content = 'article';
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale) ogLocale.content = 'es_ES';
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.content = `${title} | eLDeSiempre`;
}

function markNoIndex() {
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.content = 'noindex, follow';
}

function showMessage(container, title, message, action) {
  container.innerHTML = '';
  const heading = document.createElement('h2');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = message;
  container.append(heading, paragraph);
  if (action) {
    const link = document.createElement('a');
    link.href = action.href;
    link.className = 'btn-primary';
    link.textContent = action.label;
    container.appendChild(link);
  }
}

initPage({
  page: 'guia',
  onReady: async () => {
    const contenidoElement = $('#guia-contenido');
    // Las guías publicadas son HTML estático: no hace falta consultar la API.
    if (contenidoElement?.children.length) return;

    const params = new URLSearchParams(window.location.search);
    const guiaId = params.get('id');
    const tituloElement = $('#guia-titulo');
    const nivelElement = $('#guia-nivel');

    if (!guiaId) {
      markNoIndex();
      showMessage(contenidoElement, 'Error 404', 'No se ha especificado ninguna guía.', {
        href: 'guias.html',
        label: 'Ver el índice de guías',
      });
      return;
    }

    try {
      const result = await http.get(`${CONFIG.ENDPOINTS.obtenerGuia}?id=${encodeURIComponent(guiaId)}`);
      if (!result.success) throw new Error(result.message || 'Guía no encontrada.');

      const titulo = result.data.titulo || 'Guía';
      const canonicalUrl = `https://eldesiempre.es/${encodeURIComponent(guiaId)}.html`;
      document.title = `${titulo} | eLDeSiempre`;
      setGuideMeta(canonicalUrl, titulo);
      tituloElement.textContent = titulo;
      contenidoElement.innerHTML = sanitizeHTML(result.data.contenido);

      if (nivelElement) {
        nivelElement.hidden = false;
        nivelElement.textContent = result.data.nivel || 'Guía';
        nivelElement.className = `badge ${getLevelBadgeClass(result.data.nivel)}`;
      }
    } catch (error) {
      markNoIndex();
      if (error.status === 403) {
        if (tituloElement) tituloElement.textContent = 'Contenido protegido';
        showMessage(contenidoElement, 'Contenido protegido', error.message || 'Debes iniciar sesión para leer esta guía.', {
          href: 'login.html',
          label: 'Ir a iniciar sesión',
        });
      } else {
        showMessage(contenidoElement, 'Guía no encontrada', 'La guía que buscas no existe o ha sido eliminada.', {
          href: 'guias.html',
          label: 'Ver el índice de guías',
        });
      }
    }
  },
});
