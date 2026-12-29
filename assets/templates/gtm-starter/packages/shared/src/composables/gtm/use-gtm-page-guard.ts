/*
 * @Description: GTM 页面访问守卫（Web / Mobile 共用）：
 *   - 访问无权限的功能页面（含直接输入地址、默认首页重定向）时，跳到第一个有权限的页面
 *   - 一个功能页面权限都没有时，返回 isDenied 由布局展示无权限提示（新对话 / 历史 / 帮助仍可用）
 */
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useGtmStore } from '../../store/modules/gtm';

export function useGtmPageGuard() {
  const route = useRoute();
  const router = useRouter();
  const gtmStore = useGtmStore();

  // 当前路由是否无权限访问（权限加载完成后才判定）
  const isDenied = computed(() => gtmStore.permissionLoaded && !gtmStore.canAccessRoute(String(route.name || '')));

  watch(
    isDenied,
    (denied) => {
      const [firstPage] = gtmStore.allowedPages;
      if (denied && firstPage) {
        router.replace({ name: firstPage });
      }
    },
    { immediate: true },
  );

  return { isDenied };
}
