import { CONFIG } from './config.js';

let matomoInitialization;

export function initMatomo() {
  const consent = localStorage.getItem(CONFIG.STORAGE_KEYS.matomoConsent)
    ?? localStorage.getItem(CONFIG.STORAGE_KEYS.cookies);
  if (consent !== 'true') return Promise.resolve();

  if (!matomoInitialization) {
    matomoInitialization = loadMatomo().catch((error) => {
      matomoInitialization = null;
      throw error;
    });
  }

  return matomoInitialization.then(() => {
    window._paq.push(['rememberConsentGiven']);
    window._paq.push(['setCookieConsentGiven']);
    window._paq.push(['trackPageView']);
  });
}

async function loadMatomo() {
  const response = await fetch(CONFIG.PUBLIC_CONFIG_URL, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`No se pudo cargar la configuración de Matomo (HTTP ${response.status}).`);
  }

  const config = await response.json();
  const matomoUrl = config?.matomo?.url;
  const siteId = config?.matomo?.siteId;
  const parsedUrl = typeof matomoUrl === 'string' ? new URL(matomoUrl) : null;
  if (
    config?.success !== true
    || !parsedUrl
    || parsedUrl.protocol !== 'https:'
    || !/^\d+$/.test(String(siteId))
  ) {
    throw new Error('La configuración pública de Matomo no es válida.');
  }

  window._paq = window._paq || [];
  window._paq.push(['setCookieDomain', '*.eldesiempre.es']);
  window._paq.push(['setDomains', ['*.eldesiempre.es']]);
  window._paq.push(['setTrackerUrl', new URL('matomo.php', parsedUrl).href]);
  window._paq.push(['setSiteId', String(siteId)]);
  window._paq.push(['enableLinkTracking']);

  if (!document.querySelector('script[data-matomo]')) {
    const script = document.createElement('script');
    script.async = true;
    script.dataset.matomo = 'true';
    script.src = new URL('matomo.js', parsedUrl).href;
    document.head.appendChild(script);
  }
}
