/*
 * @Description: 每日重点工作数据流（筛选提交、模块并行加载、刷新保留筛选）
 */
import { ref } from 'vue';
import {
  getCompetitorAdjustsApi,
  getCoreMetricsApi,
  getDailySummaryApi,
  getDataSourceApi,
  getKeyProductsApi,
  getNewProductsApi,
  getPriceWarningsApi,
  getViolationOverviewApi,
  ignoreWarningApi,
} from '../../api/gtm';
import { SHOW_AI_SUMMARY, SHOW_DATA_SOURCE, SHOW_KEY_PRODUCTS, SHOW_NEW_PRODUCTS } from '../../constants/gtm';
import { cloneFilter, createDailyFilter } from '../../utils/gtm-filter';
import type { IDailyFilter } from '../../types/gtm';
import { useAsyncData } from './use-async-data';

export function useDailyWork(category: string) {
  // 编辑中的筛选条件
  const filter = ref<IDailyFilter>(createDailyFilter(category));
  // 已提交的筛选条件（刷新时复用）
  const submitted = ref<IDailyFilter>(cloneFilter(filter.value));

  const summary = useAsyncData(getDailySummaryApi);
  const metrics = useAsyncData(getCoreMetricsApi);
  const overview = useAsyncData(getViolationOverviewApi);
  const keyProducts = useAsyncData(getKeyProductsApi);
  const warnings = useAsyncData(getPriceWarningsApi);
  const adjusts = useAsyncData(getCompetitorAdjustsApi);
  const newProducts = useAsyncData(getNewProductsApi);
  const dataSource = useAsyncData(getDataSourceApi);

  /**
   * 按已提交筛选并行加载全部模块
   * @returns {Promise<void>} 完成
   */
  async function loadAll(): Promise<void> {
    const current = cloneFilter(submitted.value);
    await Promise.all([
      SHOW_AI_SUMMARY ? summary.run(current) : Promise.resolve(null),
      metrics.run(current),
      overview.run(current),
      SHOW_KEY_PRODUCTS ? keyProducts.run(current) : Promise.resolve(null),
      warnings.run(current),
      adjusts.run(current),
      SHOW_NEW_PRODUCTS ? newProducts.run(current) : Promise.resolve(null),
      SHOW_DATA_SOURCE ? dataSource.run('daily') : Promise.resolve(null),
    ]);
  }

  /**
   * 查询：提交筛选条件并刷新全页
   * @returns {Promise<void>} 完成
   */
  function query(): Promise<void> {
    submitted.value = cloneFilter(filter.value);
    return loadAll();
  }

  /**
   * 重置为账号默认筛选并查询
   * @returns {Promise<void>} 完成
   */
  function reset(): Promise<void> {
    filter.value = createDailyFilter(category);
    return query();
  }

  /**
   * 忽略预警后刷新预警模块
   * @param {string} id 预警 ID
   * @returns {Promise<void>} 完成
   */
  async function ignoreWarning(id: string): Promise<void> {
    await ignoreWarningApi(id);
    await warnings.run(cloneFilter(submitted.value));
  }

  /**
   * 仅刷新重点产品模块（调整重点产品型号后使用）
   * @returns {Promise<void>} 完成
   */
  async function reloadKeyProducts(): Promise<void> {
    await keyProducts.run(cloneFilter(submitted.value));
  }

  /**
   * 仅刷新预警模块
   * @returns {Promise<void>} 完成
   */
  async function reloadWarnings(): Promise<void> {
    await warnings.run(cloneFilter(submitted.value));
  }

  return {
    filter,
    submitted,
    summary,
    metrics,
    overview,
    keyProducts,
    warnings,
    adjusts,
    newProducts,
    dataSource,
    loadAll,
    query,
    reset,
    ignoreWarning,
    reloadWarnings,
    reloadKeyProducts,
  };
}
