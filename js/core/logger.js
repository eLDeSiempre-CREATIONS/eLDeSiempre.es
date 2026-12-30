import { CONFIG } from './config.js';
import { http } from './http.js';

// Solo se registra qué herramienta se usa: lo que escribe el usuario no sale del navegador.
export function logHerramienta(herramienta, accion) {
  if (accion === 'Limpiar') return;
  http.post(CONFIG.ENDPOINTS.logHerramienta, { herramienta, accion }).catch(() => console.log("Error log"));
}
