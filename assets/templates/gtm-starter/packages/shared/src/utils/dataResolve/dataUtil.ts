import { h } from 'vue';
import { DATA_COLOR } from '@chatbi/shared/constants/enum';

interface NumberFormatOptions {
  pow?: string;
  precision?: string | null;
  precisionType?: 'fixed' | 'round' | null;
  separator?: '#,##' | '#,###' | '#.##' | '#.###' | null;
  prefix?: string | null;
  suffix?: string | null;
  prefix_list?: string[] | null;
  suffix_list?: string[] | null;
}

/**
 * 格式化字符串数字
 * @param str - 原始数字字符串（如 "1234562345.1234"）
 * @param format - 格式化参数对象
 * @returns 格式化后的字符串
 */
export function formatNumberString(str: string, format: NumberFormatOptions = {}, pre: string, suf: string): any {
  if (typeof str !== 'string' || !str.trim() || str == 'undefined' || str == 'null') {
    return [null, null];
  }
  let num = parseFloat(str);
  if (isNaN(num)) {
    return [str, str]; // 非数字字符串直接返回
  }
  // const fixedNum = formatNumberTofixed(num,suf)
  const [a, b] = formatNumber(num, suf);
  // console.log("formatNumber===",a,b)
  return [pre + a + b];
}

export function str2Json(jsonStr: string) {
  try {
    // 使用 indexOf/lastIndexOf 替代正则，避免贪婪量词导致的超线性回溯 (ReDoS)
    const start = jsonStr.indexOf('{');
    if (start === -1) return jsonStr;
    const end = jsonStr.lastIndexOf('}');
    if (end === -1 || end <= start) return jsonStr;
    const jsonStr1 = jsonStr.slice(start, end + 1);
    return JSON.parse(jsonStr1);
  } catch {
    return jsonStr;
  }
}
/**
 * 格式化大数字
 * @param {number} value - 要格式化的数字
 * @returns {string} 格式化后的字符串
 */
export function formatNumber(value: number, suf: string): [number | string, string] {
  // 处理非数字、null、undefined等情况
  if (typeof value !== 'number' || isNaN(value)) {
    return [value, suf];
  }
  const absValue = Math.abs(value);
  // 1. 如果suf包含"百分位"或"%"，乘以100
  if (suf.includes('百分位') || suf.includes('%')) {
    let tempValue = (value * 100).toFixed(2);
    let tempSuf = '%';
    return [tempValue, tempSuf];
  }
  // 2. 如果suf包含"分（人民币）"，则value单位是分，需要转换为元/万元/亿元
  const CURRENCY_KEYWORDS = ['人民币'];
  const UNIT_KEYWORDS = ['分', '元'];
  const hasValidUnit = UNIT_KEYWORDS.some((keyword) => suf.includes(keyword));
  const hasCurrency = CURRENCY_KEYWORDS.some((keyword) => suf.includes(keyword));
  const isValid = hasValidUnit && hasCurrency;
  if (isValid) {
    // 先将分转换为元
    const conversionFactor = suf.includes('分') ? 100 : 1;
    const yuanValue = value / conversionFactor;
    const absYuanValue = Math.abs(yuanValue);
    let tempValue = yuanValue.toFixed(2);
    let tempSuf = '元';
    if (absYuanValue >= 100000000) {
      // 亿元（1亿以上）
      const formattedValue = yuanValue / 100000000;
      tempValue = formattedValue.toFixed(2);
      tempSuf = '亿元';
    } else if (absYuanValue >= 10000) {
      // 万元（1万以上）
      const formattedValue = yuanValue / 10000;
      tempValue = formattedValue.toFixed(2);
      tempSuf = '万元';
    }
    return [tempValue, tempSuf];
  }
  // 3. 其他情况（suf包含个、台或者为空）
  // 判断value的位数
  const valueStr = absValue.toString();
  const integerLength = valueStr.split('.')[0].length;
  let tempValue = valueStr;
  let tempSuf = suf;
  if (integerLength > 8) {
    // 超过8位数（1亿以上）
    const formattedValue = value / 100000000;
    tempValue = formattedValue.toFixed(2);
    tempSuf = '亿' + suf;
  } else if (integerLength > 4) {
    // 超过4位数（1万以上）
    const formattedValue = value / 10000;
    tempValue = formattedValue.toFixed(2);
    tempSuf = '万' + suf;
  } else {
    // 4位数及以下
    // 保留两位小数，但如果是整数则不显示小数
    tempValue = Number.isInteger(value) ? '' + value : value.toFixed(2);
    tempSuf = suf;
  }
  return [tempValue, tempSuf];
}
/**
 * 千分位格式化：对数值的整数部分添加千分位分隔符，小数部分原样保留
 * @param value 经 formatNumber 格式化后的数值（字符串或数字）
 * @returns 千分位格式字符串，非数字内容原样返回
 */
export function formatThousands(value: number | string): string {
  const str = String(value);
  if (!str.trim() || isNaN(Number(str))) {
    return str;
  }
  return addThousandSeparator(str);
}
/**
 * 解析格式化后的中文数量级数值字符串，返回统一量级的数值用于排序比较
 * 如 "9520.00万元" → 95200000, "3.29亿元" → 329000000, "1234元" → 1234
 * 量级优先级: 亿(×1e8) > 万(×1e4) > 默认(×1)
 */
export function parseFormattedNumber(val: string | number): number | null {
  if (typeof val === 'number') return val;
  const str = String(val);
  let numStart = -1;
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if ((c >= '0' && c <= '9') || c === '-') {
      numStart = i;
      break;
    }
  }
  if (numStart < 0) return null;

  const rest = str.slice(numStart);
  const match = rest.match(/^(-?[\d.]+)/);
  if (!match) return null;

  const num = parseFloat(match[1]);
  if (isNaN(num)) return null;

  const suffix = rest.slice(match[0].length);
  if (suffix.includes('亿')) return num * 1e8;
  if (suffix.includes('万')) return num * 1e4;
  return num;
}

export function formatNum(value: number) {
  // 处理非数字、null、undefined等情况
  if (typeof value !== 'number' || isNaN(value)) {
    return '-';
  }

  // 处理0
  if (value === 0) return '0';
  return '' + value;
}

/**
 * 添加千分位分隔符
 * @param {string} numStr - 数字字符串
 * @returns {string} 带千分位的字符串
 */
function addThousandSeparator(numStr: string) {
  // 分割整数和小数部分
  const parts = numStr.split('.');
  let integerPart = parts[0];
  const decimalPart = parts.length > 1 ? `.${parts[1]}` : '';

  // 处理负数
  const isNegative = integerPart.startsWith('-');
  if (isNegative) {
    integerPart = integerPart.slice(1);
  }

  // 添加千分位：使用循环实现，避免正则回溯风险 (S5852)
  const result: string[] = [];
  let count = 0;
  for (let i = integerPart.length - 1; i >= 0; i--) {
    result.unshift(integerPart[i]);
    count++;
    if (count % 3 === 0 && i !== 0) {
      result.unshift(',');
    }
  }
  const withSeparator = result.join('');

  // 重新组合
  return (isNegative ? '-' : '') + withSeparator + decimalPart;
}
// 工具函数：将时间字符串转为 Date 对象
export function parseDate(dateStr: string) {
  return new Date(dateStr);
}
export function formatLocalISO(date: Date) {
  const pad = (num: number) => num.toString().padStart(2, '0');
  const ms = date.getMilliseconds().toString().padStart(3, '0');

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${ms}`
  );
}
// 工具函数：判断时间属于哪个分组
export function formatTime(timeStr: string) {
  const now = new Date();
  const inputDate = new Date(timeStr);

  // 判断今天
  const isToday = now.toDateString() === inputDate.toDateString();
  if (isToday) return '今天';

  // 其他日期按月分组，返回"xxxx年xx月"格式
  const year = inputDate.getFullYear();
  const month = String(inputDate.getMonth() + 1).padStart(2, '0');
  return `${year}年${month}月`;
}
export function getAnalyseDisabled(extend: any | null) {
  if (!extend?.indexList?.length) return [];
  const analyseDisableds: boolean[] = [];
  extend?.indexList.forEach((item: any) => {
    analyseDisableds.push(item.indexDisabled);
  });
  return analyseDisableds;
}

/**
 * 根据metricCode从归因列表中获取归因类型attributionType：维度/多步/ALL
 * @param metricCode - 要查找的归因指标编码
 * @param attributionList - 归因列表数据
 * @returns 找到的attributionType，如果有多个不同的类型则返回"all"，未找到则返回null
 */
export function getAttributionType(metricCode: string, attributionList: Chat.AgentList[]): string | null {
  if (!metricCode || !Array.isArray(attributionList) || attributionList.length === 0) {
    return null;
  }
  console.log('getAttributionType', metricCode, attributionList);
  // 查找所有匹配的归因项
  const matchingItems = attributionList.filter((item) => item.metricCode === metricCode);
  if (matchingItems.length === 0) {
    return null;
  }
  if (matchingItems.length === 1) {
    return matchingItems[0].attributionType;
  }
  // 检查所有匹配项的attributionType是否相同
  const firstType = matchingItems[0].attributionType;
  const allSameType = matchingItems.every((item) => item.attributionType === firstType);
  // console.log('getAttributionType', allSameType,firstType)
  return allSameType ? firstType : 'ALL';
}

/**
 * 处理指标列表数据，生成聚合后的指标信息数组
 * @param {Array} metricsList - 指标列表数组
 * @returns {Array} 聚合后的指标信息数组
 */
export function processMetricsList(
  metricsList: Chat.AgentList[],
): Array<{ metricCode: string; metricName: string; attributionType: string }> {
  if (!Array.isArray(metricsList) || metricsList.length === 0) {
    return [];
  }
  // 按metricCode分组
  const groupedByMetricCode = metricsList.reduce((acc, item) => {
    if (!acc[item.metricCode]) {
      acc[item.metricCode] = {
        metricCode: item.metricCode,
        metricName: item.metricName,
        attributionTypes: new Set<string>(),
      };
    }
    // 添加attributionType到集合中
    acc[item.metricCode].attributionTypes.add(item.attributionType);
    return acc;
  }, {} as Record<string, { metricCode: string; metricName: string; attributionTypes: Set<string> }>);
  // 转换为最终数组格式
  return Object.values(groupedByMetricCode).map((item) => {
    // 确定attributionType
    const attributionTypes = Array.from(item.attributionTypes);
    let attributionType = attributionTypes[0];
    if (attributionTypes.length > 1) {
      attributionType = 'ALL';
    }
    return {
      metricCode: item.metricCode,
      metricName: item.metricName,
      attributionType,
    };
  });
}
//将日期放到数组开头
export function adjustDatePosition(arr) {
  // 添加安全检查
  if (!Array.isArray(arr)) {
    return [];
  }

  // 1. 检查数组中是否包含"日期"项
  const dateIndex = arr.indexOf('日期');

  // 如果不存在"日期"项，直接返回原数组
  if (dateIndex === -1) return arr;

  // 2. 检查"日期"是否已经是第一个元素
  if (dateIndex === 0) return arr;

  // 3. 创建新数组（不修改原数组）
  const newArr = [...arr];

  // 移除原位置的"日期"项
  newArr.splice(dateIndex, 1);

  // 将"日期"插入到数组开头
  newArr.unshift('日期');

  return newArr;
}
//计算表格最小列宽
export function getColumnMinWidth(tableData: any, label: string) {
  const maxLenValue = tableData.reduce((max: string, item: any) => {
    return item[label] && item[label].length > max.length ? item[label] : max;
  }, '');
  const max = label.length >= maxLenValue.length ? label : maxLenValue; //和标题比较哪个长
  const span = document.createElement('span');
  span.style.visibility = 'hidden';
  span.style.position = 'absolute';
  span.style.whiteSpace = 'nowrap';
  span.innerText = max;
  document.body.appendChild(span);
  const spanWidth = span.getBoundingClientRect().width + 50;
  document.body.removeChild(span);
  return spanWidth;
}
//获取归因数据表格的渲染值
export function getTableRender(data, value) {
  if (!value) return value;
  let color = DATA_COLOR.GROW_COLOR;
  // 根据类型显示不同的符号和颜色
  if (data?.type === 'pos') {
    color = DATA_COLOR.GROW_COLOR;
  } else if (data?.type === 'neg') {
    color = DATA_COLOR.DOWN_COLOR;
  }
  if (!isNegative(value)) {
    //前面没有负号，则为正数，添加+号
    value = '+' + value;
  }
  return h('span', { style: { color } }, value);
}
//判断是否是负数
export function isNegative(value: string) {
  return String(value).startsWith('-');
}
//message:arrayList string
export function getClarifyMessage(message: string) {
  let result = message;
  try {
    const list = JSON.parse(message);
    if (list.length === 1) {
      result = list[0];
    }
    if (list.length > 1) {
      result = '都看看';
    }
  } catch (e) {
    console.log('澄清问题格式错误');
  }
  console.log('getClarifyMessage', result);
  return result;
}

/**
 * 数量级前缀列表（按长度降序，确保 "亿" 在 "万" 之前匹配）
 */
export const QUANTITY_PREFIXES = ['亿', '万'] as const;

/**
 * 将完整后缀拆分为数量级前缀和基础单位
 * 例: "万元" → { quantity: "万", baseUnit: "元" }
 *      "亿台" → { quantity: "亿", baseUnit: "台" }
 *      "%"    → { quantity: "",   baseUnit: "%" }
 *      "万"   → { quantity: "万", baseUnit: ""  }
 *      ""     → { quantity: "",   baseUnit: ""  }
 */
export function splitSuffix(suffix: string): { quantity: string; baseUnit: string } {
  if (!suffix) return { quantity: '', baseUnit: '' };
  for (const prefix of QUANTITY_PREFIXES) {
    if (suffix.startsWith(prefix)) {
      return { quantity: prefix, baseUnit: suffix.slice(prefix.length) };
    }
  }
  return { quantity: '', baseUnit: suffix };
}

/**
 * 根据原始后缀推导 formatNumber 转换后的基础单位（用于表头括号展示与单元格去单位）
 * 转换规则与 formatNumber 保持一致：
 *   含"百分位"或"%" → "%"（数值已乘 100 转为百分比）
 *   含"人民币"且含"分"/"元" → "元"（分已换算为元）
 *   其余 → 去除万/亿数量级前缀后的基础单位
 */
export function getBaseUnitFromSuffix(suffix: string): string {
  if (!suffix) return '';
  if (suffix.includes('百分位') || suffix.includes('%')) {
    return '%';
  }
  if (suffix.includes('人民币') && (suffix.includes('分') || suffix.includes('元'))) {
    return '元';
  }
  return splitSuffix(suffix).baseUnit;
}

/**
 * 从格式化后的单元格值中移除基础单位，保留数量级前缀
 * 例: ("1.2万元", "元") → "1.2万"
 *      ("3亿元",   "元") → "3亿"
 *      ("500元",   "元") → "500"
 *      ("85.3%",   "%") → "85.3"
 *      ("--",      "元") → "--"
 */
export function stripBaseUnit(cellValue: string, baseUnit: string): string {
  if (!cellValue || !baseUnit) return cellValue;
  if (cellValue.endsWith(baseUnit)) {
    return cellValue.slice(0, -baseUnit.length);
  }
  return cellValue;
}

/**
 * 根据 fields 构建 alias → baseUnit 映射（仅包含有基础单位的指标列）
 * 单位为 formatNumber 转换后的基础单位，如"分（人民币）"→"元"、"百分位数"→"%"
 */
export function buildBaseUnitMap(fields: { role: string; alias: string; format?: { suffix?: string } }[]): Record<string, string> {
  const map: Record<string, string> = {};
  fields.forEach((field) => {
    if (field.role === 'measure' && field.format?.suffix) {
      const baseUnit = getBaseUnitFromSuffix(field.format.suffix);
      if (baseUnit) {
        map[field.alias] = baseUnit;
      }
    }
  });
  return map;
}

/**
 * 基于表头文本计算列最小宽度
 * 与 getColumnMinWidth 的区别：不比较单元格内容宽度，短表头得到窄列，超长数据由单元格 overflow tooltip 承接
 * extraWidth 由调用方按列图标组合传入（cell 内边距 + 搜索/口径解释/排序图标 + 间距），fontSize 默认与 vxe-table 表头字号一致
 */
export function getHeaderMinWidth(title: string, extraWidth = 0, fontSize = 14): number {
  const span = document.createElement('span');
  span.style.visibility = 'hidden';
  span.style.position = 'absolute';
  span.style.whiteSpace = 'nowrap';
  span.style.fontSize = `${fontSize}px`;
  span.innerText = title;
  document.body.appendChild(span);
  const spanWidth = span.getBoundingClientRect().width;
  document.body.removeChild(span);
  return spanWidth + extraWidth;
}

// 去除 <cosmic-bi>...</cosmic-bi> 标签，返回中间的 JSON 字符串
export function stripCosmicBiTags(raw: string): string {
  if (!raw) return '';
  const openTag = '<cosmic-bi>';
  const closeTag = '</cosmic-bi>';
  const start = raw.indexOf(openTag);
  const end = raw.indexOf(closeTag);
  if (start === -1 || end === -1 || end <= start + openTag.length) return raw.trim();
  return raw.slice(start + openTag.length, end).trim();
}
