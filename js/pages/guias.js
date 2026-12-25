import { initPage } from '../core/page.js';
import { initGuideFilters } from '../library/render-guides.js';

initPage({
  page: 'guias',
  onReady: () => {
    initGuideFilters();
  },
});
