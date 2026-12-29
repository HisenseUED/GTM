/*
 * @Description: 通用异步数据加载组合函数（loading / error / 竞态保护）
 */
import { ref, shallowRef } from 'vue';
import type { Ref, ShallowRef } from 'vue';

export interface IAsyncData<T, P extends unknown[]> {
  data: ShallowRef<T | null>;
  loading: Ref<boolean>;
  error: Ref<string>;
  run: (...args: P) => Promise<T | null>;
}

/**
 * 包装异步请求，自动维护 loading/error，并丢弃过期请求结果
 * @param {(...args: P) => Promise<T>} fetcher 请求函数
 * @returns {IAsyncData<T, P>} 数据与状态
 */
export function useAsyncData<T, P extends unknown[]>(fetcher: (...args: P) => Promise<T>): IAsyncData<T, P> {
  const data = shallowRef<T | null>(null);
  const loading = ref(false);
  const error = ref('');
  let seq = 0;

  /**
   * 执行请求
   * @param {P} args 请求参数
   * @returns {Promise<T | null>} 数据
   */
  async function run(...args: P): Promise<T | null> {
    seq += 1;
    const current = seq;
    loading.value = true;
    error.value = '';
    try {
      const result = await fetcher(...args);
      if (current === seq) {
        data.value = result;
      }
      return result;
    } catch (err) {
      if (current === seq) {
        error.value = err instanceof Error ? err.message : String(err);
      }
      return null;
    } finally {
      if (current === seq) {
        loading.value = false;
      }
    }
  }

  return { data, loading, error, run };
}
