import type { Router } from 'vue-router';
import { useShowLoading, useHideLoading } from '@/hooks/useLoading';

export function setupPageGuard(router: Router) {
  router.beforeEach((to, from, next) => {
    // Show loading
    const loadingEl = useShowLoading();
    const isSidebarNavigation = from.name !== undefined;
    if (isSidebarNavigation) {
      const layoutDom = document.getElementsByClassName('n-layout-content');
      if (layoutDom && layoutDom.length) {
        layoutDom[0].appendChild(loadingEl);
      }
    } else {
      document.body.appendChild(loadingEl);
    }
    next();
  });

  router.afterEach(() => {
    // Hide loading after a short delay
    setTimeout(() => {
      const loadingEl = document.getElementById('route-loading');
      if (loadingEl) {
        loadingEl.remove();
      }
    }, 300);
  });
  router.onError(() => {
    // Hide loading after a short delay
    setTimeout(() => {
      useHideLoading();
    }, 300);
  });
}