/*
 * @Description: 对话内数据结果的数据管道（同步自 Hilnsight DataResultBlock，PC / 移动端共用）：
 *   处理后行 = 排序( 筛选( 搜索(rows) ) )，表格与图表共用；表格默认 10 行/页，前端最多展示前 100 行
 */
import { computed, reactive, ref, watch } from 'vue';
import type { DataRow, DataViewType, IDataColumn, IDataResult } from '../../types/gtm-data';
import { resolveDefaultView } from '../../utils/gtm-data/default-view';
export type FilterOperator = 'contains' | 'eq' | 'startsWith' | 'gt' | 'lt';
/** 筛选条件 */
export interface IFilterCond {
  key: string; // 维度 / 指标列 key
  op: FilterOperator;
  value: string;
}
/** 排序规则 */
export interface ISortRule {
  key: string;
  dir: 'asc' | 'desc';
}
// 视图类型选项
export const VIEW_OPTIONS: { type: DataViewType; label: string }[] = [
  { type: 'table', label: '表格' },
  { type: 'bar', label: '柱状图' },
  { type: 'hbar', label: '条形图' },
  { type: 'line', label: '折线图' },
  { type: 'area', label: '面积图' },
  { type: 'pie', label: '饼图' },
  { type: 'funnel', label: '漏斗图' },
  { type: 'combo', label: '组合图' },
];
// 筛选操作符
export const FILTER_OPERATORS: { value: FilterOperator; label: string }[] = [
  { value: 'contains', label: '包含' },
  { value: 'eq', label: '等于' },
  { value: 'startsWith', label: '开头是' },
  { value: 'gt', label: '大于' },
  { value: 'lt', label: '小于' },
];
// 排序方向
export const SORT_DIRS: { value: 'asc' | 'desc'; label: string }[] = [
  { value: 'asc', label: '升序' },
  { value: 'desc', label: '降序' },
];
// 每页行数 / 前端最多展示行数
export const PAGE_SIZE = 10;
export const MAX_FRONTEND = 100;
/**
 * 行是否命中筛选条件
 * @param {DataRow} row 行
 * @param {IFilterCond} f 条件
 * @returns {boolean} 是否命中
 */
function matchFilter(row: DataRow, f: IFilterCond): boolean {
  if (f.value.trim() === '') {
    return true;
  }
  const raw = row[f.key];
  const cell = String(raw ?? '').toLowerCase();
  const val = f.value.trim().toLowerCase();
  switch (f.op) {
    case 'contains':
      return cell.includes(val);
    case 'eq':
      return cell === val;
    case 'startsWith':
      return cell.startsWith(val);
    case 'gt':
      return Number(raw) > Number(f.value);
    case 'lt':
      return Number(raw) < Number(f.value);
    default:
      return true;
  }
}
/**
 * 数据结果的搜索 / 筛选 / 排序 / 分页管道
 * @param {() => IDataResult} source 数据结果
 */
export function useDataResult(source: () => IDataResult) {
  const view = ref<DataViewType>(resolveDefaultView(source()));
  const columns = computed(() => source().columns);
  const page = ref(1);
  /* ---------- 搜索 ---------- */
  const keyword = ref('');
  /* ---------- 筛选 ---------- */
  const filters = reactive<IFilterCond[]>([]);
  const filterActive = computed(() => filters.some((f) => f.value.trim() !== ''));
  /**
   * 添加筛选条件
   */
  function addFilter(): void {
    filters.push({ key: columns.value[0]?.key ?? '', op: 'contains', value: '' });
  }
  /**
   * 删除筛选条件
   * @param {number} i 下标
   */
  function removeFilter(i: number): void {
    filters.splice(i, 1);
  }
  /* ---------- 排序（多层级，草稿态在面板里编辑，应用后生效） ---------- */
  const draftSorts = reactive<ISortRule[]>([]);
  const appliedSorts = ref<ISortRule[]>([]);
  const sortActive = computed(() => appliedSorts.value.length > 0);
  /**
   * 添加排序规则
   */
  function addSort(): void {
    draftSorts.push({ key: columns.value[0]?.key ?? '', dir: 'desc' });
  }
  /**
   * 删除排序规则
   * @param {number} i 下标
   */
  function removeSort(i: number): void {
    draftSorts.splice(i, 1);
  }
  /**
   * 应用排序
   */
  function applySort(): void {
    appliedSorts.value = draftSorts.filter((s) => s.key).map((s) => ({ ...s }));
    page.value = 1;
  }
  /**
   * 重置排序
   */
  function resetSort(): void {
    draftSorts.splice(0, draftSorts.length);
    appliedSorts.value = [];
    page.value = 1;
  }
  /* ---------- 管道 ---------- */
  const colByKey = (key: string): IDataColumn | undefined => columns.value.find((c) => c.key === key);
  const processedRows = computed<DataRow[]>(() => {
    let rows = [...source().rows];
    const k = keyword.value.trim().toLowerCase();
    if (k) {
      rows = rows.filter((r) => columns.value.some((c) => String(r[c.key] ?? '').toLowerCase().includes(k)));
    }
    const active = filters.filter((f) => f.value.trim() !== '');
    if (active.length) {
      rows = rows.filter((r) => active.every((f) => matchFilter(r, f)));
    }
    if (appliedSorts.value.length) {
      rows.sort((a, b) => {
        for (const s of appliedSorts.value) {
          const isMetric = colByKey(s.key)?.role === 'metric';
          const cmp = isMetric
            ? Number(a[s.key]) - Number(b[s.key])
            : String(a[s.key] ?? '').localeCompare(String(b[s.key] ?? ''));
          if (cmp !== 0) {
            return s.dir === 'asc' ? cmp : -cmp;
          }
        }
        return 0;
      });
    }
    return rows;
  });
  const totalRows = computed(() => source().rows.length);
  const matchedRows = computed(() => processedRows.value.length);
  /* ---------- 分页 ---------- */
  const displayRows = computed(() => processedRows.value.slice(0, MAX_FRONTEND));
  const totalPages = computed(() => Math.max(1, Math.ceil(displayRows.value.length / PAGE_SIZE)));
  const overLimit = computed(() => matchedRows.value > MAX_FRONTEND);
  const pagedRows = computed(() => displayRows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));
  // 搜索 / 筛选变化后当前页可能越界 → 收敛到最后一页
  watch([matchedRows, totalPages], () => {
    if (page.value > totalPages.value) {
      page.value = totalPages.value;
    }
  });
  // 图表吃处理后的数据
  const processedData = computed<IDataResult>(() => ({ ...source(), rows: processedRows.value }));
  return {
    view,
    columns,
    page,
    keyword,
    filters,
    filterActive,
    addFilter,
    removeFilter,
    draftSorts,
    appliedSorts,
    sortActive,
    addSort,
    removeSort,
    applySort,
    resetSort,
    processedRows,
    processedData,
    totalRows,
    matchedRows,
    totalPages,
    overLimit,
    pagedRows,
  };
}
