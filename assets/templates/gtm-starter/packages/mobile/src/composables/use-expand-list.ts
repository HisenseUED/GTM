/*
 * @Description: 列表“展开更多 / 收起”逻辑：默认展示 3 条，每次展开追加 5 条，全部展示后可收起
 */
import { computed, ref, toValue } from 'vue';
import type { MaybeRefOrGetter } from 'vue';

// 默认展示条数
const INITIAL_SIZE = 3;

// 每次展开追加条数
const EXPAND_STEP = 5;

/**
 * 展开更多列表
 * @param {MaybeRefOrGetter<T[]>} source 完整列表
 * @returns 可见列表与展开 / 收起状态
 */
export function useExpandList<T>(source: MaybeRefOrGetter<T[]>) {
  // 当前展示条数
  const count = ref(INITIAL_SIZE);

  // 可见列表
  const visibleList = computed(() => toValue(source).slice(0, count.value));

  // 是否还有更多
  const hasMore = computed(() => toValue(source).length > count.value);

  // 是否已全部展开（且超过默认条数）
  const canCollapse = computed(() => !hasMore.value && toValue(source).length > INITIAL_SIZE);

  /**
   * 展开更多
   */
  function expand() {
    count.value += EXPAND_STEP;
  }

  /**
   * 收起，恢复默认条数
   */
  function collapse() {
    count.value = INITIAL_SIZE;
  }

  return { visibleList, hasMore, canCollapse, expand, collapse };
}
