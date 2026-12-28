import { initPage } from '../core/page.js';
import { initLibraryRouter } from '../library/router.js';
import { initVotes } from '../library/votes.js';
import { mountFreeLearningExplorer } from '../library/render-free-learning.js';

initPage({
  page: 'biblioteca',
  requireAuth: true,
  onReady: () => {
    initVotes();
    initLibraryRouter();
    mountFreeLearningExplorer(document.getElementById('biblioteca-aprende-gratis'), { mode: 'full' });
  },
});
