import { ref, computed } from 'vue';
import type { Ref, ComputedRef } from 'vue';

interface RowData {
  [key: string]: string;
}

interface SearchableField {
  alias: string;
  role: string;
}

/**
 * 多列筛选 composable
 *
 * 管理非指标列的搜索筛选状态，支持多列联动和 Excel 式排除当前列候选数据计算。
 */
export function useColumnFilter(tableData: Ref<RowData[]>, searchableFields: Ref<SearchableField[]>) {
  /** 每列的筛选关键词（key = field.alias） */
  const filters = ref<Record<string, string>>({});

  /** 每列的搜索面板是否打开 */
  const panelVisible = ref<Record<string, boolean>>({});

  /** 应用所有列筛选后的数据 */
  const filteredData: ComputedRef<RowData[]> = computed(() => {
    const activeFilters = Object.entries(filters.value).filter(([, keyword]) => keyword.length > 0);
    if (activeFilters.length === 0) return tableData.value;

    return tableData.value.filter((row) => {
      return activeFilters.every(([field, keyword]) => {
        const cellValue = String(row[field] || '').toLowerCase();
        return cellValue.includes(keyword.toLowerCase());
      });
    });
  });

  /** 是否有任意列激活了筛选 */
  const hasAnyFilter: ComputedRef<boolean> = computed(() => {
    return Object.values(filters.value).some((keyword) => keyword.length > 0);
  });

  /** 设置某列筛选条件 */
  function setFilter(field: string, keyword: string) {
    filters.value = { ...filters.value, [field]: keyword };
  }

  /** 清除某列筛选条件 */
  function clearFilter(field: string) {
    const next = { ...filters.value };
    delete next[field];
    filters.value = next;
  }

  /** 清除所有筛选条件 */
  function clearAllFilters() {
    filters.value = {};
  }

  /**
   * 获取某列搜索面板的候选数据（排除当前列筛选）
   *
   * 用于 Excel 式联动：在 A 列搜索面板中，展示的是 B、C 列筛选后 A 列的候选值。
   */
  function getSearchCandidates(field: string): RowData[] {
    const otherFilters = Object.entries(filters.value).filter(
      ([key, keyword]) => key !== field && keyword.length > 0,
    );
    if (otherFilters.length === 0) return tableData.value;

    return tableData.value.filter((row) => {
      return otherFilters.every(([filterField, keyword]) => {
        const cellValue = String(row[filterField] || '').toLowerCase();
        return cellValue.includes(keyword.toLowerCase());
      });
    });
  }

  /** 某列是否已激活筛选 */
  function isFiltered(field: string): boolean {
    return !!filters.value[field] && filters.value[field].length > 0;
  }

  return {
    filteredData,
    filters,
    panelVisible,
    setFilter,
    clearFilter,
    clearAllFilters,
    getSearchCandidates,
    isFiltered,
    hasAnyFilter,
  };
}
