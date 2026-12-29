/*
 * @Description: 推荐问题「换一换」：从问题池中按顺序每次取 3 个，到末尾后循环
 */
import { computed, ref } from 'vue';
import type { Ref } from 'vue';

/** 每批展示的问题数 */
export const RECOMMEND_PAGE_SIZE = 3;

/**
 * 推荐问题轮换
 * @param {Ref<string[]>} pool 问题池
 * @returns {object} 当前一批问题与换一换方法
 */
export function useRecommendQuestions(pool: Ref<string[]>) {
  // 当前批次起点
  const offset = ref(0);
  // 当前展示的问题（不足一批时全部展示，末尾不足时从头补齐）
  const questions = computed(() => {
    const list = pool.value;
    if (list.length <= RECOMMEND_PAGE_SIZE) {
      return list;
    }
    return Array.from({ length: RECOMMEND_PAGE_SIZE }, (_, index) => list[(offset.value + index) % list.length]);
  });
  // 是否可换一换
  const canRefresh = computed(() => pool.value.length > RECOMMEND_PAGE_SIZE);
  /**
   * 换一批
   */
  function refresh(): void {
    offset.value = (offset.value + RECOMMEND_PAGE_SIZE) % Math.max(pool.value.length, 1);
  }
  return { questions, canRefresh, refresh };
}
