// Recomendador puro de cursos/recursos gratuitos por relevancia temática.
// ESM SIN import: funciona en navegador y en Node (CJS via vm/import) sin dependencias.
export const FREE_LEARNING_RECS_START = '<!-- FL-RECS:INICIO -->';
export const FREE_LEARNING_RECS_END = '<!-- FL-RECS:FIN -->';

const STOPWORDS = new Set([
  'para','con','por','una','uno','unos','unas','los','las','del','que','como','mas','más','pero','este','esta',
  'estos','estas','ese','esa','sus','sin','hay','son','ser','muy','uso','usa','usar','entre','sobre','tambien',
  'también','cuando','desde','hasta','donde','dónde','puede','pueden','debe','deben','hacer','cada','todo','toda',
  'todos','todas','tus','tiene','tienen','sea','solo','sólo','ante','asi','así','bien','mal','tipo','caso','casos',
  'guia','guía','guias','guías','practica','práctica','practico','práctico','aprender','aprendizaje','curso','cursos','recurso',
  'recursos','gratis','gratuito','gratuitos','web','herramienta','herramientas','seguridad','ciberseguridad','digital',
  'introduccion','introducción','basico','básico','basicos','básicos','pasos','primeros','mapa','comun','comunes'
]);

const SYNONYMS = {
  contrasena: ['password','contrasenas','passwords','credencial','credenciales'],
  password: ['contrasena','contrasenas','credencial','credenciales'],
  inyeccion: ['sqli','xss','inyecciones','injection'],
  sqli: ['inyeccion','inyecciones','sql','injection'],
  xss: ['inyeccion','inyecciones','crosssite','scripting'],
  cifrado: ['criptografia','crypto','encriptacion'],
  criptografia: ['cifrado','crypto','encriptacion'],
  forense: ['forensics','dfir','evidencia','evidencias'],
  malware: ['ransomware','troyano','malicioso'],
  phishing: ['suplantacion','ingenieria','social'],
  vulnerabilidad: ['vulnerabilidades','cve','fallo','fallos'],
  wifi: ['wireless','inalambrica','inalambrico'],
  red: ['redes','network','networking'],
  redes: ['red','network','networking'],
  linux: ['bash','terminal','gnu'],
  dependencia: ['dependencias','suministro','supply','chain','sbom'],
  privacidad: ['anonimato','rastreo','metadatos'],
  incidente: ['incidentes','respuesta','contencion','erradicacion'],
  identidad: ['cuenta','cuentas','autenticacion','mfa','2fa']
};

const CATEGORY_RULES = [
  { slug: 'web-segura', weight: 4, terms: ['xss','sqli','inyeccion','inyecciones','injection','owasp','csrf','ssrf','burp','zap','juice','web','html','javascript','api','jwt','cookie','cookies','sesion','sesiones','http','https','cabeceras','navegador','frontend','backend','sql','dom'] },
  { slug: 'redes-wifi', weight: 4, terms: ['wifi','wireless','red','redes','tcp','udp','ip','dns','puerto','puertos','nmap','wireshark','protocolo','protocolos','router','subred','escaneo','traceroute','netcat','sniffing','ethernet','arp','icmp','segmentacion'] },
  { slug: 'respuesta-incidentes', weight: 4, terms: ['incidente','incidentes','respuesta','ransomware','malware','forense','forensics','dfir','contencion','erradicacion','recuperacion','siem','logs','volcado','memoria','traza','trazas','evidencia','evidencias','blue','team','soc','deteccion'] },
  { slug: 'cuentas-identidad', weight: 4, terms: ['contrasena','contrasenas','password','passwords','identidad','cuenta','cuentas','2fa','mfa','otp','autenticacion','autenticación','passkey','passkeys','gestor','credencial','credenciales','login','acceso','sesion','sesiones'] },
  { slug: 'privacidad-digital', weight: 4, terms: ['privacidad','anonimato','vpn','tor','metadatos','huella','rastreo','tracker','trackers','cifrado','criptografia','signal','mensajeria','navegacion','fingerprint','osint','exposicion'] },
  { slug: 'linux-administracion', weight: 4, terms: ['linux','kali','debian','ubuntu','bash','terminal','permisos','chmod','chown','ssh','kernel','root','sudo','systemd','shell','hardening','servidor','administracion','sysadmin'] },
  { slug: 'software-dependencias', weight: 4, terms: ['dependencia','dependencias','npm','paquete','paquetes','supply','cadena','suministro','repositorio','github','actions','cicd','ci','cd','docker','contenedor','cve','actualizaciones','parches','sbom','pip','python','automatizacion','scripting','codigo','desarrollo'] },
  { slug: 'principios-seguridad', weight: 3, terms: ['principio','principios','fundamentos','amenaza','amenazas','riesgo','riesgos','vulnerabilidad','vulnerabilidades','cia','confidencialidad','integridad','disponibilidad','modelo','buenas','practicas','prácticas','higiene','basica','básica','concienciacion','concienciación','phishing','ingenieria','social'] }
];

const AFFINITY = {
  'web-segura': ['software-dependencias', 'principios-seguridad', 'redes-wifi'],
  'redes-wifi': ['linux-administracion', 'principios-seguridad', 'web-segura'],
  'respuesta-incidentes': ['principios-seguridad', 'linux-administracion', 'redes-wifi'],
  'cuentas-identidad': ['privacidad-digital', 'principios-seguridad', 'web-segura'],
  'privacidad-digital': ['cuentas-identidad', 'principios-seguridad', 'redes-wifi'],
  'linux-administracion': ['software-dependencias', 'redes-wifi', 'respuesta-incidentes'],
  'software-dependencias': ['web-segura', 'linux-administracion', 'principios-seguridad'],
  'principios-seguridad': ['cuentas-identidad', 'respuesta-incidentes', 'privacidad-digital', 'web-segura']
};

const CATEGORY_LABELS = {
  'web-segura': 'seguridad web y aplicaciones',
  'redes-wifi': 'redes y Wi-Fi',
  'respuesta-incidentes': 'respuesta ante incidentes y análisis',
  'cuentas-identidad': 'cuentas e identidad',
  'privacidad-digital': 'privacidad digital',
  'linux-administracion': 'Linux y administración de sistemas',
  'software-dependencias': 'software, dependencias y automatización',
  'principios-seguridad': 'fundamentos de ciberseguridad'
};

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(value) {
  if (!value) return [];
  return normalizeText(value).split(/\s+/).filter((t) => t.length >= 4 && !STOPWORDS.has(t));
}

function uniqueTokens(values) {
  const out = [];
  const seen = new Set();
  for (const value of values) {
    for (const token of tokenize(value)) {
      if (seen.has(token)) continue;
      seen.add(token);
      out.push(token);
    }
  }
  return out;
}

function expandTokens(tokens) {
  const out = new Set(tokens);
  for (const token of tokens) {
    const syns = Object.prototype.hasOwnProperty.call(SYNONYMS, token) ? SYNONYMS[token] : [];
    for (const syn of syns) out.add(normalizeText(syn));
  }
  return out;
}

export function inferTopicCategorySlug(text, extraHints = []) {
  const haystack = normalizeText([text].concat(extraHints || []).join(' '));
  if (!haystack) return 'principios-seguridad';
  const padded = ' ' + haystack + ' ';
  const scores = new Map();
  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const term of rule.terms) {
      const needle = normalizeText(term);
      if (!needle) continue;
      if (padded.includes(' ' + needle + ' ')) score += needle.length >= 7 ? rule.weight + 1 : rule.weight;
      else if (needle.length >= 5 && haystack.includes(needle)) score += 2;
    }
    scores.set(rule.slug, score);
  }
  const ranked = Array.from(scores.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!ranked.length || ranked[0][1] <= 0) return 'principios-seguridad';
  return ranked[0][0];
}

function canonicalUrl(url) {
  return String(url || '').trim().replace(/#.*$/, '').replace(/\/+$/, '').toLowerCase();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreFreeLearningItem(item, context) {
  let score = 0;
  const category = context.categorySlug;
  const affinities = new Set(AFFINITY[category] || []);
  if (item.categorySlug === category) {
    score += 30;
  } else if (affinities.has(item.categorySlug)) {
    score += 14;
  }

  const itemTokens = {
    title: new Set(expandTokens(uniqueTokens([item.titulo || '']))),
    ideal: new Set(expandTokens(uniqueTokens([item.idealPara || '']))),
    desc: new Set(expandTokens(uniqueTokens([item.desc || ''])))
  };

  let overlap = 0;
  for (const token of context.tokens) {
    let tokenScore = 0;
    if (itemTokens.title.has(token)) tokenScore += 4;
    if (itemTokens.ideal.has(token)) tokenScore += 2.5;
    if (itemTokens.desc.has(token)) tokenScore += 1.5;
    if (tokenScore > 0) overlap += Math.min(tokenScore, 5);
  }
  score += Math.min(overlap, 26);

  if (item.kind === 'course') score += 6;
  else if (item.kind === 'lab' && (category === 'web-segura' || category === 'respuesta-incidentes' || category === 'linux-administracion')) score += 3;
  if (item.featured) score += 2;
  if (item.lang === 'ES' || item.lang === 'ES/EN') score += 1;

  const hay = normalizeText([item.titulo, item.idealPara, item.desc].join(' '));
  for (const strong of context.strongTerms) {
    if (strong.length >= 5 && hay.includes(strong)) score += 2;
  }
  return score;
}

function normalizeCost(costType) {
  if (costType === 'free-signup' || costType === 'free-tier' || costType === 'free') return costType;
  return 'free';
}

function costRank(item) {
  const c = normalizeCost(item.costType);
  if (c === 'free') return 0;
  if (c === 'free-signup') return 1;
  return 2;
}

export function recommendFreeLearning(options = {}) {
  const {
    items = [],
    text = '',
    categorySlug = '',
    excludeIds = [],
    excludeUrls = [],
    limit = 3,
    onlyCourses = false
  } = options;
  const excludedIds = new Set((excludeIds || []).map((v) => String(v)));
  const excludedUrls = new Set((excludeUrls || []).map(canonicalUrl).filter(Boolean));
  const inferred = categorySlug || inferTopicCategorySlug(text);
  const tokens = uniqueTokens([text]);
  const strongTerms = tokens.filter((t) => t.length >= 5);
  const context = { categorySlug: inferred, tokens: expandTokens(tokens), strongTerms };

  const candidates = [];
  for (const item of items || []) {
    if (!item || !item.id || !item.url) continue;
    if (excludedIds.has(String(item.id))) continue;
    if (excludedUrls.has(canonicalUrl(item.url))) continue;
    if (onlyCourses && item.kind !== 'course') continue;
    const score = scoreFreeLearningItem(item, context);
    candidates.push({ item, score });
  }

  const relevant = candidates.filter((c) => c.score > 0);
  relevant.sort((a, b) => (
    b.score - a.score
    || Number(Boolean(b.item.featured)) - Number(Boolean(a.item.featured))
    || costRank(a.item) - costRank(b.item)
    || String(a.item.id).localeCompare(String(b.item.id))
  ));

  const picked = relevant.slice(0, Math.max(0, limit)).map((c) => c.item);
  if (picked.length >= limit) return picked;

  const seen = new Set(picked.map((i) => String(i.id)));
  const affinities = new Set(AFFINITY[inferred] || []);
  const fallbackPool = candidates
    .filter((c) => !seen.has(String(c.item.id)))
    .sort((a, b) => {
      const aAff = a.item.categorySlug === inferred ? 2 : affinities.has(a.item.categorySlug) ? 1 : 0;
      const bAff = b.item.categorySlug === inferred ? 2 : affinities.has(b.item.categorySlug) ? 1 : 0;
      return bAff - aAff
        || b.score - a.score
        || Number(Boolean(b.item.featured)) - Number(Boolean(a.item.featured))
        || costRank(a.item) - costRank(b.item)
        || String(a.item.id).localeCompare(String(b.item.id));
    });

  for (const c of fallbackPool) {
    if (picked.length >= limit) break;
    const aff = c.item.categorySlug === inferred || affinities.has(c.item.categorySlug) || c.item.categorySlug === 'principios-seguridad';
    if (!aff) continue;
    picked.push(c.item);
    seen.add(String(c.item.id));
  }

  if (picked.length < limit) {
    const fundamentals = candidates
      .filter((c) => !seen.has(String(c.item.id)) && c.item.categorySlug === 'principios-seguridad' && c.item.kind === 'course')
      .sort((a, b) => Number(Boolean(b.item.featured)) - Number(Boolean(a.item.featured)) || costRank(a.item) - costRank(b.item) || String(a.item.id).localeCompare(String(b.item.id)));
    for (const c of fundamentals) {
      if (picked.length >= limit) break;
      picked.push(c.item);
      seen.add(String(c.item.id));
    }
  }
  return picked.slice(0, Math.max(0, limit));
}

function cardHTML(item) {
  const href = /^https:\/\//i.test(item.url) ? item.url : '#';
  const kindLabel = item.kind === 'course' ? 'Curso' : item.kind === 'lab' ? 'Laboratorio' : item.kind === 'tool' ? 'Herramienta' : 'Recurso';
  const costType = normalizeCost(item.costType);
  const variantClass = costType === 'free-signup' ? 'signup' : (costType === 'free-tier' ? 'tier' : 'free');
  const label = item.costLabel || (costType === 'free-signup' ? 'Gratis con cuenta' : costType === 'free-tier' ? 'Nivel gratuito' : '100 % gratis');
  const titleByCost = {
    free: 'Contenido gratuito sin pagar ni suscribirte.',
    'free-signup': 'Contenido gratuito; requiere crear una cuenta gratuita.',
    'free-tier': 'Tiene nivel gratuito y opciones de pago; revisa la descripción.'
  };
  const ideal = item.idealPara
    ? '<p class="fl-ideal"><strong>Ideal para:</strong> ' + escapeHtml(item.idealPara) + '</p>'
    : '';
  return `
    <a class="card tool-card external-resource-card fl-card"
      href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"
      data-fl-item-cost="${escapeHtml(costType)}" data-fl-item-group="${escapeHtml(item.group || '')}"
      data-fl-item-kind="${escapeHtml(item.kind || '')}">
      <span class="fl-card-badges">
        <span class="fl-badge fl-badge--${variantClass}" title="${escapeHtml(titleByCost[costType] || titleByCost.free)}">${escapeHtml(label)}</span>
        <span class="fl-meta-tag">${escapeHtml(kindLabel)} · ${escapeHtml(item.lang || '')}</span>
      </span>
      <h3>${escapeHtml(item.titulo || '')}</h3>
      <p class="fl-desc">${escapeHtml(item.desc || '')}</p>
      ${ideal}
      <span class="fl-org">${escapeHtml(item.org || '')}</span>
      <span class="guia-cta">Abrir recurso oficial ↗</span>
    </a>`;
}

export function renderFreeLearningRecommendations(items, opts = {}) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return '';
  const heading = opts.heading || 'Cursos y recursos gratuitos recomendados';
  const headingId = opts.headingId || 'fl-recs-title';
  const intro = opts.intro || 'Formación y práctica gratis de temática relacionada; cada tarjeta indica si es 100 % gratis, con cuenta o de nivel gratuito.';
  const ctaHref = opts.ctaHref || 'herramientas.html';
  const ctaLabel = opts.ctaLabel || 'Ver los 105 recursos gratuitos verificados →';
  return `<section class="guide-related free-learning-recs" aria-labelledby="${escapeHtml(headingId)}">
            <h2 id="${escapeHtml(headingId)}">${escapeHtml(heading)}</h2>
            <p class="free-learning-recs-intro">${escapeHtml(intro)}</p>
            <div class="grid-cards fl-grid free-learning-recs-grid">
${list.map(cardHTML).join('\n')}
            </div>
            <p class="free-learning-recs-cta"><a href="${escapeHtml(ctaHref)}">${escapeHtml(ctaLabel)}</a></p>
        </section>`;
}

export function buildFreeLearningRecommendationsBlock(options = {}) {
  const items = recommendFreeLearning(options);
  return renderFreeLearningRecommendations(items, options);
}

export function getCategoryLabel(slug) {
  return CATEGORY_LABELS[slug] || slug || '';
}
