/*
 * @Description: 底价文件模板生成（.xlsx，首行表头，第 2 行起为数据）与本地预校验
 */
import { BASE_PRICE_TEMPLATE_HEADERS } from '@chatbi/shared/api/gtm';
import { BASE_PRICE_LIMITS } from '@chatbi/shared/constants/gtm';
import { downloadBlob } from '@chatbi/shared/utils/gtm-download';

// xlsx MIME
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * 下载底价文件模板
 * @returns {Promise<void>} 完成
 */
export async function downloadBasePriceTemplate(): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('底价模板');
  sheet.addRow(BASE_PRICE_TEMPLATE_HEADERS);
  sheet.addRow(['电视', '平板电视', '海信', '65E7Q', '京东', 4999, '2026-09-09']);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => {
    column.width = 16;
  });
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer], { type: XLSX_MIME }), '底价文件模板.xlsx');
}

/**
 * 上传前本地校验：格式与大小
 * @param {File} file 文件
 * @returns {string} 错误信息，空字符串表示通过
 */
export function validateBasePriceFile(file: File): string {
  if (!file.name.toLowerCase().endsWith(BASE_PRICE_LIMITS.accept)) {
    return '文件格式不正确，请上传Excel文件';
  }
  if (file.size > BASE_PRICE_LIMITS.maxSize) {
    return '文件大小不能超过 10MB';
  }
  return '';
}
