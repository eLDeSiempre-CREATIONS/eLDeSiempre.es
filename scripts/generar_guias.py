#!/usr/bin/env python3
"""Genera las páginas estáticas de guías, el índice guias.html y sitemap.xml
a partir de la API pública de eLDeSiempre.

Uso: python scripts/generar_guias.py
"""
from __future__ import annotations

import datetime
import html
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.eldesiempre.es"
SITE = "https://eldesiempre.es"
ROOT = Path(__file__).resolve().parent.parent

ALLOWED_TAGS = {
    "h2", "h3", "h4", "h5", "p", "ul", "ol", "li", "strong", "b", "em", "i",
    "a", "code", "pre", "blockquote", "br", "hr", "span", "table", "thead",
    "tbody", "tr", "th", "td",
}
ALLOWED_ATTRS = {"href", "title", "target", "rel", "class", "colspan", "rowspan"}
TAG_RE = re.compile(r"<(/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>")


def get_json(path: str) -> dict:
    with urllib.request.urlopen(API + path, timeout=20) as response:
        return json.load(response)


def sanitize_html(source: str) -> str:
    """Allowlist de etiquetas y atributos, equivalente a js/core/sanitize.js."""
    def replace_tag(match: re.Match[str]) -> str:
        closing, tag, attrs = match.group(1), match.group(2).lower(), match.group(3)
        if tag not in ALLOWED_TAGS:
            return ""
        if closing:
            return f"</{tag}>"

        kept: list[str] = []
        for attr in re.finditer(r"([a-zA-Z_:][\w:.-]*)\s*=\s*(?:\"([^\"]*)\"|'([^']*)')", attrs):
            name = attr.group(1).lower()
            value = attr.group(2) if attr.group(2) is not None else attr.group(3)
            if name not in ALLOWED_ATTRS or name.startswith("on"):
                continue
            if name == "href":
                if not re.match(r"^(https?://|mailto:|#)", value.strip(), re.I):
                    continue
            kept.append(f'{name}="{html.escape(value, quote=True)}"')

        if 'target="_blank"' in kept or "target='_blank'" in kept:
            kept = [a for a in kept if not a.startswith("rel=")]
            kept.append('rel="noopener noreferrer nofollow"')

        return f"<{tag}{' ' + ' '.join(kept) if kept else ''}>"

    return TAG_RE.sub(replace_tag, source)


def plain_text(source: str) -> str:
    text = re.sub(r"<[^>]+>", " ", source)
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def meta_description(guia: dict, contenido: str) -> str:
    paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", contenido, re.I | re.S)
    candidate = plain_text(paragraphs[0]) if paragraphs else plain_text(contenido)
    sentences = re.split(r"(?<=[.!?])\s+", candidate)
    picked = ""
    for sentence in sentences:
        trial = f"{picked} {sentence}".strip()
        if len(trial) > 135:
            break
        picked = trial
    if not picked:
        picked = candidate[:130].rsplit(" ", 1)[0].rstrip(".,;:")
    return f"{picked.rstrip('.')} · Guía de eLDeSiempre."


def badge_class(nivel: str) -> str:
    """Equivalente a getLevelBadgeClass() de js/core/badges.js."""
    value = (nivel or "").lower()
    if "principiante" in value:
        return "badge-curso"
    if "fácil" in value or "facil" in value:
        return "badge-lab"
    if "medio" in value or "intermedio" in value:
        return "badge-herramienta"
    if "difícil" in value or "dificil" in value:
        return "badge-libro"
    if "experto" in value or "avanzado" in value:
        return "badge-sistema"
    return "badge-default"


def json_ld(data: dict) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2).replace("</", "<\\/")


def e(value: str) -> str:
    return html.escape(str(value), quote=True)


def guide_page(guia: dict, contenido: str, related: list[dict], today: str) -> str:
    slug = guia["slug"]
    titulo = guia["titulo"]
    nivel = guia["nivel"]
    desc = meta_description(guia, contenido)
    url = f"{SITE}/{slug}.html"
    full_title = f"{titulo} | eLDeSiempre"
    related_items = "\n".join(
        f'            <li><a href="{e(item["slug"])}.html">{e(item["titulo"])}</a> '
        f'<span class="badge {badge_class(item["nivel"])}">{e(item["nivel"])}</span></li>'
        for item in related
    )
    ld = json_ld({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITE + "/"},
                    {"@type": "ListItem", "position": 2, "name": "Guías", "item": SITE + "/guias.html"},
                    {"@type": "ListItem", "position": 3, "name": titulo, "item": url},
                ],
            },
            {
                "@type": "TechArticle",
                "@id": url + "#article",
                "headline": titulo,
                "description": desc,
                "inLanguage": "es",
                "isAccessibleForFree": True,
                "dateModified": today,
                "url": url,
                "mainEntityOfPage": url,
                "articleSection": nivel,
                "publisher": {"@id": SITE + "/#organization"},
                "isPartOf": {"@id": SITE + "/#website"},
            },
        ],
    })

    return f"""<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="description" content="{e(desc)}">
    <meta name="robots" content="index, follow">
    <meta property="og:site_name" content="eLDeSiempre">
    <meta property="og:locale" content="es_ES">
    <meta property="og:title" content="{e(full_title)}">
    <meta property="og:description" content="{e(desc)}">
    <meta property="og:image" content="{SITE}/assets/portada.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:url" content="{url}">
    <meta property="og:type" content="article">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@eLDeSiempre_TTV">
    <meta name="twitter:title" content="{e(full_title)}">
    <meta name="twitter:description" content="{e(desc)}">
    <meta name="twitter:image" content="{SITE}/assets/portada.jpg">
    <meta name="theme-color" content="#090909">
    <link rel="canonical" href="{url}">
    <link rel="alternate" hreflang="es" href="{url}">
    <link rel="alternate" hreflang="x-default" href="{url}">
    <script type="application/ld+json">
    {ld}
    </script>
    <title>{e(full_title)}</title>
    <link rel="icon" type="image/png" href="assets/logo.png">
    <link rel="stylesheet" href="styles.css">
    <link rel="manifest" href="manifest.webmanifest">
</head>
<body data-page="guia" data-guia-slug="{e(slug)}">
    <a href="#main-content" class="skip-link">Saltar al contenido principal</a>

    <header id="site-header" class="site-header"></header>
    <div id="site-terminal" class="site-terminal"></div>
    <main id="main-content" class="container page-main">
        <nav class="guide-breadcrumbs" aria-label="Migas de pan">
            <a href="index.html">Inicio</a> <span aria-hidden="true">/</span>
            <a href="guias.html">Guías</a> <span aria-hidden="true">/</span>
            <span aria-current="page">{e(titulo)}</span>
        </nav>

        <article class="guide-article">
            <p class="terminal-eyebrow">root@eldesiempre:/guias# <span>cat {e(slug)}.md</span></p>
            <h1 id="guia-titulo" class="guide-title">{e(titulo)}</h1>
            <span id="guia-nivel" class="badge {badge_class(nivel)}">{e(nivel)}</span>
            <div id="guia-contenido" class="guide-content">{contenido}</div>
        </article>

        <section class="guide-related" aria-labelledby="guide-related-title">
            <h2 id="guide-related-title">Otras guías de ciberseguridad</h2>
            <ul>
{related_items}
            </ul>
            <p><a href="guias.html">Ver el índice completo de guías →</a></p>
        </section>

        <div class="page-actions">
            <a href="guias.html" class="btn-secondary">← Volver a las guías</a>
            <a href="biblioteca.html" class="btn-secondary">Explorar biblioteca</a>
        </div>
    </main>
    <footer id="site-footer" class="site-footer"></footer>
    <div id="site-modals"></div>
    <div id="toast-container" role="status" aria-live="polite"></div>
    <script type="module" src="js/pages/guia.js"></script>
</body>
</html>
"""


def normalize_level(nivel: str) -> str:
    value = (nivel or "").lower()
    if "principiante" in value or "fácil" in value or "facil" in value or "básico" in value or "basico" in value:
        return "principiante"
    if "medio" in value or "intermedio" in value:
        return "intermedio"
    if any(k in value for k in ["difícil", "dificil", "experto", "avanzado"]):
        return "avanzado"
    return "otros"


def index_page(guias: list[dict], today: str) -> str:
    items = "\n".join(
        f"""                <a class="card guia-item" href="{e(g['slug'])}.html" data-nivel="{normalize_level(g['nivel'])}">
                    <span class="badge {badge_class(g['nivel'])} guia-level">{e(g['nivel'])}</span>
                    <h3>{e(g['titulo'])}</h3>
                    <p>Contenido público. Empieza cuando quieras.</p>
                    <span class="guia-cta">Empezar →</span>
                </a>"""
        for g in guias
    )
    ld = json_ld({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITE + "/"},
                    {"@type": "ListItem", "position": 2, "name": "Guías", "item": SITE + "/guias.html"},
                ],
            },
            {
                "@type": "CollectionPage",
                "name": "Guías de ciberseguridad y hacking ético en español",
                "url": SITE + "/guias.html",
                "inLanguage": "es",
                "dateModified": today,
                "isPartOf": {"@id": SITE + "/#website"},
                "mainEntity": {
                    "@type": "ItemList",
                    "name": "Guías de eLDeSiempre",
                    "numberOfItems": len(guias),
                    "itemListElement": [
                        {
                            "@type": "ListItem",
                            "position": i,
                            "name": g["titulo"],
                            "item": f"{SITE}/{g['slug']}.html",
                        }
                        for i, g in enumerate(guias, 1)
                    ],
                },
            },
        ],
    })

    return f"""<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="description" content="Índice de guías de ciberseguridad y hacking ético en español: seguridad digital, cuentas, Linux, redes, desarrollo web, privacidad, incidentes y Python defensivo.">
    <meta name="robots" content="index, follow">
    <meta property="og:site_name" content="eLDeSiempre">
    <meta property="og:locale" content="es_ES">
    <meta property="og:title" content="Guías de ciberseguridad y hacking ético en español | eLDeSiempre">
    <meta property="og:description" content="Guías técnicas paso a paso para aprender ciberseguridad desde las bases, con criterio y en sistemas autorizados.">
    <meta property="og:image" content="{SITE}/assets/portada.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:url" content="{SITE}/guias.html">
    <meta property="og:type" content="website">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@eLDeSiempre_TTV">
    <meta name="twitter:title" content="Guías de ciberseguridad y hacking ético en español">
    <meta name="twitter:description" content="Guías técnicas paso a paso para aprender ciberseguridad desde las bases.">
    <meta name="twitter:image" content="{SITE}/assets/portada.jpg">
    <meta name="theme-color" content="#090909">
    <link rel="canonical" href="{SITE}/guias.html">
    <link rel="alternate" hreflang="es" href="{SITE}/guias.html">
    <link rel="alternate" hreflang="x-default" href="{SITE}/guias.html">
    <script type="application/ld+json">
    {ld}
    </script>
    <title>Guías de ciberseguridad y hacking ético en español — eLDeSiempre</title>
    <link rel="icon" type="image/png" href="assets/logo.png">
    <link rel="stylesheet" href="styles.css">
    <link rel="manifest" href="manifest.webmanifest">
</head>
<body data-page="guias">
    <a href="#main-content" class="skip-link">Saltar al contenido principal</a>

    <header id="site-header" class="site-header"></header>
    <div id="site-terminal" class="site-terminal"></div>
    <main id="main-content" class="container page-main">
        <section class="directory-page-heading" aria-labelledby="guias-title">
            <p class="section-kicker">FORMACIÓN <span>/</span> GUÍAS</p>
            <h1 id="guias-title">Guías de ciberseguridad y hacking ético en español</h1>
            <p>Guías técnicas progresivas para proteger cuentas y dispositivos, administrar sistemas Linux, comprender redes, desarrollar aplicaciones web seguras y responder ante incidentes. Todo el contenido está pensado para aprendizaje y trabajo autorizado.</p>
            <div class="directory-traits">
                <span>Por nivel</span>
                <span>Contenido abierto</span>
                <span>Enfoque defensivo</span>
            </div>
        </section>

        <section class="home-section" id="rutas" aria-labelledby="guide-index-title">
            <div class="section-heading">
                <div>
                    <p class="section-kicker">CONSULTA</p>
                    <h2 id="guide-index-title">Todas las guías</h2>
                </div>
                <a class="section-heading-link" href="rutas.html">Ver rutas formativas <span aria-hidden="true">→</span></a>
            </div>
            <p class="section-intro section-intro--left">Consulta una guía por tema o <a href="rutas.html">elige una ruta formativa</a> para aprender paso a paso.</p>
            <div class="filter-container" role="group" aria-label="Filtrar guías por nivel">
                <button class="btn-secondary active-filter" type="button" data-level="todos" aria-pressed="true">Todos</button>
                <button class="btn-secondary" type="button" data-level="principiante" aria-pressed="false">Principiante</button>
                <button class="btn-secondary" type="button" data-level="intermedio" aria-pressed="false">Intermedio</button>
                <button class="btn-secondary" type="button" data-level="avanzado" aria-pressed="false">Avanzado</button>
            </div>
            <div class="grid-cards" id="lista-guias" aria-live="polite">
{items}
            </div>
        </section>

        <div class="page-actions">
            <a href="rutas.html" class="btn-secondary">Ver rutas de aprendizaje</a>
            <a href="biblioteca.html" class="btn-secondary">Explorar biblioteca</a>
        </div>
    </main>
    <footer id="site-footer" class="site-footer"></footer>
    <div id="site-modals"></div>
    <div id="toast-container" role="status" aria-live="polite"></div>
    <script type="module" src="js/pages/guias.js"></script>
</body>
</html>
"""


def sitemap(guias: list[dict], today: str) -> str:
    static_pages = [
        ("/", "1.0", "daily"),
        ("/guias.html", "0.9", "weekly"),
        ("/rutas.html", "0.9", "weekly"),
        ("/herramientas.html", "0.9", "weekly"),
        ("/biblioteca.html", "0.8", "weekly"),
        ("/contacto.html", "0.5", "monthly"),
    ]
    entries = [(*p, today) for p in static_pages]
    entries += [(f"/{g['slug']}.html", "0.8", "monthly", today) for g in guias]
    body = "\n".join(
        f"    <url>\n        <loc>{SITE}{path}</loc>\n        <lastmod>{date}</lastmod>\n"
        f"        <changefreq>{freq}</changefreq>\n        <priority>{prio}</priority>\n    </url>"
        for path, prio, freq, date in entries
    )
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}\n</urlset>\n'


def main() -> None:
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    index = get_json("/obtener_guias.php")
    if not index.get("success"):
        raise RuntimeError("No se pudo obtener el índice de guías")

    guias = []
    for item in index["data"]:
        if int(item.get("requiere_login", 0)) == 1:
            continue
        detail = get_json(f"/obtener_guia.php?id={urllib.parse.quote(item['slug'])}")
        if not detail.get("success"):
            raise RuntimeError(f"Guía no disponible: {item['slug']}")
        guias.append({**item, "contenido": sanitize_html(detail["data"]["contenido"])})

    for i, guia in enumerate(guias):
        related = [guias[(i + offset) % len(guias)] for offset in (1, 2, 3)]
        (ROOT / f"{guia['slug']}.html").write_text(
            guide_page(guia, guia["contenido"], related, today), encoding="utf-8"
        )

    (ROOT / "guias.html").write_text(index_page(guias, today), encoding="utf-8")
    (ROOT / "sitemap.xml").write_text(sitemap(guias, today), encoding="utf-8")
    print(f"Generadas {len(guias)} guías + guias.html + sitemap.xml ({len(guias) + 6} URLs)")


if __name__ == "__main__":
    main()
