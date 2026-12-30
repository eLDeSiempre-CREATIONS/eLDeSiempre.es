import { initPage } from '../core/page.js';
import { initLogin } from '../auth/login.js';
import { comprobarSesion } from '../auth/session.js';

initPage({
  page: 'login',
  onReady: async () => {
    initLogin();
    const usuario = await comprobarSesion();
    if (!usuario) return;
    const aviso = document.createElement('p');
    aviso.className = 'auth-logged';
    aviso.innerHTML = 'Ya has iniciado sesión. <a href="perfil.html">Ir a tu perfil</a> · <a href="rutas.html">Seguir una ruta</a>';
    document.querySelector('#main-content').prepend(aviso);
  },
});
