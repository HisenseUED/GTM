/*
 * @Description: 表格局部引用 / 反馈的文案（PRD 5.1.3.13；同步自 Hilnsight ResultTable）：
 *   单元格、整行、整表三种对象的文字描述，既作为引用追问内容，也作为反馈对象
 */
import type { DataRow, IDataColumn, IDataResult } from '../../types/gtm-data';
import { formatCellValue } from './format-metric';

/** 选中对象：单元格 / 整行（行号为当前结果中的绝对序号，从 0 开始） */
export type TableSelection = { type: 'cell'; row: number; key: string } | { type: 'row'; row: number };

/** 局部反馈载荷 */
export interface ITableFeedback {
  rating: 'like' | 'dislike';
  target: string; // 反馈对象描述
}

/**
 * 单元格展示值
 * @param {IDataResult} data 数据结果
 * @param {IDataColumn} col 列
 * @param {DataRow} row 行
 * @returns {string} 文本
 */
function cellValue(data: IDataResult, col: IDataColumn, row: DataRow): string {
  return formatCellValue(col, row[col.key], data.currencySymbol ?? '¥');
}

/**
 * 行标识：该行所有维度列的值拼接（如「TCL 65Q9L PRO 京东」）
 * @param {IDataResult} data 数据结果
 * @param {DataRow} row 行
 * @param {number} abs 行号
 * @returns {string} 行标识
 */
function rowLabel(data: IDataResult, row: DataRow, abs: number): string {
  const dims = data.columns.filter((c) => c.role === 'dim');
  const text = dims.map((c) => String(row[c.key] ?? '')).filter(Boolean).join(' ');
  return text || `#${abs + 1}`;
}

/**
 * 整表描述
 * @param {IDataResult} data 数据结果
 * @param {number} total 搜索 / 筛选后的行数
 * @returns {string} 文案
 */
export function tableQuoteText(data: IDataResult, total: number): string {
  const headers = data.columns.map((c) => c.label).join('、');
  return `【${data.title}】整张表（${data.dataRange}，共 ${total} 行 ${data.columns.length} 列：${headers}）`;
}

/**
 * 选中对象（整行 / 单元格）描述
 * @param {IDataResult} data 数据结果
 * @param {DataRow} row 行数据
 * @param {TableSelection} sel 选中对象
 * @returns {string} 文案
 */
export function selectionQuoteText(data: IDataResult, row: DataRow, sel: TableSelection): string {
  if (sel.type === 'row') {
    const pairs = data.columns.map((c) => `${c.label} ${cellValue(data, c, row)}`).join('，');
    return `【${data.title}】第 ${sel.row + 1} 行：${pairs}`;
  }
  const col = data.columns.find((c) => c.key === sel.key);
  if (!col) {
    return '';
  }
  // 选中的正是维度列时，不再重复行标识
  if (col.role === 'dim') {
    return `【${data.title}】${col.label}：${cellValue(data, col, row)}`;
  }
  return `【${data.title}】${rowLabel(data, row, sel.row)} · ${col.label}：${cellValue(data, col, row)}`;
}
