import { ref } from 'vue';
import { adjustDatePosition, buildBaseUnitMap, stripBaseUnit } from '@chatbi/shared/utils/dataResolve/dataUtil';
import type { Field } from '@chatbi/shared/utils/dataResolve/chartUtil';
import { throttle } from '@chatbi/shared/utils/functions/debounce';

interface RowData {
  [key: string]: string;
}

interface ColumnConfig {
  field: string;
  title: string;
  role: string;
}

interface FormattedData {
  fields: Field[];
  formatRows: string[][];
}

/**
 * 清理文件名，移除非法字符
 */
function sanitizeFileName(name: string): string {
  return (name || '').replace(/[\\/:*?"<>|]/g, '').trim() || '数据导出';
}

/**
 * 获取当前日期字符串 YYYYMMDD
 */
function getDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

/**
 * 从 FormattedData 构建表格数据和列配置（与 Table.vue 逻辑一致）
 */
function buildTableFromFormattedData(data: FormattedData): { rows: RowData[]; columns: ColumnConfig[] } {
  if (!data?.fields || !data?.formatRows?.length) {
    return { rows: [], columns: [] };
  }

  // 构建指标列基础单位映射
  const baseUnitMap = buildBaseUnitMap(data.fields);

  // 构建行数据（指标列去除基础单位）
  const rows: RowData[] = data.formatRows.map((row: string[]) => {
    const rowData: RowData = {};
    data.fields.forEach((field: Field, index: number) => {
      const rawValue = index < row.length ? row[index] : '';
      const baseUnit = field.role === 'measure' ? (baseUnitMap[field.alias] || '') : '';
      const displayValue = rawValue || '--';
      rowData[field.alias] = baseUnit ? stripBaseUnit(displayValue, baseUnit) : displayValue;
    });
    return rowData;
  });

  // 构建列配置
  let columnKeys = Object.keys(rows[0]);
  columnKeys = adjustDatePosition(columnKeys);

  const columns: ColumnConfig[] = columnKeys
    .filter((col) => rows.some((row) => row[col] !== undefined && row[col] !== null && row[col] !== ''))
    .map((col) => {
      const fieldInfo = data.fields.find((f: Field) => f.alias === col);
      const role = fieldInfo?.role || 'dimension';
      const baseUnit = baseUnitMap[col] || '';
      // 导出表头统一保留 alias 全称，仅追加基础单位。
      const title = role === 'measure' && baseUnit ? `${col}(${baseUnit})` : col;
      return { field: col, title, role };
    });

  return { rows, columns };
}

/**
 * 表格导出 Excel composable
 *
 * 直接从 FormattedData 构建 Excel，不依赖 Table 组件是否渲染。
 * 基于 ExcelJS + file-saver 动态加载，支持防重复点击和错误处理。
 */
export function useTableExport(dataGetter: () => FormattedData | undefined) {
  const exporting = ref(false);

  const exportToExcel = throttle(async function doExport(title: string) {
    exporting.value = true;

    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');

      const rawData = dataGetter();
      const { rows: data, columns } = buildTableFromFormattedData(rawData as FormattedData);

      if (data.length === 0 || columns.length === 0) {
        window.$message?.warning('暂无数据可导出');
        return;
      }

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('数据');

      // 表头样式定义
      const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF0F1F1' } };
      const headerFont = { bold: true, size: 11 };
      const thinBorder = {
        top: { style: 'thin' as const, color: { argb: 'FFE4E7ED' } },
        left: { style: 'thin' as const, color: { argb: 'FFE4E7ED' } },
        bottom: { style: 'thin' as const, color: { argb: 'FFE4E7ED' } },
        right: { style: 'thin' as const, color: { argb: 'FFE4E7ED' } },
      };

      // 添加表头
      const headerRow = sheet.addRow(columns.map((col) => col.title));
      headerRow.eachCell((cell) => {
        cell.fill = headerFill;
        cell.font = headerFont;
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = thinBorder;
      });

      // 设置列宽（基于内容自适应，min 12 / max 40）
      columns.forEach((col, index) => {
        const maxLen = Math.max(
          col.title.length * 2,
          ...data.slice(0, 50).map((row) => String(row[col.field] || '').length),
        );
        sheet.getColumn(index + 1).width = Math.min(Math.max(maxLen + 2, 12), 40);
      });

      // 添加数据行
      data.forEach((row) => {
        const values = columns.map((col) => row[col.field] ?? '');
        const dataRow = sheet.addRow(values);

        dataRow.eachCell((cell, colNumber) => {
          const colConfig = columns[colNumber - 1];
          // 数值列右对齐，其余居中
          cell.alignment = { horizontal: colConfig.role === 'measure' ? 'right' : 'center', vertical: 'middle' };
          cell.border = thinBorder;
        });
      });

      // 冻结首行
      sheet.views = [{ state: 'frozen' as const, ySplit: 1 }];

      // 生成并下载文件
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const fileName = `${sanitizeFileName(title)}_${getDateStr()}.xlsx`;
      saveAs(blob, fileName);
      window.$message?.success('导出成功');
    } catch (err) {
      console.error('Excel export failed:', err);
      window.$message?.error('导出失败，请重试');
    } finally {
      exporting.value = false;
    }
  }, 2000);

  return { exporting, exportToExcel };
}
