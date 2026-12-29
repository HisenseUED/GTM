/*
 * @Description: 对话内数据结果的导出工具（同步自 Hilnsight DataResultBlock 的导出逻辑）：
 *   表格数据 → CSV / Excel（当前排序 / 筛选后的结果），图表 → PNG；文件名 = 标题 + 数据范围 + 导出时间
 */
import { EXPORT_EMPTY_TIP, EXPORT_MAX_ROWS, exportOverLimitTip } from '../../constants/gtm';
import type { DataRow, IDataResult } from '../../types/gtm-data';
import { splitQuote } from './quote';
import type { IExportSheet } from '../gtm-export-detail';
import { buildXlsx, buildXlsxSheets } from './xlsx-lite';
// 对话表格导出行数：当前排序后的前 100 行（PRD 5.1.3.6）；超过 100 行另提供明细附件
export const CSV_MAX_ROWS = 100;
/**
 * 导出前校验行数（PRD 5.1.4.4）：为空提示「无数据」且不生成文件；超过单次上限提示缩小范围
 * @param {number} count 待导出行数
 * @returns {string} 提示文案，空串表示可导出
 */
export function checkExportRows(count: number): string {
  if (count <= 0) {
    return EXPORT_EMPTY_TIP;
  }
  return count > EXPORT_MAX_ROWS ? exportOverLimitTip(count) : '';
}
/**
 * 导出文件名：问题前五个字 + 数据范围 + 导出时间（PRD 5.1.3.6）；无问题时回退标题
 * @param {IDataResult} data 数据结果
 * @param {string} ext 扩展名
 * @param {string} suffix 名称后缀（如「明细」）
 * @returns {string} 文件名
 */
export function exportFileName(data: IDataResult, ext: string, suffix = ''): string {
  const question = splitQuote(data.question || '').body.trim();
  const head = question ? Array.from(question).slice(0, 5).join('') : data.title.slice(0, 40);
  const title = head.replace(/[\\/:*?"<>|\s]/g, '');
  const range = data.dataRange.replace(/[\\/:*?"<>|\s]/g, '');
  const now = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${title}_${range}_${ts}${suffix ? `_${suffix}` : ''}.${ext}`;
}
/**
 * 触发浏览器下载
 * @param {string} url 地址
 * @param {string} filename 文件名
 */
export function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
/**
 * 延迟释放 Blob 地址：点击下载后立刻释放，部分手机浏览器（如 iOS Safari）会取消下载
 * @param {string} url Blob 地址
 */
function revokeLater(url: string): void {
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/**
 * 导出 CSV 文件（BOM 兼容 Excel 中文）
 * @param {string} filename 文件名（含扩展名）
 * @param {string[]} headers 表头
 * @param {(string | number)[][]} rows 数据行
 */
export function downloadCsvRows(filename: string, headers: string[], rows: (string | number)[][]): void {
  const quote = (value: string | number): string => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const header = headers.map(quote).join(',');
  const body = rows.map((row) => row.map(quote).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${header}\n${body}`], { type: 'text/csv;charset=utf-8' }));
  triggerDownload(url, filename);
  revokeLater(url);
}
/**
 * 导出多工作表 xlsx（页面「导出明细」，移动端使用；PC 端使用带样式的 exceljs 版本）
 * @param {string} fileName 文件名（不含扩展名）
 * @param {IExportSheet[]} sheets 工作表列表
 */
export function downloadXlsxSheets(fileName: string, sheets: IExportSheet[]): void {
  const bytes = buildXlsxSheets(sheets);
  const url = URL.createObjectURL(
    new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  );
  triggerDownload(url, `${fileName}.xlsx`);
  revokeLater(url);
}
/**
 * 导出对话数据块 CSV（当前排序 / 筛选后的结果，最多 1000 行）
 * @param {IDataResult} data 数据结果（取列定义与标题）
 * @param {DataRow[]} rows 处理后的行
 */
export function downloadCsv(data: IDataResult, rows: DataRow[]): string {
  const tip = checkExportRows(rows.length);
  if (tip) {
    return tip;
  }
  const cols = data.columns;
  downloadCsvRows(
    exportFileName(data, 'csv'),
    cols.map((c) => c.label),
    rows.slice(0, CSV_MAX_ROWS).map((r) => cols.map((c) => r[c.key] ?? '')),
  );
  return '';
}
/**
 * 导出对话数据块 Excel（当前排序 / 筛选后的结果，最多 1000 行）
 * @param {IDataResult} data 数据结果（取列定义与标题）
 * @param {DataRow[]} rows 处理后的行
 */
export function downloadXlsxRows(data: IDataResult, rows: DataRow[]): string {
  const tip = checkExportRows(rows.length);
  if (tip) {
    return tip;
  }
  saveXlsx(data, rows.slice(0, CSV_MAX_ROWS), exportFileName(data, 'xlsx'));
  return '';
}
/**
 * 导出明细数据附件（Excel，当前筛选 / 排序后的全部行，单次上限 10,000 行）
 * @param {IDataResult} data 数据结果
 * @param {DataRow[]} rows 处理后的全部行
 * @returns {string} 提示文案，空串表示导出成功
 */
export function downloadDetailXlsx(data: IDataResult, rows: DataRow[]): string {
  const tip = checkExportRows(rows.length);
  if (tip) {
    return tip;
  }
  saveXlsx(data, rows, exportFileName(data, 'xlsx', '明细'));
  return '';
}
/**
 * 生成并下载 Excel
 * @param {IDataResult} data 数据结果
 * @param {DataRow[]} rows 行
 * @param {string} filename 文件名
 */
function saveXlsx(data: IDataResult, rows: DataRow[], filename: string): void {
  const cols = data.columns;
  const bytes = buildXlsx(
    cols.map((c) => c.label),
    rows.map((r) => cols.map((c) => r[c.key] ?? '')),
  );
  const url = URL.createObjectURL(
    new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  );
  triggerDownload(url, filename);
  URL.revokeObjectURL(url);
}
/**
 * 导出图表 PNG
 * @param {IDataResult} data 数据结果
 * @param {string} dataUrl 图表 dataURL
 */
export function downloadPng(data: IDataResult, dataUrl: string): void {
  triggerDownload(dataUrl, exportFileName(data, 'png'));
}
