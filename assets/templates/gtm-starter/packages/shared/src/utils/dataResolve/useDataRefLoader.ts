/**
 * <data-ref> 图表数据加载 composable
 *
 * 管理 <data-ref> 标签的解析、API 请求和缓存。
 * 置于 shared 包，Web 与移动端复用。
 *
 * 核心逻辑：
 * 1. segments computed 直接从 messageContent.value 解析（无中间层，响应式即时）
 * 2. 请求不再由 composable 自动发起，改为调用方在图表进入视口时调用 loadDataRef(id)
 * 3. 不完整段（流式截断）在 computed 中直接跳过，等 messageContent 更新后自动重新解析
 *
 * 为什么请求要按需触发：
 * 历史会话一次可加载几十条问答、几十个图表。若在 setup 阶段就对所有 data-ref 发请求，
 * 会瞬间打满浏览器同域并发（上限 6），排成多波串行等待，首屏被拖到秒级。
 * 加载历史后视口停在底部，实际只需要最后一两个图表，其余等用户滚到再取。
 */

import { computed, reactive, type ComputedRef, type Ref } from 'vue';
import type { ContentSegment, DataRefState } from '@chatbi/shared/types/dataRef';
import { parseDataRefSegments } from '@chatbi/shared/utils/dataResolve/parseDataRefSegments';
import { extractCosmicBiPayload } from '@chatbi/shared/utils/dataResolve/extractCosmicBiPayload';
import axios from '@chatbi/shared/lib/api.request';

/**
 * 模块级共享状态：id → 加载状态
 *
 * 提到模块级的原因：同一个图表 id 可能出现在多条消息里，状态挂在组件实例上会各自请求一遍；
 * 会话切走再切回也会全部重新拉取。共享后同 id 只请求一次，切回来直接命中缓存。
 *
 * 用 reactive(Map) 而非 ref(Map)：reactive 的集合能追踪到 .get(id) 粒度，
 * 只有真正依赖该 id 的 computed 会重算。若沿用「整体替换 Map」的写法，
 * 任一图表加载完都会让所有消息的 segments 重算，N 个图表就是 O(N²)。
 */
const dataRefStateMap = reactive(new Map<string, DataRefState>());

/** 在途 / 已完成的请求去重表：id → Promise */
const dataRefRequestMap = new Map<string, Promise<string>>();

/**
 * 缓存条目上限，超出后按插入顺序淘汰最早的。
 * 避免长时间使用、反复切换会话导致缓存无界增长。
 */
const DATA_REF_CACHE_LIMIT = 200;

/** 按插入顺序淘汰最早的缓存条目 */
function evictIfNeeded(): void {
  while (dataRefRequestMap.size > DATA_REF_CACHE_LIMIT) {
    const oldestKey = dataRefRequestMap.keys().next().value;
    if (oldestKey === undefined) break;
    dataRefRequestMap.delete(oldestKey);
    dataRefStateMap.delete(oldestKey);
  }
}

/**
 * 按 id 拉取图表数据，同 id 并发/重复调用会复用同一个 Promise。
 *
 * 这里不做 AbortController 中断：缓存是跨组件共享的，
 * 某条消息卸载时中断请求会把其他仍在等待同一 id 的消息一起打断；
 * 且请求结果本身值得留在缓存里供下次命中，中断是负收益。
 *
 * @param id - data-ref 标签上的图表数据 ID
 */
export function loadDataRef(id: string): Promise<string> {
  const cached = dataRefRequestMap.get(id);
  if (cached) return cached;

  dataRefStateMap.set(id, { status: 'loading' });

  const promise = axios
    .request({
      url: `/chat-bi/ai/dataToChart/${id}`,
      method: 'get',
    })
    .then((res: unknown) => {
      // API 直接返回字符串 "<cosmic-bi>...</cosmic-bi>"
      // axios 拦截器会将 res.data 返回，如果后端返回的是字符串则 res 就是字符串
      const rawData = typeof res === 'string' ? res : (res as { data?: unknown }).data;
      const rawStr = typeof rawData === 'string' ? rawData : String(rawData ?? '');

      const jsonString = extractCosmicBiPayload(rawStr);
      dataRefStateMap.set(id, { status: 'success', data: jsonString });
      return jsonString;
    })
    .catch((err: Error) => {
      // 请求被取消（会话切换等场景）不置 error 状态
      const msg = (err.message || '').toLowerCase();
      const name = (err.name || '').toLowerCase();
      if (name === 'aborterror' || name === 'cancelederror' || msg.includes('cancel') || msg.includes('abort')) {
        dataRefRequestMap.delete(id);
        return '';
      }
      dataRefStateMap.set(id, { status: 'error', message: err.message || '图表加载失败' });
      // 失败不保留 Promise，允许用户再次进入视口时重试
      dataRefRequestMap.delete(id);
      return '';
    });

  dataRefRequestMap.set(id, promise);
  evictIfNeeded();
  return promise;
}

/**
 * useDataRefLoader composable
 *
 * @param messageContent - 消息 markdown 内容（流式更新的 Ref）
 * @returns segments 解析后的分段数组；load 按 id 触发图表数据请求
 */
export function useDataRefLoader(
  messageContent: Ref<string>,
): {
  segments: ComputedRef<ContentSegment[]>;
  /** 按 id 拉取图表数据，返回 Promise 便于调用方串行编排挂载节奏 */
  load: (id: string) => Promise<string>;
} {
  /**
   * segments computed 直接从 messageContent.value 解析
   *
   * 响应式链路：props.message → messageContent → segments（无中间层）
   * key 策略：text 段用位置索引（text-0, text-1...），chart 段用 chart-{id}
   * 避免 content 变化导致 key 变化，从而避免组件销毁重建
   */
  const segments: ComputedRef<ContentSegment[]> = computed(() => {
    const content = messageContent.value;
    if (!content) return [];

    const rawSegments = parseDataRefSegments(content);
    const result: ContentSegment[] = [];
    let textIndex = 0;

    for (const seg of rawSegments) {
      if (seg.type === 'text') {
        // 跳过不完整段（流式截断的 <data-ref>），等 messageContent 更新后自动重新解析
        if (seg.isIncomplete) continue;

        // key 使用位置索引，不含 content hash，避免 content 变化导致组件销毁重建
        result.push({
          type: 'text',
          key: `text-${textIndex}`,
          content: seg.content,
        });
        textIndex++;
      } else if (seg.type === 'data-ref' && seg.match) {
        const { id, title } = seg.match;
        const state = dataRefStateMap.get(id) ?? { status: 'loading' as const };
        result.push({
          type: 'chart',
          key: `chart-${id}`,
          id,
          title,
          state,
        });
      }
    }

    return result;
  });

  return { segments, load: loadDataRef };
}
