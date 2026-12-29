/*
 * @Description: 重点产品表现数据流：筛选提交、AI 智能归因、重点产品明细、已选重点产品（管理弹窗）、数据来源
 */
import { ref } from 'vue';
import {
  getDataSourceApi,
  getKeyModelOptionsApi,
  getKeyModelPeriodOptions,
  getKeyModelSelectionApi,
  getKeyModelSummaryApi,
  getKeyModelTableApi,
  saveKeyModelSelectionApi,
} from '../../api/gtm';
import { ALL_VALUE, SHOW_AI_SUMMARY, SHOW_DATA_SOURCE } from '../../constants/gtm';
import type { IKeyModelFilter, IKeyModelOption } from '../../types/gtm-pages';
import { cloneFilter } from '../../utils/gtm-filter';
import { useAsyncData } from './use-async-data';
/**
 * 默认筛选：全部品类（V1.1 新增品类单选）、全渠道、全分类、周粒度、最近一个完整自然周
 * @param {string} category 默认品类
 * @returns {IKeyModelFilter} 筛选
 */
export function createKeyModelFilter(category: string = ALL_VALUE): IKeyModelFilter {
  const first = getKeyModelPeriodOptions('week')[0];
  return { category, channels: [], coreTypes: [], periodMode: 'week', period: first.value };
}
export function useKeyModel() {
  // 编辑中的筛选条件
  const filter = ref<IKeyModelFilter>(createKeyModelFilter());
  // 已提交的筛选条件
  const submitted = ref<IKeyModelFilter>(cloneFilter(filter.value));
  const summary = useAsyncData(getKeyModelSummaryApi);
  const table = useAsyncData(getKeyModelTableApi);
  const dataSource = useAsyncData(getDataSourceApi);
  // 可选型号字典与已选重点产品
  const modelOptions = ref<IKeyModelOption[]>([]);
  const selection = ref<string[]>([]);
  /**
   * 按已提交筛选并行加载全页
   * @returns {Promise<void>} 完成
   */
  async function loadAll(): Promise<void> {
    const current = cloneFilter(submitted.value);
    await Promise.all([
      SHOW_AI_SUMMARY ? summary.run(current) : Promise.resolve(null),
      table.run(current),
      SHOW_DATA_SOURCE ? dataSource.run('keyModel') : Promise.resolve(null),
    ]);
  }
  /**
   * 加载型号字典与已选重点产品
   * @returns {Promise<void>} 完成
   */
  async function loadSelection(): Promise<void> {
    const [options, models] = await Promise.all([getKeyModelOptionsApi(), getKeyModelSelectionApi()]);
    modelOptions.value = options;
    selection.value = models;
  }
  /**
   * 查询：提交筛选并刷新全页
   * @returns {Promise<void>} 完成
   */
  function query(): Promise<void> {
    submitted.value = cloneFilter(filter.value);
    return loadAll();
  }
  /**
   * 重置为默认筛选并查询
   * @returns {Promise<void>} 完成
   */
  function reset(): Promise<void> {
    filter.value = createKeyModelFilter();
    return query();
  }
  /**
   * 重新生成 AI 智能归因
   * @returns {Promise<void>} 完成
   */
  async function regenerateSummary(): Promise<void> {
    await summary.run(cloneFilter(submitted.value));
  }
  /**
   * 保存已选重点产品并按已提交筛选刷新
   * @param {string[]} models 型号名
   * @returns {Promise<void>} 完成
   */
  async function saveSelection(models: string[]): Promise<void> {
    selection.value = await saveKeyModelSelectionApi(models);
    await loadAll();
  }
  return {
    filter,
    submitted,
    summary,
    table,
    dataSource,
    modelOptions,
    selection,
    loadAll,
    loadSelection,
    query,
    reset,
    regenerateSummary,
    saveSelection,
  };
}
