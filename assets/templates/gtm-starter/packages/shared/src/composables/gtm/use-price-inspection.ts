/*
 * @Description: 我品价格巡检数据流（筛选下拉、AI 总结、明细分页与统计、活动、忽略）
 */
import { computed, ref, watch } from 'vue';
import {
  getActivitiesApi,
  getDataSourceApi,
  getInspectionPageApi,
  getInspectionColorOptionsApi,
  getInspectionShopOptionsApi,
  getInspectionSummaryApi,
  getOwnModelOptionsApi,
  ignoreInspectionApi,
} from '../../api/gtm';
import { ALL_VALUE, COLOR_FILTER_CATEGORY, DEFAULT_PAGE_SIZE, SHOW_AI_SUMMARY, SHOW_DATA_SOURCE } from '../../constants/gtm';
import { useGtmStore } from '../../store/modules/gtm';
import { cloneFilter, createInspectionFilter } from '../../utils/gtm-filter';
import type { IActivity, ICategoryNode, IInspectionFilter, IOption } from '../../types/gtm';
import { useAsyncData } from './use-async-data';

export function usePriceInspection() {
  const gtmStore = useGtmStore();
  // 编辑中的筛选条件
  const filter = ref<IInspectionFilter>(createInspectionFilter(ALL_VALUE));
  // 已提交筛选条件
  const submitted = ref<IInspectionFilter>(cloneFilter(filter.value));
  // 页码
  const pageNum = ref(1);
  // 每页条数
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  // 活动列表
  const activities = ref<IActivity[]>([]);
  const summary = useAsyncData(getInspectionSummaryApi);
  const table = useAsyncData(getInspectionPageApi);
  const dataSource = useAsyncData(getDataSourceApi);

  // 型号 / 店铺下拉选项（远程搜索）
  const modelOptions = ref<IOption[]>([]);
  const shopOptions = ref<IOption[]>([]);
  const colorOptions = ref<string[]>([]);
  const modelLoading = ref(false);
  const shopLoading = ref(false);
  // 请求序号：只采用最后一次请求的结果
  let modelSeq = 0;
  let shopSeq = 0;
  // 渠道选项：与每日重点工作同源（master-data/channels），巡检接口按渠道中文名过滤，value 取中文名
  const channelOptions = computed<IOption[]>(() => [
    { label: '全渠道', value: ALL_VALUE },
    ...gtmStore.channelList.map((item) => ({ label: item.label, value: item.label })),
  ]);
  // 品类树：与每日重点工作同源（master-data/categories，品类 → 品类细分）
  const categoryTree = computed<ICategoryNode[]>(() => gtmStore.categoryTree);

  /**
   * 加载颜色候选项（仅冰箱品类需要）
   * @returns {Promise<void>} 完成
   */
  async function loadColors(): Promise<void> {
    if (filter.value.category !== COLOR_FILTER_CATEGORY) {
      colorOptions.value = [];
      return;
    }
    try {
      colorOptions.value = await getInspectionColorOptionsApi({ productGroup: filter.value.category });
    } catch (error) {
      colorOptions.value = [];
    }
  }
  // 品类变化后重新加载型号 / 店铺 / 颜色候选项
  watch(
    () => filter.value.category,
    () => {
      searchModels();
      searchShops();
      loadColors();
    },
  );
  /**
   * 加载筛选下拉（品类树、渠道）与活动下拉
   * @returns {Promise<void>} 完成
   */
  async function loadFilterOptions(): Promise<void> {
    await Promise.all([gtmStore.loadFilterOptions(), loadActivities(), searchModels(), searchShops()]);
  }

  /**
   * 搜索型号下拉（按当前编辑中的品类）
   * @param {string} keyword 关键字
   * @returns {Promise<void>} 完成
   */
  async function searchModels(keyword = ''): Promise<void> {
    const seq = ++modelSeq;
    const { category } = filter.value;
    modelLoading.value = true;
    try {
      const list = await getOwnModelOptionsApi({
        keyword: keyword.trim().slice(0, 50) || undefined,
        categoryName: category === ALL_VALUE ? undefined : category,
      });
      if (seq === modelSeq) {
        modelOptions.value = list;
      }
    } catch (error) {
      if (seq === modelSeq) {
        modelOptions.value = [];
      }
    } finally {
      if (seq === modelSeq) {
        modelLoading.value = false;
      }
    }
  }
  /**
   * 搜索店铺下拉（按当前编辑中的品类）
   * @param {string} keyword 关键字
   * @returns {Promise<void>} 完成
   */
  async function searchShops(keyword = ''): Promise<void> {
    const seq = ++shopSeq;
    const { category } = filter.value;
    shopLoading.value = true;
    try {
      const list = await getInspectionShopOptionsApi({
        keyword: keyword.trim().slice(0, 50) || undefined,
        productGroup: category === ALL_VALUE ? undefined : category,
      });
      if (seq === shopSeq) {
        shopOptions.value = list;
      }
    } catch (error) {
      if (seq === shopSeq) {
        shopOptions.value = [];
      }
    } finally {
      if (seq === shopSeq) {
        shopLoading.value = false;
      }
    }
  }
  /**
   * 加载明细表（含表头统计）
   * @returns {Promise<void>} 完成
   */
  async function loadTable(): Promise<void> {
    await table.run(cloneFilter(submitted.value), pageNum.value, pageSize.value);
  }

  /**
   * 加载活动下拉
   * @returns {Promise<void>} 完成
   */
  async function loadActivities(): Promise<void> {
    activities.value = await getActivitiesApi();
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
    await Promise.all([regenerateSummary(), loadTable(), SHOW_DATA_SOURCE ? dataSource.run('inspection') : Promise.resolve(null)]);
  }

  /**
   * 查询：提交筛选并回到第一页
   * @returns {Promise<void>} 完成
   */
  function query(): Promise<void> {
    submitted.value = cloneFilter(filter.value);
    pageNum.value = 1;
    return loadAll();
  }

  /**
   * 初始化：先加载筛选下拉，再按默认筛选（或跳转携带的筛选项）查询（下拉加载失败不阻塞明细查询）
   * @returns {Promise<void>} 完成
   */
  async function init(): Promise<void> {
    try {
      await loadFilterOptions();
    } catch (error) {
      // 下拉加载失败不阻塞明细查询
    }
    // 从每日重点工作跳转时携带的筛选项（一次性消费）
    filter.value = { ...createInspectionFilter(ALL_VALUE), ...gtmStore.consumePendingInspectionFilter() };
    await query();
  }

  /**
   * 应用外部携带的筛选项（如从每日重点工作跳转）并查询，未携带的字段恢复默认
   * @param {Partial<IInspectionFilter>} patch 筛选项
   * @returns {Promise<void>} 完成
   */
  function applyFilter(patch: Partial<IInspectionFilter>): Promise<void> {
    filter.value = { ...createInspectionFilter(ALL_VALUE), ...patch };
    return query();
  }

  /**
   * 重置筛选
   * @returns {Promise<void>} 完成
   */
  function reset(): Promise<void> {
    filter.value = createInspectionFilter(ALL_VALUE);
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
   * @param {number} size 每页条数
   * @returns {Promise<void>} 完成
   */
  function changePageSize(size: number): Promise<void> {
    pageSize.value = size;
    pageNum.value = 1;
    return loadTable();
  }

  /**
   * 忽略预警；无论成败都重新加载明细与表头统计，保持页面与后端状态一致
   * @param {string} id 预警键
   * @returns {Promise<void>} 完成
   */
  async function ignore(id: string): Promise<void> {
    try {
      await ignoreInspectionApi(id);
    } finally {
      await loadTable();
    }
  }

  return {
    filter,
    submitted,
    pageNum,
    pageSize,
    activities,
    colorOptions,
    modelOptions,
    shopOptions,
    modelLoading,
    shopLoading,
    searchModels,
    searchShops,
    channelOptions,
    categoryTree,
    summary,
    table,
    dataSource,
    init,
    loadAll,
    loadTable,
    loadActivities,
    regenerateSummary,
    query,
    applyFilter,
    reset,
    changePage,
    changePageSize,
    ignore,
  };
}
