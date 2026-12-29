/*
 * @Description: 竞品上新提醒数据流：筛选提交、AI 总结与建议、上新明细分页、数据来源
 */
import { ref } from 'vue';
import { getDataSourceApi, getLaunchListApi, getLaunchSummaryApi } from '../../api/gtm';
import { ALL_VALUE, DEFAULT_PAGE_SIZE, SHOW_AI_SUMMARY, SHOW_DATA_SOURCE } from '../../constants/gtm';
import type { ILaunchFilter } from '../../types/gtm-pages';
import { cloneFilter } from '../../utils/gtm-filter';
import { useAsyncData } from './use-async-data';
/**
 * 默认筛选：账号所属品类、全部细分 / 品牌、全渠道、近 7 日
 * @param {string} category 账号所属品类
 * @returns {ILaunchFilter} 筛选
 */
export function createLaunchFilter(category: string): ILaunchFilter {
  return {
    category: category || ALL_VALUE,
    subCategories: [],
    channels: [],
    brands: [],
    dateRange: '7d',
    customRange: null,
  };
}
export function useLaunch(category: string) {
  const filter = ref<ILaunchFilter>(createLaunchFilter(category));
  const submitted = ref<ILaunchFilter>(cloneFilter(filter.value));
  const pageNum = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const summary = useAsyncData(getLaunchSummaryApi);
  const list = useAsyncData(getLaunchListApi);
  const dataSource = useAsyncData(getDataSourceApi);
  /**
   * 加载明细（按已提交筛选与当前页码）
   * @returns {Promise<void>} 完成
   */
  async function loadList(): Promise<void> {
    await list.run(cloneFilter(submitted.value), pageNum.value, pageSize.value);
  }
  /**
   * 按已提交筛选并行加载全页
   * @returns {Promise<void>} 完成
   */
  async function loadAll(): Promise<void> {
    const current = cloneFilter(submitted.value);
    await Promise.all([
      SHOW_AI_SUMMARY ? summary.run(current) : Promise.resolve(null),
      loadList(),
      SHOW_DATA_SOURCE ? dataSource.run('launch') : Promise.resolve(null),
    ]);
  }
  /**
   * 查询：提交筛选、回到第一页并刷新全页
   * @returns {Promise<void>} 完成
   */
  function query(): Promise<void> {
    submitted.value = cloneFilter(filter.value);
    pageNum.value = 1;
    return loadAll();
  }
  /**
   * 重置为默认筛选并查询
   * @returns {Promise<void>} 完成
   */
  function reset(): Promise<void> {
    filter.value = createLaunchFilter(category);
    return query();
  }
  /**
   * 重新生成 AI 总结
   * @returns {Promise<void>} 完成
   */
  async function regenerateSummary(): Promise<void> {
    await summary.run(cloneFilter(submitted.value));
  }
  /**
   * 翻页
   * @param {number} page 页码
   * @returns {Promise<void>} 完成
   */
  function changePage(page: number): Promise<void> {
    pageNum.value = page;
    return loadList();
  }
  /**
   * 修改每页条数并回到第一页
   * @param {number} size 条数
   * @returns {Promise<void>} 完成
   */
  function changePageSize(size: number): Promise<void> {
    pageSize.value = size;
    pageNum.value = 1;
    return loadList();
  }
  return {
    filter,
    submitted,
    pageNum,
    pageSize,
    summary,
    list,
    dataSource,
    loadAll,
    query,
    reset,
    regenerateSummary,
    changePage,
    changePageSize,
  };
}
