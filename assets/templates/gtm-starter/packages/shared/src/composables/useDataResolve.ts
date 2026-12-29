import { useTopicStore } from '../store/modules/topic/index';
import { t } from '../locales';

export function extractPrefix(alias: string) {
  if (!alias) return '';
  const parts = alias.split('_');
  const timeUnits = ['日', '月', '周', '年', '季'];
  let prefix = '';
  if (parts.length) {
    if (!timeUnits.includes(parts[0])) {
      prefix = parts[0];
    }
  } else {
    prefix = parts[0];
  }
  return prefix;
}

export function removeLabelPrefix(label: string) {
  let prefix = extractPrefix(label);
  if (!label || !prefix) return label;
  if (label.startsWith(prefix + '_')) {
    return label.substring(prefix.length + 1);
  }
  return label;
}

export type ExplainContent = string | (() => Promise<string>);

export interface ExplainPayload {
  title: string;
  content: ExplainContent;
}

/** 指标延迟查询，交由弹窗去重后执行；维度保留同步解释。 */
export function getExplain(title: string, type: number): [string, ExplainContent] {
  const topicStore = useTopicStore();
  if (type === 0 || type === 1) {
    return [title, () => topicStore.getMetricBusinessCaliber(title)];
  }
  const { dimensionList } = topicStore.topicInfo;
  let name = title
    .replace(/公司名称/g, '公司')
    .replace(/事业部组织名称/g, '事业部')
    .replace(/产品组/g, '产品');
  if (name === '日期') {
    name = '时间';
  }
  // SSE 返回的 alias 对应 dimensionList 的 displayName，优先按 displayName 匹配，name 兜底
  const explain =
    dimensionList.find((item) => item.displayName === name)?.description ||
    dimensionList.find((item) => item.name === name)?.description ||
    t('chat.metricCaliber.empty');
  if (title === '日期') {
    name = '日期';
  }
  return [name, explain];
}

/** 大盘展示名称不是指标全称，保留同步模板优先及原本地兜底。 */
export function getDerivedTemplateExplain(title: string): [string, string] {
  const { deInduceList, allMetricsList } = useTopicStore().topicInfo;
  const cnSuffix = removeLabelPrefix(title);
  const explain =
    (deInduceList || []).find((item) => item.cnSuffix === cnSuffix)?.technicalCaliber ||
    (allMetricsList || []).find((item) => item.name === title)?.businessCaliber ||
    t('chat.metricCaliber.empty');
  return [title, explain];
}

export function highlightNumbers(str: string, color1 = 'red', color2 = 'green') {
  const positiveKeywords = ['上升', '增长', '增加', '减亏', '增利', '改善', '回升'];
  const negativeKeywords = ['下降', '减少', '降低', '恶化', '负增长', '减利', '增亏'];
  let result = str;
  [...positiveKeywords, ...negativeKeywords].forEach((keyword) => {
    const isPositive = positiveKeywords.includes(keyword);
    const color = isPositive ? color1 : color2;
    let processed = '';
    const tagRegex = new RegExp(`(<[^>]{0,200}>)`, 'g');
    const parts = result.split(tagRegex);
    parts.forEach((part) => {
      if (tagRegex.test(part)) {
        processed += part;
      } else {
        let text = part;
        const keywordRegex = new RegExp(keyword, 'g');
        let match;
        const matches: number[] = [];
        keywordRegex.lastIndex = 0;
        while ((match = keywordRegex.exec(text)) !== null) {
          matches.push(match.index);
        }
        // 从后向前替换，避免替换后前面匹配的下标偏移
        matches.reverse();
        matches.forEach((index) => {
          const kw = text.substring(index, index + keyword.length);
          const afterKeyword = text.substring(index + keyword.length);
          const numUnitMatch = afterKeyword.match(
            /^(\*{1,2})?([+-]?\d{1,50}(?:\.\d{1,20})?)(?:%|点|个点|元|万元|亿元|万|亿|个|台)(\*{1,2})?/,
          );
          if (numUnitMatch) {
            const numText = numUnitMatch[0].replace(/\*\*?/g, '');
            const replacement = `<span style="color:${color}">${kw}${numText}</span>`;
            text = text.substring(0, index) + replacement + text.substring(index + keyword.length + numText.length);
            return;
          }
          const parenMatch = afterKeyword.match(
            /^\((\*{1,2})?([+-]?\d{1,50}(?:\.\d{1,20})?)(?:%|点|个点|元|万元|亿元|万|亿|个|台)(\*{1,2})?\)/,
          );
          if (parenMatch) {
            const parenText = parenMatch[0].replace(/\*\*?/g, '');
            const replacement = `<span style="color:${color}">${kw}${parenText}</span>`;
            text = text.substring(0, index) + replacement + text.substring(index + keyword.length + parenText.length);
            return;
          }
          const chineseParenMatch = afterKeyword.match(
            /^（(\*{1,2})?([+-]?\d{1,50}(?:\.\d{1,20})?)(?:%|点|个点|元|万元|亿元|万|亿|个|台)(\*{1,2})?）/,
          );
          if (chineseParenMatch) {
            const parenText = chineseParenMatch[0].replace(/\*\*?/g, '');
            const replacement = `<span style="color:${color}">${kw}${parenText}</span>`;
            text = text.substring(0, index) + replacement + text.substring(index + keyword.length + parenText.length);
            return;
          }
          const replacement = `<span style="color:${color}">${kw}</span>`;
          text = text.substring(0, index) + replacement + text.substring(index + keyword.length);
        });
        processed += text;
      }
    });
    result = processed;
  });
  return result;
}

export const filterListByRangeDisplay = (list: any[] | undefined, rangeDisplay: string | undefined, key: string) => {
  if (!list) return [];
  if (rangeDisplay) {
    const types = rangeDisplay.split(',');
    if (types.length) {
      return list.filter((item: any) => types.includes(item[key]));
    }
  }
  return [];
};

export interface Field {
  alias: string;
  role: string;
  type?: string;
  format?: {
    dateFormat?: string;
    suffix?: string;
    formattedSuffix?: string;
  };
}

// 判断是否是负数
export function isNegative(value: string) {
  return String(value).startsWith('-');
}

// 调整日期在数组中的位置（移到首位）
export function adjustDatePosition(arr: string[]) {
  if (!Array.isArray(arr)) return [];
  const dateIndex = arr.indexOf('日期');
  if (dateIndex === -1) return arr;
  if (dateIndex === 0) return arr;
  const newArr = [...arr];
  newArr.splice(dateIndex, 1);
  newArr.unshift('日期');
  return newArr;
}

// 计算表格最小列宽
export function getColumnMinWidth(tableData: any[], label: string) {
  const maxLenValue = tableData.reduce((max: string, item: any) => {
    return item[label] && item[label].length > max.length ? item[label] : max;
  }, '');
  const max = label.length >= maxLenValue.length ? label : maxLenValue;
  const span = document.createElement('span');
  span.style.visibility = 'hidden';
  span.style.position = 'absolute';
  span.style.whiteSpace = 'nowrap';
  span.innerText = max;
  document.body.appendChild(span);
  const width = span.offsetWidth + 40;
  document.body.removeChild(span);
  return width;
}

// 去除 cosmic-bi 标签
export function stripCosmicBiTags(raw: string): string {
  if (!raw) return '';
  const openTag = '<cosmic-bi>';
  const closeTag = '</cosmic-bi>';
  const start = raw.indexOf(openTag);
  const end = raw.indexOf(closeTag);
  if (start === -1 || end === -1 || end <= start + openTag.length) return raw.trim();
  return raw.slice(start + openTag.length, end).trim();
}
