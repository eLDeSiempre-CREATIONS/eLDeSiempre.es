import { escapeHTML } from '../core/dom.js';
import {
  FREE_LEARNING_ITEMS,
  FREE_LEARNING_GROUPS,
  FREE_LEARNING_COST_LABELS,
  getFreeLearningByGroup,
  getFreeLearningCounts,
} from '../data/free-learning.js';

let instanceCounter = 0;

const COST_TITLES = {
  free: 'Contenido gratuito sin pagar ni suscribirse. Algunos sitios permiten crear una cuenta gratuita opcional para guardar progreso; en CS50 el certificado opcional es de pago (indicado en su descripción).',
  'free-signup': 'Contenido gratuito que requiere registrarse con una cuenta gratuita, sin pago.',
  'free-tier': 'Plataforma con parte gratuita y opciones de pago: módulos gratuitos frente a premium, límites de uso o modo auditoría sin certificado. Revisa la descripción de cada tarjeta.',
};

export function freeLearningKindLabel(kind) {
  if (kind === 'course') return 'Curso';
  if (kind === 'lab') return 'Laboratorio';
  if (kind === 'tool') return 'Herramienta';
  return String(kind || 'Recurso');
}

export function freeLearningCostBadgeHTML(costType) {
  const labelKey = costType === 'free-signup' || costType === 'free-tier' ? costType : 'free';
  const variantClass = labelKey === 'free-signup' ? 'signup' : (labelKey === 'free-tier' ? 'tier' : 'free');
  const label = FREE_LEARNING_COST_LABELS[labelKey] || FREE_LEARNING_COST_LABELS.free;
  const title = COST_TITLES[labelKey] || COST_TITLES.free;
  return `<span class="fl-badge fl-badge--${variantClass}" title="${escapeHTML(title)}">${escapeHTML(label)}</span>`;
}

export function freeLearningCardHTML(item) {
  const href = /^https:\/\//i.test(item.url) ? item.url : '#';
  const kindLabel = freeLearningKindLabel(item.kind);
  const ideal = item.idealPara
    ? `<p class="fl-ideal"><strong>Ideal para:</strong> ${escapeHTML(item.idealPara)}</p>`
    : '';

  return `
    <a class="card tool-card external-resource-card fl-card"
      href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer"
      data-fl-item-cost="${escapeHTML(item.costType)}" data-fl-item-group="${escapeHTML(item.group)}"
      data-fl-item-kind="${escapeHTML(item.kind)}">
      <span class="fl-card-badges">
        ${freeLearningCostBadgeHTML(item.costType)}
        <span class="fl-meta-tag">${escapeHTML(kindLabel)} · ${escapeHTML(item.lang)}</span>
      </span>
      <h3>${escapeHTML(item.titulo)}</h3>
      <p class="fl-desc">${escapeHTML(item.desc)}</p>
      ${ideal}
      <span class="fl-org">${escapeHTML(item.org)}</span>
      <span class="guia-cta">Abrir recurso oficial ↗</span>
    </a>
  `;
}

export function freeLearningLegendHTML() {
  return `
    <div class="fl-legend" aria-label="Qué significa cada etiqueta de gratuidad">
      <div class="fl-legend-item">
        ${freeLearningCostBadgeHTML('free')}
        <strong>Contenido gratuito</strong>
        <p>El curso o la herramienta es gratuito sin pagar ni suscribirse. Algunos permiten cuenta gratuita opcional para guardar progreso; en CS50 el certificado opcional es de pago, indicado en la descripción.</p>
      </div>
      <div class="fl-legend-item">
        ${freeLearningCostBadgeHTML('free-signup')}
        <strong>Cuenta gratuita</strong>
        <p>El contenido es gratuito, pero hay que registrarse con una cuenta gratuita. No se solicita pago.</p>
      </div>
      <div class="fl-legend-item">
        ${freeLearningCostBadgeHTML('free-tier')}
        <strong>Parte gratuita y opciones de pago</strong>
        <p>Plataforma con módulos gratis frente a premium, límites de uso o modo auditoría sin certificado. Revisa la descripción de cada tarjeta antes de empezar.</p>
      </div>
    </div>
  `;
}

function freeLearningGroupLinksHTML(groups, label) {
  const counts = getFreeLearningCounts();
  return `
    <nav class="fl-group-links" aria-label="${escapeHTML(label)}">
      ${groups.map((g) => `
        <a class="fl-pill-link" href="herramientas.html?cat=${encodeURIComponent(g.slug)}">
          <span aria-hidden="true">${escapeHTML(g.icon)}</span>
          ${escapeHTML(g.titulo)}
          <span class="fl-pill-count">${counts.groups[g.slug] || 0}</span>
        </a>
      `).join('')}
    </nav>
  `;
}

function freeLearningCostOptionsHTML() {
  const counts = getFreeLearningCounts();
  return `
    <option value="">Todas las modalidades</option>
    <option value="free">${escapeHTML(FREE_LEARNING_COST_LABELS.free)} (${counts.free})</option>
    <option value="free-signup">${escapeHTML(FREE_LEARNING_COST_LABELS['free-signup'])} (${counts.freeSignup})</option>
    <option value="free-tier">${escapeHTML(FREE_LEARNING_COST_LABELS['free-tier'])} (${counts.freeTier})</option>
  `;
}

function matchesFreeLearningQuery(item, query) {
  if (!query) return true;
  return [item.titulo, item.desc, item.org, item.idealPara, item.lang]
    .some((field) => String(field || '').toLowerCase().includes(query));
}

function filterFreeLearningItems(items, { query = '', cost = '', group = '', kind = '' } = {}) {
  const normalized = query.trim().toLowerCase();
  return items.filter((item) => (
    matchesFreeLearningQuery(item, normalized)
    && (!cost || item.costType === cost)
    && (!group || item.group === group)
    && (!kind || item.kind === kind)
  ));
}

const PAGE_SIZE = 20;

export function mountFreeLearningExplorer(container, options = {}) {
  if (!container || container.dataset.flMounted === '1') return;
  container.dataset.flMounted = '1';

  instanceCounter += 1;
  const uid = instanceCounter;
  const counts = getFreeLearningCounts();
  const mode = options.mode === 'featured' ? 'featured' : 'full';

  if (mode === 'featured') {
    const featured = FREE_LEARNING_ITEMS.filter((item) => item.featured);
    const shown = Number.isFinite(options.limit) && options.limit > 0
      ? featured.slice(0, options.limit)
      : featured;

    container.innerHTML = `
      <div class="fl-featured-head">
        <h3 class="fl-featured-title">Selección destacada</h3>
        <p class="fl-featured-intro">${shown.length} recursos elegidos entre los ${counts.total} cursos, laboratorios y herramientas oficiales verificados. Sin login y con la gratuidad indicada en cada tarjeta.</p>
      </div>
      <div class="fl-featured-legend">${freeLearningLegendHTML()}</div>
      ${freeLearningGroupLinksHTML(FREE_LEARNING_GROUPS, 'Carpetas del catálogo gratuito')}
      <div class="grid-cards fl-grid">${shown.map(freeLearningCardHTML).join('')}</div>
      <div class="fl-cta-row">
        <a class="btn-secondary" href="herramientas.html">Ver los ${counts.total} recursos gratuitos · catálogo completo y filtrar <span aria-hidden="true">→</span></a>
      </div>
    `;
    return;
  }

  const qId = `fl-q-${uid}`;
  const costId = `fl-cost-${uid}`;
  const groupId = `fl-group-${uid}`;
  const kindId = `fl-kind-${uid}`;

  container.innerHTML = `
    <div class="fl-explorer-head">
      <p class="section-kicker">RECURSOS <span>/</span> GRATUITOS OFICIALES</p>
      <h2 class="fl-explorer-title">Cursos, laboratorios y herramientas gratuitos</h2>
      <p class="fl-explorer-intro">${counts.total} recursos oficiales verificados, organizados por gratuidad y formato. Se abren directamente en el sitio de su creador, sin iniciar sesión aquí.</p>
    </div>
    ${freeLearningLegendHTML()}
    <div class="fl-controls">
      <div class="fl-control">
        <label for="${qId}">Buscar recurso</label>
        <input type="search" id="${qId}" data-fl-search placeholder="Nombre, tema u organización..." autocomplete="off">
      </div>
      <div class="fl-control">
        <label for="${costId}">Gratuidad</label>
        <select id="${costId}" data-fl-cost>${freeLearningCostOptionsHTML()}</select>
      </div>
      <div class="fl-control">
        <label for="${groupId}">Carpeta</label>
        <select id="${groupId}" data-fl-group>
          <option value="">Todas las carpetas</option>
          ${FREE_LEARNING_GROUPS.map((g) => `<option value="${escapeHTML(g.slug)}">${escapeHTML(g.icon)} ${escapeHTML(g.titulo)} (${counts.groups[g.slug] || 0})</option>`).join('')}
        </select>
      </div>
      <div class="fl-control">
        <label for="${kindId}">Tipo</label>
        <select id="${kindId}" data-fl-kind>
          <option value="">Todos los tipos</option>
          <option value="course">Curso</option>
          <option value="lab">Laboratorio</option>
          <option value="tool">Herramienta</option>
        </select>
      </div>
    </div>
    <p class="fl-count" aria-live="polite">${counts.total} recursos oficiales verificados</p>
    <div class="grid-cards fl-grid" data-fl-grid>${FREE_LEARNING_ITEMS.slice(0, PAGE_SIZE).map(freeLearningCardHTML).join('')}</div>
    <p class="section-more"><button type="button" class="btn-secondary" data-fl-more${counts.total > PAGE_SIZE ? '' : ' hidden'}>Mostrar más recursos</button></p>
    <div class="fl-empty empty-state" data-fl-empty hidden>
      <p>Ningún recurso coincide con estos filtros.</p>
      <button type="button" class="btn-secondary" data-fl-reset>Limpiar filtros</button>
    </div>
    <p class="fl-group-links-title">O explora directamente por carpeta:</p>
    ${freeLearningGroupLinksHTML(FREE_LEARNING_GROUPS, 'Carpetas públicas del catálogo gratuito')}
  `;

  const search = container.querySelector('[data-fl-search]');
  const cost = container.querySelector('select[data-fl-cost]');
  const group = container.querySelector('select[data-fl-group]');
  const kind = container.querySelector('select[data-fl-kind]');
  const grid = container.querySelector('[data-fl-grid]');
  const count = container.querySelector('.fl-count');
  const empty = container.querySelector('[data-fl-empty]');

  const more = container.querySelector('[data-fl-more]');
  let visible = PAGE_SIZE;
  more?.addEventListener('click', () => {
    visible += PAGE_SIZE;
    apply(false);
  });

  const apply = (restart = true) => {
    if (restart) visible = PAGE_SIZE;
    const filtered = filterFreeLearningItems(FREE_LEARNING_ITEMS, {
      query: search ? search.value : '',
      cost: cost ? cost.value : '',
      group: group ? group.value : '',
      kind: kind ? kind.value : '',
    });
    if (grid) grid.innerHTML = filtered.slice(0, visible).map(freeLearningCardHTML).join('');
    if (more) more.hidden = filtered.length <= visible;
    if (count) {
      count.textContent = filtered.length === counts.total
        ? `${counts.total} recursos oficiales verificados`
        : `${filtered.length} de ${counts.total} recursos oficiales verificados`;
    }
    if (empty) empty.hidden = filtered.length > 0;
  };

  const onSearch = () => apply();
  const onChange = () => apply();
  container.addEventListener('input', (e) => {
    if (e.target instanceof Element && e.target.matches('[data-fl-search]')) onSearch();
  });
  container.addEventListener('change', (e) => {
    if (e.target instanceof Element && e.target.matches('select[data-fl-cost], select[data-fl-group], select[data-fl-kind]')) onChange();
  });
  container.addEventListener('click', (e) => {
    const reset = e.target instanceof Element ? e.target.closest('[data-fl-reset]') : null;
    if (!reset) return;
    if (search) search.value = '';
    if (cost) cost.value = '';
    if (group) group.value = '';
    if (kind) kind.value = '';
    apply();
    if (search) search.focus();
  });
}

export function mountFreeLearningGroupPage(contenedor, group) {
  if (!contenedor || !group) return;
  if (contenedor.dataset.flMounted === '1' && contenedor.dataset.flGroupSlug === group.slug) return;
  contenedor.dataset.flMounted = '1';
  contenedor.dataset.flGroupSlug = group.slug;

  instanceCounter += 1;
  const uid = instanceCounter;
  const items = getFreeLearningByGroup(group.slug);
  const otherGroups = FREE_LEARNING_GROUPS.filter((g) => g.slug !== group.slug);

  contenedor.innerHTML = `
    <a class="btn-back" href="herramientas.html">← cd ..</a>
    <div class="terminal-container">
      <div class="terminal-header">
        <span class="terminal-dot dot-red"></span>
        <span class="terminal-dot dot-yellow"></span>
        <span class="terminal-dot dot-green"></span>
      </div>
      <div class="terminal-prompt">root@eldesiempre:/herramientas# <span>${escapeHTML(`ls ./${group.slug}`)}</span></div>
      <div class="category-header">
        <h2 class="terminal-title">${escapeHTML(group.icon)} ${escapeHTML(group.titulo)}</h2>
        <p class="terminal-intro">${escapeHTML(group.desc)}</p>
      </div>
      ${freeLearningLegendHTML()}
      <div class="fl-controls">
        <div class="fl-control">
          <label for="fl-group-q-${uid}">Buscar en esta carpeta</label>
          <input type="search" id="fl-group-q-${uid}" class="tool-input" data-fl-search placeholder="Nombre, tema u organización..." autocomplete="off">
        </div>
        <div class="fl-control">
          <label for="fl-group-cost-${uid}">Gratuidad</label>
          <select id="fl-group-cost-${uid}" data-fl-cost>${freeLearningCostOptionsHTML()}</select>
        </div>
      </div>
      <p class="fl-count" aria-live="polite">${items.length} recursos oficiales verificados en esta carpeta</p>
      <div class="grid-cards fl-grid" data-fl-grid>${items.map(freeLearningCardHTML).join('')}</div>
      <div class="fl-empty empty-state" data-fl-empty hidden>
        <p>Ningún recurso coincide con estos filtros.</p>
        <button type="button" class="btn-secondary" data-fl-reset>Limpiar filtros</button>
      </div>
    </div>
    <p class="fl-group-links-title">Otras carpetas del catálogo gratuito:</p>
    ${freeLearningGroupLinksHTML(otherGroups, 'Otras carpetas del catálogo gratuito')}
  `;

  const search = contenedor.querySelector('[data-fl-search]');
  const cost = contenedor.querySelector('select[data-fl-cost]');
  const grid = contenedor.querySelector('[data-fl-grid]');
  const count = contenedor.querySelector('.fl-count');
  const empty = contenedor.querySelector('[data-fl-empty]');

  const apply = () => {
    const filtered = filterFreeLearningItems(items, {
      query: search ? search.value : '',
      cost: cost ? cost.value : '',
    });
    if (grid) grid.innerHTML = filtered.map(freeLearningCardHTML).join('');
    if (count) {
      count.textContent = filtered.length === items.length
        ? `${items.length} recursos oficiales verificados en esta carpeta`
        : `${filtered.length} de ${items.length} recursos oficiales verificados en esta carpeta`;
    }
    if (empty) empty.hidden = filtered.length > 0;
  };

  contenedor.addEventListener('input', (e) => {
    if (e.target instanceof Element && e.target.matches('[data-fl-search]')) apply();
  });
  contenedor.addEventListener('change', (e) => {
    if (e.target instanceof Element && e.target.matches('select[data-fl-cost]')) apply();
  });
  contenedor.addEventListener('click', (e) => {
    const reset = e.target instanceof Element ? e.target.closest('[data-fl-reset]') : null;
    if (!reset) return;
    if (search) search.value = '';
    if (cost) cost.value = '';
    apply();
    if (search) search.focus();
  });
}
