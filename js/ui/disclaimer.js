import { CONFIG } from '../core/config.js';
import { $ } from '../core/dom.js';
import { abrirModal, syncBodyLock } from '../core/modal.js';

export function comprobarDisclaimer() {
  const modal = $('#disclaimer-modal');
  if (!modal) return;

  if (localStorage.getItem(CONFIG.STORAGE_KEYS.disclaimer) === 'true') {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  } else {
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }
}

export function aceptarDisclaimer() {
  const modal = $('#disclaimer-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }
  localStorage.setItem(CONFIG.STORAGE_KEYS.disclaimer, 'true');
  syncBodyLock();
}

export function mostrarAvisoLegal(e) {
  if (e) e.preventDefault();
  abrirModal('modal-legal');
}

export function initDisclaimer() {
  window.aceptarDisclaimer = aceptarDisclaimer;
  window.mostrarAvisoLegal = mostrarAvisoLegal;

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target.closest('[data-action]') : null;
    if (!target) return;
    const action = target.getAttribute('data-action');
    if (action === 'aceptar-disclaimer') {
      e.preventDefault();
      aceptarDisclaimer();
    }
  });

  comprobarDisclaimer();
}
