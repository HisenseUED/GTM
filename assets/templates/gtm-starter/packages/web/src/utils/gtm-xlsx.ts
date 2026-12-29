/*
 * @Description: 前端生成 xlsx 并下载（导出明细用；exceljs 按需动态加载，避免进入首屏包）
 */
import { downloadBlob } from '@chatbi/shared/utils/gtm-download';
import type { IExportSheet } from '@chatbi/shared/utils/gtm-export-detail';

// 表头底色（浅青）与列宽边界
const HEADER_FILL = 'FFE0F2F4';
const MIN_COL_WIDTH = 10;
const MAX_COL_WIDTH = 40;

/**
 * 计算字符串显示宽度（中文按 2 计）
 * @param {string} text 文本
 * @returns {number} 宽度
 */
function textWidth(text: string): number {
  return Array.from(text).reduce((sum, char) => sum + (char.charCodeAt(0) > 255 ? 2 : 1), 0);
}

/**
 * 生成 xlsx 并触发下载
 * @param {string} fileName 文件名（不含扩展名）
 * @param {IExportSheet[]} sheets sheet 列表
 * @returns {Promise<void>} 完成
 */
export async function downloadXlsx(fileName: string, sheets: IExportSheet[]): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  sheets.forEach((sheet) => {
    const worksheet = workbook.addWorksheet(sheet.name);
    worksheet.addRow(sheet.headers);
    sheet.rows.forEach((row) => worksheet.addRow(row));
    // 表头加粗 + 底色 + 冻结首行
    const header = worksheet.getRow(1);
    header.font = { bold: true };
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    });
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    // 列宽按内容最长值自适应
    sheet.headers.forEach((title, index) => {
      const longest = Math.max(textWidth(title), ...sheet.rows.map((row) => textWidth(row[index] ?? '')));
      worksheet.getColumn(index + 1).width = Math.min(MAX_COL_WIDTH, Math.max(MIN_COL_WIDTH, longest + 2));
    });
  });
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${fileName}.xlsx`,
  );
}
