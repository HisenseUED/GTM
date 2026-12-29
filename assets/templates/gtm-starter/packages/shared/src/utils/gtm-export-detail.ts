/*
 * @Description: 「导出明细」表格数据构造（纯函数）：我品价格巡检（修改前 / 修改后两个 sheet）、竞品价格监控
 */
import dayjs from 'dayjs';
import { PROCESS_STATUS_MAP, WARN_LEVEL_MAP } from '../constants/gtm';
import { formatNumber, formatPercent, formatPrice } from './gtm-format';
import type { ICompetitorAdjust, IInspectionRow } from '../types/gtm';

/** 导出 sheet */
export interface IExportSheet {
  /** sheet 名称 */
  name: string;
  /** 表头 */
  headers: string[];
  /** 行数据（已格式化为展示文案） */
  rows: string[][];
}

// 我品巡检导出表头：与明细一致，并带出页面隐藏的「月度底价」
const INSPECTION_HEADERS = [
  '型号',
  '渠道',
  '日期',
  '店铺名称',
  'SKU',
  '页面价格',
  '到手价',
  '月度底价',
  '价差/价差率',
  '预警等级',
  '处理状态',
  '销量',
  '销额',
];

/**
 * 按指定底价重算价差、价差率
 * @param {IInspectionRow} row 巡检行
 * @param {number | null} basePrice 底价
 * @returns {{ diff: number | null; rate: number | null }} 价差与价差率（%）
 */
function calcDiff(row: IInspectionRow, basePrice: number | null): { diff: number | null; rate: number | null } {
  if (basePrice === null || row.finalPrice === null) {
    return { diff: null, rate: null };
  }
  const diff = row.finalPrice - basePrice;
  return { diff, rate: basePrice ? Number(((diff / basePrice) * 100).toFixed(2)) : null };
}

/**
 * 巡检行转导出行
 * @param {IInspectionRow} row 巡检行
 * @param {boolean} before 是否「修改前」：用底价维护前的底价重算价差
 * @returns {string[]} 导出行
 */
function toInspectionExportRow(row: IInspectionRow, before: boolean, withColor: boolean): string[] {
  const hasPrev = before && row.prevBasePrice !== undefined && row.prevBasePrice !== null;
  const basePrice = hasPrev ? (row.prevBasePrice as number) : row.basePrice;
  const { diff, rate } = hasPrev ? calcDiff(row, basePrice) : { diff: row.priceDiff, rate: row.priceDiffRate };
  const cells = [
    row.model,
    row.channel,
    dayjs(row.dataDate).format('YYYY-MM-DD'),
    row.shopName,
    row.skuId || '--',
    ...(withColor ? [row.color || '--'] : []),
    formatPrice(row.pagePrice),
    formatPrice(row.finalPrice),
    formatPrice(basePrice),
    diff === null || basePrice === null ? '--' : `${formatPrice(diff)}/${formatPercent(rate)}`,
    row.level ? WARN_LEVEL_MAP[row.level].label : '--',
    row.level && row.level !== 'ok' && row.status ? PROCESS_STATUS_MAP[row.status].label : '--',
    row.salesVolume === null ? '--' : `${formatNumber(row.salesVolume)}台`,
    row.salesAmount === null ? '--' : `¥${formatNumber(row.salesAmount / 10000)}万`,
  ];
  return cells;
}

/**
 * 我品巡检导出：一次导出「修改前」「修改后」两个 sheet
 * @param {IInspectionRow[]} rows 所选筛选范围内的全部明细
 * @returns {IExportSheet[]} sheet 列表
 */
export function buildInspectionExportSheets(rows: IInspectionRow[]): IExportSheet[] {
  // 有带颜色的行（冰箱）时，导出多一列「颜色」，位于 SKU 之后
  const withColor = rows.some((row) => !!row.color);
  const headers = withColor
    ? [...INSPECTION_HEADERS.slice(0, 5), '颜色', ...INSPECTION_HEADERS.slice(5)]
    : INSPECTION_HEADERS;
  return [
    { name: '修改前', headers, rows: rows.map((row) => toInspectionExportRow(row, true, withColor)) },
    { name: '修改后', headers, rows: rows.map((row) => toInspectionExportRow(row, false, withColor)) },
  ];
}

/**
 * 竞品监控导出：列与页面当前表格一致（V1.1 统一一套列；冰箱品类多一列「颜色」）
 * @param {ICompetitorAdjust[]} list 所选筛选范围内的全部明细
 * @returns {IExportSheet} sheet
 */
export function buildCompetitorExportSheet(list: ICompetitorAdjust[]): IExportSheet {
  const withColor = list.some((row) => !!row.color);
  return {
    name: '竞品价格监控明细',
    headers: ['品牌', '型号', ...(withColor ? ['颜色'] : []), '渠道', '当前到手价', '价差/价差率', '原价', '最高价', '最低价', '均价', '波动幅度'],
    rows: list.map((row) => [
      row.brand,
      row.model,
      ...(withColor ? [row.color || '--'] : []),
      row.channel,
      formatPrice(row.currentPrice),
      row.priceGap === null || row.priceGap === undefined
        ? '--'
        : `${formatPrice(row.priceGap)}/${formatPercent(row.priceGapRate)}`,
      formatPrice(row.originPrice),
      formatPrice(row.maxPrice),
      formatPrice(row.minPrice),
      formatPrice(row.avgPrice),
      formatPercent(row.fluctuation),
    ]),
  };
}
