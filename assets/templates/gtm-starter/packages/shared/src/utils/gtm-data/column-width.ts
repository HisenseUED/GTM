/*
 * @Description: 对话内结果表格列宽计算（UI 验收报告 V2.0 #37；同步自 Hilnsight ResultTable，PC / 移动端共用）
 *   1. 表头单行不换行：列宽下限 = 表头文字宽 + 左右各 12px + 16px 图标位（有指标定义问号时）
 *   2. 每列宽 = max(内容最长值宽 + 左右内边距, 表头下限)，限定在该类型的最小 ~ 最大宽度之间
 *   3. 各列宽之和 < 容器宽：撑满，剩余宽度按权重分配（文本列 1 / 数值列 1），每列不超过最大宽度；全部到上限后剩余给文本列
 *   4. 各列宽之和 ≥ 容器宽：横向滚动，每列不小于最小宽度
 *   5. 只比较「各列宽度之和」与「容器内容宽」，不按列数判断
 */
import type { DataRow, IDataColumn } from '../../types/gtm-data';
// 单元格左右内边距各 12px、表头问号图标位 16px
export const CELL_PAD = 12;
export const ICON_SLOT = 16;
// 列宽上限
export const TEXT_MAX = 200;
export const NUM_MAX = 240;
/** 列宽计算入参 */
export interface IColumnWidthOptions {
  columns: IDataColumn[];
  rows: DataRow[]; // 整份数据（而非当前页），翻页时列宽不跳动
  containerWidth: number; // 容器内容宽（0 表示未量到，只按内容宽计算）
  compact?: boolean; // 紧凑模式（窄面板 / 移动端）：最小宽度 80 / 72
  cellText: (col: IDataColumn, raw: string | number) => string; // 单元格文本
  textWidth: (text: string, bold?: boolean) => number; // 文本宽度测量
}
/**
 * 计算每列宽度
 * @param {IColumnWidthOptions} options 入参
 * @returns {Record<string, number>} 列 key → 宽度
 */
export function computeColumnWidths(options: IColumnWidthOptions): Record<string, number> {
  const { columns: cols, rows, containerWidth, compact = false, cellText, textWidth } = options;
  const textMin = compact ? 80 : 96;
  const numMin = compact ? 72 : 80;
  const isNum = (c: IDataColumn): boolean => c.role === 'metric';
  const maxOf = (c: IDataColumn): number => (isNum(c) ? NUM_MAX : TEXT_MAX);
  const minOf = (c: IDataColumn): number => (isNum(c) ? numMin : textMin);
  const base = cols.map((c) => {
    const headMin = textWidth(c.label, true) + CELL_PAD * 2 + (c.define ? ICON_SLOT : 0);
    let content = 0;
    rows.forEach((r) => {
      content = Math.max(content, textWidth(cellText(c, r[c.key])));
    });
    return Math.min(Math.max(Math.max(content + CELL_PAD * 2, headMin), minOf(c)), maxOf(c));
  });
  const avail = containerWidth - 2; // 减去表格 1px 外框
  const sum = base.reduce((a, b) => a + b, 0);
  const out = [...base];
  if (avail > 0 && sum < avail) {
    // 撑满：按权重（各列均为 1）分配剩余宽度，到上限的列退出，余量再分
    let remain = avail - sum;
    let active = cols.map((_, i) => i).filter((i) => out[i] < maxOf(cols[i]));
    while (remain > 0.5 && active.length) {
      let used = 0;
      active.forEach((i) => {
        const add = Math.min(remain / active.length, maxOf(cols[i]) - out[i]);
        out[i] += add;
        used += add;
      });
      remain -= used;
      active = active.filter((i) => out[i] < maxOf(cols[i]) - 0.01);
      if (used < 0.01) {
        break;
      }
    }
    // 所有列都到上限后，剩余给文本列
    if (remain > 0.5) {
      const textIdx = cols.map((c, i) => (isNum(c) ? -1 : i)).filter((i) => i >= 0);
      const targets = textIdx.length ? textIdx : cols.map((_, i) => i);
      targets.forEach((i) => {
        out[i] += remain / targets.length;
      });
    }
  }
  const res: Record<string, number> = {};
  cols.forEach((c, i) => {
    res[c.key] = Math.floor(out[i]);
  });
  // 取整损失的像素补到最后一列，避免 1~2px 空隙
  if (avail > 0 && sum < avail && cols.length) {
    const total = Object.values(res).reduce((a, b) => a + b, 0);
    res[cols[cols.length - 1].key] += Math.max(0, avail - total);
  }
  return res;
}
let ctx: CanvasRenderingContext2D | null = null;
/**
 * 用 canvas 测量文本宽度（14px，字体取 body）
 * @param {string} text 文本
 * @param {boolean} bold 是否加粗
 * @returns {number} 宽度
 */
export function measureTextWidth(text: string, bold = false): number {
  if (!ctx) {
    ctx = document.createElement('canvas').getContext('2d');
  }
  if (!ctx) {
    return text.length * 8;
  }
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  ctx.font = `${bold ? 600 : 400} 14px ${family}`;
  return Math.ceil(ctx.measureText(text).width);
}
