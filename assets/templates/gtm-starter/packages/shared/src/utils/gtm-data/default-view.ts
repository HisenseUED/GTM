/*
 * @Description: 查询类型 → 默认图表视图（PRD 5.1.3.7；同步自 Hilnsight utils/defaultView）
 */
import type { DataViewType, IDataResult, QueryType } from '../../types/gtm-data';
const QUERY_TO_VIEW: Record<QueryType, DataViewType> = {
  detail: 'table',
  compare: 'bar',
  rank: 'hbar',
  trend: 'line',
  'trend-cumulative': 'area',
  composition: 'pie',
  'multi-metric': 'combo',
  periodic: 'bar',
  relation: 'hbar',
  conversion: 'funnel',
  'risk-matrix': 'bar',
  'abs-vs-ratio': 'combo',
};
/**
 * 解析数据结果的默认视图：显式 defaultView 优先，其次按 queryType 映射，兜底表格
 * @param {Pick<IDataResult, 'defaultView' | 'queryType'>} data 数据结果
 * @returns {DataViewType} 默认视图
 */
export function resolveDefaultView(data: Pick<IDataResult, 'defaultView' | 'queryType'>): DataViewType {
  if (data.defaultView) {
    return data.defaultView;
  }
  if (data.queryType) {
    return QUERY_TO_VIEW[data.queryType];
  }
  return 'table';
}
