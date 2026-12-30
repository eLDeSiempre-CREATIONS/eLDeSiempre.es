const ALLOWED_TAGS = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'code', 'dd', 'div', 'dl', 'dt', 'em',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img',
  'kbd', 'li', 'mark', 'ol', 'p', 'pre', 'samp', 'section', 'small', 'span',
  'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
]);

// Se descartan con todo su contenido; el resto de etiquetas no permitidas conserva el texto.
const DROPPED_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript']);

const ALLOWED_ATTRIBUTES = new Set([
  'alt', 'class', 'colspan', 'height', 'href', 'rel', 'rowspan', 'src', 'target', 'title', 'width',
]);

const URL_ATTRIBUTES = new Set(['href', 'src']);

function isSafeUrl(value, attribute) {
  const raw = String(value ?? '').trim();
  if (!raw || raw.startsWith('#')) return true;

  try {
    const url = new URL(raw, window.location.href);
    if (url.protocol === 'http:' || url.protocol === 'https:') return true;
    if (attribute === 'href' && (url.protocol === 'mailto:' || url.protocol === 'tel:')) return true;
    if (attribute === 'src' && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(raw)) return true;
  } catch {
    return false;
  }
  return false;
}

export function sanitizeHTML(html) {
  const source = String(html ?? '');
  if (!source) return '';

  const doc = new DOMParser().parseFromString(`<div id="sanitize-root">${source}</div>`, 'text/html');
  const root = doc.getElementById('sanitize-root');
  if (!root) return '';

  root.querySelectorAll('*').forEach((element) => {
    const tag = element.tagName.toLowerCase();
    if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml' || DROPPED_TAGS.has(tag)) {
      element.remove();
      return;
    }
    if (!ALLOWED_TAGS.has(tag)) {
      element.replaceWith(...element.childNodes);
      return;
    }

    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (!ALLOWED_ATTRIBUTES.has(name) || (URL_ATTRIBUTES.has(name) && !isSafeUrl(attribute.value, name))) {
        element.removeAttribute(attribute.name);
      }
    });

    if (element.getAttribute('target') === '_blank') {
      element.setAttribute('rel', 'noopener noreferrer nofollow');
    }
  });

  return root.innerHTML;
}
