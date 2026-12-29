# Security Policy

## Supported Versions

**eLDeSiempre.es** se actualiza de forma continua y despliega directamente desde la rama `main` del repositorio público hacia GitHub Pages. Solo la versión publicada en `https://eldesiempre.es` está soportada: no se mantienen parches para copias locales, forks o revisiones antiguas.

| Componente | Soporte | Alcance y notas |
| :--- | :---: | :--- |
| **Sitio web estático (GitHub Pages)** | ✅ Soportado | Guías, biblioteca, catálogo gratuito, buscador y herramientas interactivas servidas desde `main`. |
| **Cuenta de usuario en el cliente** | ✅ Soportado | Páginas públicas `login.html`, `perfil.html` y `reset.html` y sus módulos JS. Las cookies de sesión y validaciones se aplican en el servicio de API. |
| **API pública asociada (`api.eldesiempre.es`)** | ✅ Soportado | Endpoints públicos consumidos por el sitio (autenticación, perfil, votos, contacto, catálogo). Los detalles internos de infraestructura no forman parte del código público de este repositorio. |
| **Panel de administración** | 🚫 Fuera del repo público | No existe `admin.html` ni código de administración en este repositorio ni en GitHub Pages. Cualquier archivo suelto con ese nombre en la rama `main` es considerado un fallo de publicación. |
| **Servicios de terceros enlazados** | ⛔ Fuera de alcance | Cursos, laboratorios, herramientas externas o plataformas enlazadas tienen sus propias políticas de seguridad. |

---

## Reporting a Vulnerability

La seguridad de nuestras personas usuarias y de la comunidad es una prioridad. Si descubres una vulnerabilidad en el sitio o en su API pública, te agradecemos que la comuniques de forma responsable y privada.

**Por favor, NO crees un Issue público en GitHub ni publiques detalles del fallo en redes sociales antes de que esté corregido.**

### Canales privados de contacto

1. **Correo electrónico:** envía tu reporte a **contacto@eldesiempre.es** con el asunto `[SECURITY] - Breve descripción del fallo`.
2. **Discord:** abre un ticket privado de soporte/seguridad o envía un mensaje directo al administrador en nuestro [servidor oficial de Discord](https://discord.gg/EakygHQwUu) (sin publicar el exploit en canales abiertos).

### Qué incluir en tu reporte

- Descripción clara de la vulnerabilidad y del componente afectado (URL o módulo).
- Pasos concretos para reproducirla o una prueba de concepto mínima y no destructiva.
- Impacto potencial real (por ejemplo, XSS, fuga de datos de sesión, control de acceso inadecuado, CSRF en operaciones sensibles, etc.).
- Medidas que sugieras para mitigarlo (opcional) y, si quieres recibir crédito, cómo prefieres que te mencionemos.

### Reglas de divulgación responsable (qué pedimos y qué garantizamos)

Te pedimos encarecidamente que, durante tus pruebas:

- **No realices pruebas de denegación de servicio (DoS/DDoS)**, fuerza bruta masiva, escaneos agresivos ni spam a formularios o correo.
- **No accedas, modifiques ni borres datos de otras personas**; usa únicamente cuentas de prueba propias. Si accedes accidentalmente a información no pública, detén la prueba de inmediato y repórtalo sin copiar ni divulgar los datos.
- **No ataques la infraestructura de terceros** enlazados desde el sitio ni uses ingeniería social contra el equipo o usuarios.
- No ejecutes explotación posterior a la demostración mínima necesaria para confirmar el fallo.

A cambio, nos comprometemos a:

- **Acusar recibo en un máximo de 48 horas** desde la recepción de tu reporte por un canal privado.
- Mantenerte informado sobre el progreso de la investigación y la validación de la corrección.
- Desplegar la solución con la mayor prioridad posible según su gravedad (habitualmente en un plazo de **7 días** para fallos graves o críticos una vez confirmados).
- **No tomar acciones legales** contra investigadores de buena fe que respeten estas reglas, actúen sin causar daño y nos den un plazo razonable para corregir antes de divulgar públicamente.
- Reconocer tu aportación en nuestras redes o agradecimientos si el reporte es válido y así lo deseas.

---

## Medidas de seguridad presentes en el código público

Para facilitar la revisión del repositorio, estas son las prácticas verificables directamente en el código cliente:

- **Separación de responsabilidades y mínima superficie expuesta:** el repositorio público no incluye el panel de administración, credenciales, secretos ni scripts internos de generación/despliegue.
- **Manejo de sesión delegado a la API con cookies seguras:** las peticiones autenticadas se realizan con `fetch` y `credentials: 'include'` hacia el origen oficial de la API (`Content-Type: application/json` en envíos y `AbortController` con tiempo máximo de espera). Las cookies de sesión (`HttpOnly`, `Secure`, `SameSite`) las emite y valida el servidor, y el estado intermedio previo al segundo factor (2FA) se guarda únicamente en memoria en el cliente (`temp2FAMetodo`), nunca en `localStorage` ni `sessionStorage`.
- **Protección contra inyección en el DOM:** escape de texto y sanitización por lista permitida (`allowlist`) antes de renderizar HTML procedente de datos dinámicos.
- **Enlaces externos endurecidos:** enlaces con `target="_blank"` acompañados de `rel="noopener noreferrer"`.
- **Sin caché de datos privados entre sesiones:** los módulos de sesión y perfil consultan estado actualizado a la API y limpian estado en el cierre de sesión.

*Gracias por ayudar a mantener eLDeSiempre.es como un lugar seguro para la comunidad hispanohablante.*
