import { initPage } from '../core/page.js';
import { initLibraryRouter } from '../library/router.js';
import { initVotes } from '../library/votes.js';
import { mountFreeLearningExplorer } from '../library/render-free-learning.js';

initPage({
  page: 'biblioteca',
  onReady: () => {
    initVotes();
    initLibraryRouter();
    const catalog = document.getElementById('biblioteca-aprende-gratis');
    const params = new URLSearchParams(window.location.search);
    // Dentro de un directorio el catálogo completo solo alarga la página.
    if (params.has('tipo') || params.has('cat')) catalog.hidden = true;
    else mountFreeLearningExplorer(catalog, { mode: 'full' });
  },
});
