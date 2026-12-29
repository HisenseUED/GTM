/*
 * @Description: 重点产品表现 · 明细导出：表头与行数据（PC 与移动端共用）
 */
import type { IKeyModelRow, KeyModelPeriodMode } from '../../types/gtm-pages';

/** 明细导出的表格数据 */
export interface IKeyModelDetailTable {
  headers: string[];
  rows: Array<Array<string | number>>;
}

/**
 * 组装重点产品明细的导出表格：周模式多一列「周」
 * @param {IKeyModelRow[]} list 明细
 * @param {KeyModelPeriodMode} periodMode 周期粒度
 * @returns {IKeyModelDetailTable} 表头与行
 */
export function buildKeyModelDetailTable(list: IKeyModelRow[], periodMode: KeyModelPeriodMode): IKeyModelDetailTable {
  const withWeek = periodMode === 'week';
  const headers = [
    '月',
    ...(withWeek ? ['周'] : []),
    '品牌',
    '型号',
    '渠道',
    '核心分类',
    '销量(台)',
    '销量环比(%)',
    '销额(万)',
    '销额环比(%)',
    '成交均价',
    '均价环比(%)',
    '市场份额(%)',
    '份额变化(pct)',
    '行业排名',
    '排名变化',
  ];
  const rows = list.map((r) => [
    r.month,
    ...(withWeek ? [r.week] : []),
    r.brand,
    r.model,
    r.channel,
    r.coreType,
    r.units,
    r.unitsMoM,
    r.amount,
    r.amountMoM,
    r.avgPrice,
    r.avgPriceMoM,
    r.share,
    r.shareChange,
    r.rank,
    r.rankChange,
  ]);
  return { headers, rows };
}
