# eLDeSiempre.es 🛡️

**Donde la seguridad y el conocimiento se encuentran.**

[eLDeSiempre.es](https://eldesiempre.es) es un directorio y centro de recursos técnico en español sobre ciberseguridad, cultura hacker, software libre, sistemas, redes y desarrollo seguro. Reúne guías propias, recursos gratuitos verificados, herramientas interactivas en el navegador y rutas de aprendizaje en una interfaz ligera y rápida.

> Este repositorio contiene únicamente el **sitio web público estático** publicado en GitHub Pages. La administración interna y el panel de gestión **no** forman parte del código ni de las páginas servidas públicamente aquí.

---

## 🚀 Qué encontrarás en el sitio

- **Guías técnicas de seguridad (`guias.html` y páginas `<slug>.html`):**
  - HTML semántico indexable, canonical propio, datos estructurados JSON-LD (`TechArticle`, `CollectionPage` y migas de pan), y entrada en `sitemap.xml`.
  - Relacionadas por afinidad temática real y bloque de **cursos y recursos gratuitos recomendados según el tema de la guía**.
- **Catálogo de recursos gratuitos (`js/data/free-learning.js`):**
  - **105 recursos oficiales** (cursos, laboratorios prácticos y herramientas) con **etiquetas honestas** de coste: `100 % gratis`, `Gratis con cuenta` y `Nivel gratuito`.
  - URLs oficiales de cada proveedor, clasificadas por categoría de seguridad/aprendizaje y sin promocionar cursos de pago como gratuitos.
- **Biblioteca de recursos (`biblioteca.html`):** recursos, herramientas y referencias CVE organizados por categorías, con votos de la comunidad.
- **Rutas de aprendizaje (`rutas.html`):** itinerarios secuenciales para avanzar paso a paso.
- **Laboratorio de herramientas (`herramientas.html`):** 27 utilidades interactivas organizadas en 7 categorías (OSINT, redes, criptografía, desarrollo, análisis, etc.), ejecutadas en el cliente.
- **Buscador global (`Ctrl+K` o `Cmd+K`):** búsqueda rápida de guías, recursos y herramientas sin recargar la página.
- **Navegación tipo terminal:** migas de pan con estética de consola Linux y comando contextual según la página.
- **Cuenta de usuario opcional (`login.html`, `perfil.html`, `reset.html`):** registro e inicio de sesión con verificación por correo y opción de segundo factor (2FA por email o aplicación TOTP), edición de perfil y progreso. Las guías, el catálogo, el buscador y las herramientas son de acceso libre y público.
- **Diseño adaptable:** temas **oscuro y claro** con preferencia guardada, identidad en negro y dorado, fuente **Hack Nerd Font** alojada en el propio sitio (con su licencia en `assets/fonts/`), diseño responsive y `manifest.webmanifest`.

---

## 🛠️ Estructura y arquitectura

Sitio estático construido con **HTML5, CSS3 y JavaScript nativo (módulos ES6)** sin frameworks ni paso de compilación. Se despliega automáticamente en **GitHub Pages** al hacer push a la rama `main` (con `.nojekyll` activo para servir todos los assets estáticos directamente).

```text
index.html                 Portada
guias.html                 Índice de guías (tarjetas + JSON-LD CollectionPage)
<slug>.html                Páginas individuales de guía (canonical propio)
herramientas.html          Laboratorio de herramientas interactivas
biblioteca.html            Directorio de recursos y herramientas
rutas.html                 Rutas de aprendizaje
contacto.html              Formulario de contacto
login.html / perfil.html / reset.html   Gestión básica de cuenta de usuario
guia.html                  Compatibilidad de enlaces antiguos por parámetro
partials/                  Fragmentos HTML compartidos (modales de herramientas)
js/                        Módulos ES6: datos, biblioteca, herramientas, layout, auth y perfil
assets/                    Fuentes, licencias y recursos gráficos
styles.css                 Estilos globales y temas oscuro/claro
sitemap.xml / robots.txt   Indexación y directivas para rastreadores
```

### Integración con servicios externos

Las páginas estáticas funcionan de forma autónoma. Las funciones dinámicas (inicio de sesión, perfil, votos, contacto y consulta de catálogo adicional) realizan llamadas `fetch` a la API pública del proyecto bajo el dominio oficial, enviando cookies de sesión seguras solo a dicho origen.

### Buenas prácticas del código público

- Módulos ES6 con separación por responsabilidad (`core/`, `data/`, `library/`, `tools/`, `ui/`, `auth/`, `profile/`, `pages/`).
- Sanitización y escape de contenido dinámico antes de insertarlo en el DOM (`js/core/sanitize.js` y helpers de `js/core/dom.js`).
- Enlaces externos en nueva pestaña con `rel="noopener noreferrer"` y URLs oficiales verificadas.
- Sin credenciales, tokens privados, paneles internos ni rutas de servidor en los archivos del repositorio.

---

## 🔒 Seguridad

Si encuentras una vulnerabilidad, por favor **no abras una incidencia pública** en GitHub. Consulta nuestra [Política de Seguridad](SECURITY.md) para conocer los canales privados de reporte, el alcance y los tiempos de respuesta.

---

## 💰 Apoya el proyecto

eLDeSiempre.es es un proyecto sin ánimo de lucro. Si te resulta útil y quieres ayudar a mantener el dominio, el hosting y el desarrollo continuo:

- **PayPal:** [Donar con PayPal](https://www.paypal.biz/ldesiem)
- **Bitcoin (BTC):** `bc1qncwax6ehsrhhphgsvdypy0nhpa2848mjkth320`
- **Ethereum (ETH):** `0x671233AE15A16ff6424e831504CB6C749345B08D`
- **Solana (SOL):** `7iVeci47L9mLKouKEQB9siiSdG3QCESDrPnQgrD7xMx`

---

## 🔗 Enlaces oficiales

- **Sitio web:** [https://eldesiempre.es](https://eldesiempre.es)
- **Discord:** [Únete a la comunidad](https://discord.gg/EakygHQwUu)
- **Twitter / X:** [@eLDeSiempre_TTV](https://x.com/eLDeSiempre_TTV)
- **Twitch:** [eldesiempre](https://www.twitch.tv/eldesiempre)
- **YouTube:** [eLDeSiempreOfficial](https://www.youtube.com/@eLDeSiempreOfficial)
- **Instagram:** [@__eldesiempre__](https://www.instagram.com/__eldesiempre__/)
- **TikTok:** [@eldesiempre_ttv](https://www.tiktok.com/@eldesiempre_ttv)

---

*Hecho con 🖤, mucho ☕ y código por eLDeSiempre.*
