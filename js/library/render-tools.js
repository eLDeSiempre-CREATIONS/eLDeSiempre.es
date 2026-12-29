import { estructuraHerramientas } from '../data/tools-registry.js';
import { buildTerminalRoute } from '../data/navigation.js';
import { escapeHTML, safeUrl } from '../core/dom.js';
import { bindTextFilter } from './filter.js';
import { toolCardsHTML } from './tool-cards.js';
import { FREE_LEARNING_GROUPS, FREE_LEARNING_ITEMS, getFreeLearningByGroup } from '../data/free-learning.js';
import { mountFreeLearningExplorer, mountFreeLearningGroupPage } from './render-free-learning.js';
import { inferTopicCategorySlug, recommendFreeLearning, renderFreeLearningRecommendations } from './recommend-free-learning.js';

function terminalWindow(prompt, body) {
  return `
    <div class="terminal-container">
      <div class="terminal-header">
        <span class="terminal-dot dot-red"></span>
        <span class="terminal-dot dot-yellow"></span>
        <span class="terminal-dot dot-green"></span>
      </div>
      <div class="terminal-prompt">root@eldesiempre:/herramientas# <span>${prompt}</span></div>
      ${body}
    </div>
  `;
}

function webResourceCardsHTML(resources) {
  return resources.map((resource) => {
    const url = safeUrl(resource.url);
    if (url === '#') return '';
    return `
      <a class="card tool-card external-resource-card" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer nofollow"
        data-search="${escapeHTML(`${resource.titulo} ${resource.desc}`.toLowerCase())}">
        <span class="tool-card-cat">Servicio externo</span>
        <h3>${escapeHTML(resource.titulo)}</h3>
        <p>${escapeHTML(resource.desc)}</p>
        <span class="guia-cta">Abrir sitio externo ↗</span>
      </a>
    `;
  }).join('');
}

function buildToolsCategoryRecText(categoriaActual, dataCat) {
  const toolText = (dataCat.herramientas || []).map((t) => `${t.titulo} ${t.desc || ''} ${t.ideal || ''}`).join(' ');
  const webText = (dataCat.recursosWeb || []).map((r) => `${r.titulo} ${r.desc || ''}`).join(' ');
  return [categoriaActual, dataCat.titulo || '', dataCat.desc || '', toolText, webText].join(' ');
}

function renderToolsCategoryRecommendations(categoriaActual, dataCat) {
  const text = buildToolsCategoryRecText(categoriaActual, dataCat);
  const categorySlug = inferTopicCategorySlug(text, [categoriaActual, dataCat.titulo || '']);
  const items = recommendFreeLearning({
    items: FREE_LEARNING_ITEMS,
    text,
    categorySlug,
    limit: 3,
  });
  if (!items.length) {
    return `<section class="guide-related free-learning-recs" aria-labelledby="fl-recs-herramientas">
      <h2 id="fl-recs-herramientas">Cursos y recursos gratuitos recomendados</h2>
      <p class="free-learning-recs-intro">Para esta categoría puedes explorar el catálogo completo de recursos gratuitos verificados.</p>
      <p class="free-learning-recs-cta"><a href="herramientas.html">Ver los 105 recursos gratuitos verificados →</a></p>
    </section>`;
  }
  return renderFreeLearningRecommendations(items, {
    heading: 'Cursos y recursos gratuitos recomendados',
    headingId: 'fl-recs-herramientas',
    intro: 'Formación y práctica gratis relacionada con esta categoría; cada tarjeta indica si es 100 % gratis, con cuenta o de nivel gratuito.',
    ctaHref: 'herramientas.html',
    ctaLabel: 'Ver los 105 recursos gratuitos verificados →',
  });
}

export function renderToolsHome(contenedor) {
  if (!contenedor) return;

  const categories = Object.entries(estructuraHerramientas).map(([slug, data]) => `
    <a href="herramientas.html?cat=${encodeURIComponent(slug)}" class="folder">
      <div class="folder-icon">${data.icon}</div>
      <h3>${escapeHTML(data.titulo)}</h3>
      <p>${escapeHTML(data.desc)}</p>
      <span class="folder-badge">${data.herramientas.length} herramientas</span>
    </a>
  `).join('');

  const freeFolders = FREE_LEARNING_GROUPS.map((g) => `
    <a href="herramientas.html?cat=${encodeURIComponent(g.slug)}" class="folder">
      <div class="folder-icon">${escapeHTML(g.icon)}</div>
      <h3>${escapeHTML(g.titulo)}</h3>
      <p>${escapeHTML(g.desc)}</p>
      <span class="folder-badge">${getFreeLearningByGroup(g.slug).length} recursos gratuitos</span>
    </a>
  `).join('');

  contenedor.innerHTML = terminalWindow('ls ./laboratorio', `
    <p class="section-kicker">DIRECTORIO <span>/</span> HERRAMIENTAS</p>
    <h2 class="terminal-title">Herramientas técnicas</h2>
    <p class="terminal-intro">Utilidades para explorar conceptos y realizar tareas técnicas desde el navegador. Revisa cada herramienta y úsala únicamente en sistemas y entornos autorizados.</p>
    <div class="folder-grid">${categories}${freeFolders}</div>
  `) + '<section class="fl-home-block" id="catalogo-gratuito-oficial" aria-label="Catálogo de recursos gratuitos oficiales"></section>';

  mountFreeLearningExplorer(contenedor.querySelector('#catalogo-gratuito-oficial'), { mode: 'full' });
}

export function renderToolsCategory(contenedor, categoriaActual) {
  if (!contenedor) return;

  const freeGroup = FREE_LEARNING_GROUPS.find((g) => g.slug === categoriaActual);
  if (freeGroup) {
    mountFreeLearningGroupPage(contenedor, freeGroup);
    return;
  }
  delete contenedor.dataset.flMounted;
  delete contenedor.dataset.flGroupSlug;

  const dataCat = estructuraHerramientas[categoriaActual];
  if (!dataCat) {
    contenedor.innerHTML = `
      <a class="btn-back" href="herramientas.html">← cd ..</a>
      <p class="empty-state">[!] Categoría de herramientas no encontrada.</p>
    `;
    return;
  }

  const route = buildTerminalRoute('herramientas');
  const backUrl = route.parent || 'herramientas.html';

  contenedor.innerHTML = `
    <a class="btn-back" href="${backUrl}">← cd ..</a>
    ${terminalWindow(`ls ./${escapeHTML(categoriaActual)}`, `
      <div class="category-header">
        <h2 class="terminal-title">${dataCat.icon} ${escapeHTML(dataCat.titulo)}</h2>
        <p class="terminal-intro">${escapeHTML(dataCat.desc)}</p>
      </div>
      <input type="text" id="buscador-herramientas" class="tool-input" placeholder="grep 'herramienta'..." aria-label="Filtrar herramientas">
      <div class="grid-cards" id="lista-herramientas">${toolCardsHTML(categoriaActual)}${webResourceCardsHTML(dataCat.recursosWeb || [])}</div>
    `)}
    <div id="free-learning-recs-slot"></div>
  `;

  const input = contenedor.querySelector('#buscador-herramientas');
  bindTextFilter(input, () => Array.from(contenedor.querySelectorAll('#lista-herramientas .tool-card')));

  const recSlot = contenedor.querySelector('#free-learning-recs-slot');
  if (recSlot) recSlot.innerHTML = renderToolsCategoryRecommendations(categoriaActual, dataCat);
}
