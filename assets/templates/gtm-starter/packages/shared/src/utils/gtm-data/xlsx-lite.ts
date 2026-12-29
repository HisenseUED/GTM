/*
 * @Description: 轻量 xlsx 生成（无第三方依赖，PC / 移动端共用）：支持多个工作表、文本与数字单元格、ZIP「存储」模式；
 *   用于对话数据结果「导出 Excel」与移动端「导出明细」
 */
// CRC32 查表
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table.push(c >>> 0);
  }
  return table;
})();
/**
 * 计算 CRC32
 * @param {Uint8Array} data 数据
 * @returns {number} 校验值
 */
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
/**
 * XML 转义
 * @param {string} text 文本
 * @returns {string} 转义后文本
 */
function esc(text: string): string {
  return text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch);
}
/**
 * 列序号转列名（0 → A）
 * @param {number} index 列序号
 * @returns {string} 列名
 */
function colName(index: number): string {
  let n = index;
  let name = '';
  do {
    name = String.fromCharCode(65 + (n % 26)) + name;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return name;
}
/**
 * 生成工作表 XML
 * @param {string[]} headers 表头
 * @param {(string | number)[][]} rows 数据行
 * @returns {string} XML
 */
function sheetXml(headers: string[], rows: (string | number)[][]): string {
  const cell = (value: string | number, col: number, row: number): string => {
    const ref = `${colName(col)}${row}`;
    return typeof value === 'number' && Number.isFinite(value)
      ? `<c r="${ref}"><v>${value}</v></c>`
      : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(String(value ?? ''))}</t></is></c>`;
  };
  const all = [headers, ...rows];
  const body = all
    .map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cell(value, c, r + 1)).join('')}</row>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}
/**
 * 打包为 ZIP（存储模式，不压缩）
 * @param {{ name: string; content: string }[]} files 文件
 * @returns {Uint8Array} ZIP 字节
 */
function zipStore(files: { name: string; content: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const u16 = (v: number): number[] => [v & 0xff, (v >>> 8) & 0xff];
  const u32 = (v: number): number[] => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
  files.forEach((file) => {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const crc = crc32(data);
    const local = new Uint8Array([
      ...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
      ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0),
      ...name,
    ]);
    chunks.push(local, data);
    central.push(
      new Uint8Array([
        ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0),
        ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name,
      ]),
    );
    offset += local.length + data.length;
  });
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new Uint8Array([
    ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length),
    ...u32(centralSize), ...u32(offset), ...u16(0),
  ]);
  const all = [...chunks, ...central, end];
  const out = new Uint8Array(all.reduce((sum, c) => sum + c.length, 0));
  let pos = 0;
  all.forEach((c) => {
    out.set(c, pos);
    pos += c.length;
  });
  return out;
}
/** 工作表 */
export interface IXlsxSheet {
  /** 工作表名称 */
  name: string;
  /** 表头 */
  headers: string[];
  /** 数据行 */
  rows: (string | number)[][];
}
/**
 * 规范化工作表名称：去掉 Excel 不允许的字符，最长 31 个字符，为空时用默认名
 * @param {string} name 名称
 * @param {number} index 序号（从 0 起）
 * @returns {string} 合法名称
 */
function safeSheetName(name: string, index: number): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, '').trim().slice(0, 31);
  return esc(cleaned || `Sheet${index + 1}`);
}
/**
 * 构建 xlsx 文件字节（单工作表）
 * @param {string[]} headers 表头
 * @param {(string | number)[][]} rows 数据行
 * @returns {Uint8Array} xlsx 字节
 */
export function buildXlsx(headers: string[], rows: (string | number)[][]): Uint8Array {
  return buildXlsxSheets([{ name: 'Sheet1', headers, rows }]);
}
/**
 * 构建 xlsx 文件字节（多工作表）
 * @param {IXlsxSheet[]} sheets 工作表列表
 * @returns {Uint8Array} xlsx 字节
 */
export function buildXlsxSheets(sheets: IXlsxSheet[]): Uint8Array {
  const sheetOverrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('');
  const workbookSheets = sheets
    .map((sheet, i) => `<sheet name="${safeSheetName(sheet.name, i)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('');
  const workbookRels = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join('');
  return zipStore([
    {
      name: '[Content_Types].xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        sheetOverrides +
        '</Types>',
    },
    {
      name: '_rels/.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        workbookSheets +
        '</sheets></workbook>',
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        workbookRels +
        '</Relationships>',
    },
    ...sheets.map((sheet, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content: sheetXml(sheet.headers, sheet.rows) })),
  ]);
}
