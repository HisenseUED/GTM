/*
 * @Description: 竞品价格监控数据流（筛选、型号联动、AI 总结、明细分页）
 */
import { onUnmounted, ref, watch } from 'vue';
import {
  getCompetitorBrandOptionsApi,
  getCompetitorColorOptionsApi,
  getCompetitorModelOptionsApi,
  getCompetitorPageApi,
  getCompetitorSummaryApi,
  getDataSourceApi,
  getOwnModelOptionsApi,
} from '../../api/gtm';
import {
  ALL_COMPETITOR_BRAND_OPTION,
  ALL_VALUE,
  COLOR_FILTER_CATEGORY,
  DEFAULT_PAGE_SIZE,
  SHOW_AI_SUMMARY,
  SHOW_DATA_SOURCE,
} from '../../constants/gtm';
import { cloneFilter, createCompetitorFilter } from '../../utils/gtm-filter';
import type { ICompetitorFilter, IOption } from '../../types/gtm';
import { useAsyncData } from './use-async-data';

// 型号搜索防抖（毫秒）
const MODEL_SEARCH_DELAY = 300;
// 型号关键字最大长度（后端限制 50 字符）
const MODEL_KEYWORD_MAX = 50;

/**
 * 规范化型号关键字：去首尾空格并截断，空串返回 undefined（不传该条件）
 * @param {string} keyword 关键字
 * @returns {string | undefined} 关键字
 */
function normalizeKeyword(keyword: string): string | undefined {
  const value = keyword.trim().slice(0, MODEL_KEYWORD_MAX);
  return value || undefined;
}

export function useCompetitorMonitor(category: string) {
  // 编辑中的筛选条件
  const filter = ref<ICompetitorFilter>(createCompetitorFilter(category));
  // 已提交筛选条件
  const submitted = ref<ICompetitorFilter>(cloneFilter(filter.value));
  // 页码
  const pageNum = ref(1);
  // 每页条数
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  // 我品型号选项
  const ownModelOptions = ref<IOption[]>([]);
  // 竞品型号选项
  const competitorModelOptions = ref<IOption[]>([]);
  // 颜色选项（仅冰箱品类，来自接口）
  const colorOptions = ref<string[]>([]);
  // 竞对品牌选项（「全部竞对品牌」固定在第一个）
  const brandOptions = ref<IOption[]>([ALL_COMPETITOR_BRAND_OPTION]);
  const summary = useAsyncData(getCompetitorSummaryApi);
  const table = useAsyncData(getCompetitorPageApi);
  const dataSource = useAsyncData(getDataSourceApi);
  // 型号下拉搜索中
  const ownModelLoading = ref(false);
  const competitorModelLoading = ref(false);
  // 搜索防抖计时器与请求序号（只采用最后一次请求的结果，避免慢请求覆盖新结果）
  let ownTimer: ReturnType<typeof setTimeout> | null = null;
  let competitorTimer: ReturnType<typeof setTimeout> | null = null;
  let ownSeq = 0;
  let competitorSeq = 0;
  let brandSeq = 0;

  /**
   * 加载竞对品牌选项（按当前品类、渠道）；已选品牌不在新列表中时回到「全部」
   * @returns {Promise<void>} 完成
   */
  async function loadBrands(): Promise<void> {
    const seq = ++brandSeq;
    const { category: value, channel } = filter.value;
    let list: IOption[] = [];
    try {
      list = await getCompetitorBrandOptionsApi({
        categoryName: value === ALL_VALUE ? undefined : value,
        channel: channel === ALL_VALUE ? undefined : channel,
      });
    } catch (error) {
      list = [];
    }
    if (seq !== brandSeq) {
      return;
    }
    brandOptions.value = [ALL_COMPETITOR_BRAND_OPTION, ...list];
    // 已选品牌不在新列表中的去掉
    const kept = filter.value.competitorBrands.filter((brand) => list.some((item) => item.value === brand));
    if (kept.length !== filter.value.competitorBrands.length) {
      filter.value.competitorBrands = kept;
    }
  }

  /**
   * 加载我品型号选项（不传关键字时后端返回默认前若干条）
   * @param {string} keyword 型号关键字
   * @returns {Promise<void>} 完成
   */
  async function loadOwnModels(keyword = ''): Promise<void> {
    const seq = ++ownSeq;
    const { category: value } = filter.value;
    ownModelLoading.value = true;
    try {
      const list = await getOwnModelOptionsApi({
        keyword: normalizeKeyword(keyword),
        categoryName: value === ALL_VALUE ? undefined : value,
      });
      if (seq === ownSeq) {
        ownModelOptions.value = list;
      }
    } catch (error) {
      if (seq === ownSeq) {
        ownModelOptions.value = [];
      }
    } finally {
      if (seq === ownSeq) {
        ownModelLoading.value = false;
      }
    }
  }

  /**
   * 加载竞品型号选项（关键字、品类、品牌、渠道都未传时后端返回空，需输入关键字搜索）
   * @param {string} keyword 型号关键字
   * @returns {Promise<void>} 完成
   */
  async function loadCompetitorModels(keyword = ''): Promise<void> {
    const seq = ++competitorSeq;
    const { category: value, competitorBrands, channel } = filter.value;
    competitorModelLoading.value = true;
    try {
      const list = await getCompetitorModelOptionsApi({
        keyword: normalizeKeyword(keyword),
        categoryName: value === ALL_VALUE ? undefined : value,
        competitorBrands: competitorBrands.length ? [...competitorBrands] : undefined,
        channel: channel === ALL_VALUE ? undefined : channel,
      });
      if (seq === competitorSeq) {
        competitorModelOptions.value = list;
      }
    } catch (error) {
      if (seq === competitorSeq) {
        competitorModelOptions.value = [];
      }
    } finally {
      if (seq === competitorSeq) {
        competitorModelLoading.value = false;
      }
    }
  }

  /**
   * 搜索我品型号（输入防抖）
   * @param {string} keyword 型号关键字
   */
  function searchOwnModels(keyword: string): void {
    if (ownTimer) {
      clearTimeout(ownTimer);
    }
    ownTimer = setTimeout(() => loadOwnModels(keyword), MODEL_SEARCH_DELAY);
  }

  /**
   * 搜索竞品型号（输入防抖）
   * @param {string} keyword 型号关键字
   */
  function searchCompetitorModels(keyword: string): void {
    if (competitorTimer) {
      clearTimeout(competitorTimer);
    }
    competitorTimer = setTimeout(() => loadCompetitorModels(keyword), MODEL_SEARCH_DELAY);
  }

  // 品类变化：冰箱品类加载颜色候选项，其余清空
  watch(
    () => filter.value.category,
    async (value) => {
      if (value !== COLOR_FILTER_CATEGORY) {
        colorOptions.value = [];
        return;
      }
      try {
        colorOptions.value = await getCompetitorColorOptionsApi({ categoryName: value });
      } catch (error) {
        colorOptions.value = [];
      }
    },
    { immediate: true },
  );
  // 品类变化：重新加载我品型号（已选我品型号由筛选区在切换品类时清空）
  watch(
    () => filter.value.category,
    () => loadOwnModels(),
    { immediate: true },
  );
  // 品类 / 渠道变化：重新加载竞对品牌（进入页面时加载一次）
  watch(
    () => [filter.value.category, filter.value.channel] as const,
    () => loadBrands(),
    { immediate: true },
  );
  // 品类 / 品牌 / 渠道变化：重新加载竞品型号；切换品牌时清空已选竞品型号（不同品牌型号不兼容）
  watch(
    () => [filter.value.category, filter.value.competitorBrands.join('|'), filter.value.channel] as const,
    (value, oldValue) => {
      // 竞对品牌变化：只保留仍属于所选品牌的竞品型号（品牌清空时全部保留）
      if (oldValue && value[1] !== oldValue[1] && filter.value.competitorBrands.length) {
        filter.value.competitorModels = [];
      }
      loadCompetitorModels();
    },
    { immediate: true },
  );
  onUnmounted(() => {
    if (ownTimer) {
      clearTimeout(ownTimer);
    }
    if (competitorTimer) {
      clearTimeout(competitorTimer);
    }
  });
  /**
   * 加载明细
   * @returns {Promise<void>} 完成
   */
  async function loadTable(): Promise<void> {
    await table.run(cloneFilter(submitted.value), pageNum.value, pageSize.value);
  }
  /**
   * 重新生成 AI 总结
   * @returns {Promise<void>} 完成
   */
  async function regenerateSummary(): Promise<void> {
    // AI 总结本期不做：隐藏期间不请求接口
    if (!SHOW_AI_SUMMARY) {
      return;
    }
    await summary.run(cloneFilter(submitted.value));
  }
  /**
   * 加载全页
   * @returns {Promise<void>} 完成
   */
  async function loadAll(): Promise<void> {
    await Promise.all([regenerateSummary(), loadTable(), SHOW_DATA_SOURCE ? dataSource.run('competitor') : Promise.resolve(null)]);
  }
  /**
   * 查询
   * @returns {Promise<void>} 完成
   */
  function query(): Promise<void> {
    submitted.value = cloneFilter(filter.value);
    pageNum.value = 1;
    return loadAll();
  }
  /**
   * 重置
   * @returns {Promise<void>} 完成
   */
  function reset(): Promise<void> {
    filter.value = createCompetitorFilter(category);
    return query();
  }
  /**
   * 切换页码
   * @param {number} page 页码
   * @returns {Promise<void>} 完成
   */
  function changePage(page: number): Promise<void> {
    pageNum.value = page;
    return loadTable();
  }
  /**
   * 切换每页条数
   * @param {number} size 条数
   * @returns {Promise<void>} 完成
   */
  function changePageSize(size: number): Promise<void> {
    pageSize.value = size;
    pageNum.value = 1;
    return loadTable();
  }
  return {
    filter,
    submitted,
    pageNum,
    pageSize,
    ownModelOptions,
    colorOptions,
    competitorModelOptions,
    brandOptions,
    ownModelLoading,
    competitorModelLoading,
    searchOwnModels,
    searchCompetitorModels,
    summary,
    table,
    dataSource,
    loadAll,
    query,
    reset,
    regenerateSummary,
    changePage,
    changePageSize,
  };
}
