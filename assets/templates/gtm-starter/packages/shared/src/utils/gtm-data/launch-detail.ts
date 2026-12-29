/*
 * @Description: 竞品上新提醒 · 明细导出：表头与行数据（PC 与移动端共用，列与表格一致）
 */
import { LAUNCH_IMPACT_LABEL } from '../../api/gtm/launch';
import type { ILaunchRow } from '../../types/gtm-pages';
import { formatPrice } from '../gtm-format';

/** 导出表格 */
export interface ILaunchDetailTable {
  headers: string[];
  rows: string[][];
}

/**
 * 组装竞品上新明细的导出表格
 * @param {ILaunchRow[]} list 明细
 * @returns {ILaunchDetailTable} 表头与行
 */
export function buildLaunchDetailTable(list: ILaunchRow[]): ILaunchDetailTable {
  return {
    headers: ['品牌', '型号', '渠道', '核心规格', '上市日期', '首发价', '对我品影响'],
    rows: list.map((row) => [
      row.brand,
      row.model,
      row.channel,
      row.specs.join(' / '),
      row.launchDate,
      formatPrice(row.firstPrice),
      `${LAUNCH_IMPACT_LABEL[row.impactLevel]} · ${row.impactText}`,
    ]),
  };
}
