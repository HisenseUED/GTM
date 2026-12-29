/*
 * @Description: GTM 业务通用格式化纯函数
 */
import dayjs from 'dayjs';
import { PERIOD_OPTIONS, PRICE_DETAIL_MAX_DAYS } from '../constants/gtm';
import type { IPeriodValue } from '../types/gtm';

// 空值占位
export const EMPTY_TEXT = '--';

/**
 * 判断值是否为空
 * @param {unknown} value 待判断的值
 * @returns {boolean} 是否为空
 */
function isEmpty(value: unknown): value is null | undefined {
  return value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value));
}

/**
 * 千分位数字
 * @param {number | null} value 数值
 * @param {number} digits 小数位
 * @returns {string} 格式化文本
 */
export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (isEmpty(value)) {
    return EMPTY_TEXT;
  }
  return value.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/**
 * 金额格式化，例如 ¥5,522
 * @param {number | null} value 金额（元）
 * @param {number} digits 小数位
 * @returns {string} 格式化文本
 */
export function formatPrice(value: number | null | undefined, digits = 0): string {
  if (isEmpty(value)) {
    return EMPTY_TEXT;
  }
  // 负数符号放在货币符号前，例如 -¥124
  return value < 0 ? `-¥${formatNumber(-value, digits)}` : `¥${formatNumber(value, digits)}`;
}

/**
 * 带符号百分比，例如 +12.4%
 * @param {number | null} value 百分比数值（12.4 表示 12.4%）
 * @param {boolean} withSign 是否带正号
 * @returns {string} 格式化文本
 */
export function formatPercent(value: number | null | undefined, withSign = true): string {
  if (isEmpty(value)) {
    return EMPTY_TEXT;
  }
  const sign = withSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * 时间格式化
 * @param {number | null} value 时间戳
 * @param {string} pattern 格式
 * @returns {string} 格式化文本
 */
export function formatTime(value: number | null | undefined, pattern = 'YYYY/MM/DD HH:mm'): string {
  if (isEmpty(value)) {
    return EMPTY_TEXT;
  }
  return dayjs(value).format(pattern);
}

/**
 * 文件大小格式化
 * @param {number} size 字节数
 * @returns {string} 格式化文本
 */
export function formatFileSize(size: number): string {
  if (size < 1024) {
    return `${size}B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)}KB`;
  }
  return `${(size / 1024 / 1024).toFixed(1)}MB`;
}

/**
 * 时间周期展示文案，例如 今日 / 近7天 / 2026年09月01日-2026年09月04日
 * @param {IPeriodValue} period 时间周期
 * @returns {string} 展示文案
 */
export function getPeriodLabel(period: IPeriodValue): string {
  if (period.type === 'custom') {
    if (!period.range) {
      return '自定义';
    }
    const [start, end] = period.range;
    return `${dayjs(start).format('YYYY年MM月DD日')}-${dayjs(end).format('YYYY年MM月DD日')}`;
  }
  return PERIOD_OPTIONS.find((item) => item.value === period.type)?.label || '';
}

/**
 * 时间周期对应的统计条数前缀，例如 今日共 / 近7日共 / 2026年09月01日-2026年09月04日 共
 * @param {IPeriodValue} period 时间周期
 * @returns {string} 前缀文案
 */
export function getPeriodCountPrefix(period: IPeriodValue): string {
  // 自定义周期带上日期范围，避免副标题只剩「共」看不出时间段
  if (period.type === 'custom') {
    return period.range ? `${getPeriodLabel(period)} 共` : '共';
  }
  const map: Record<string, string> = { today: '今日共', yesterday: '昨日共', last7: '近7日共', last30: '近30日共' };
  return map[period.type] || '共';
}

/**
 * 是否为区间周期（近7天/近30天/自定义）
 * @param {IPeriodValue} period 时间周期
 * @returns {boolean} 是否区间
 */
export function isRangePeriod(period: IPeriodValue): boolean {
  return period.type !== 'today' && period.type !== 'yesterday';
}

/**
 * 时间周期起止日期短格式 MM/dd-MM/dd，例如 11/01-11/27（竞品调价周期列，后端不返回，按筛选起止拼接）
 * @param {IPeriodValue} period 时间周期
 * @returns {string} 起止文案
 */
export function formatPeriodShortRange(period: IPeriodValue): string {
  const [start, end] = resolvePeriodRange(period);
  return `${dayjs(start).format('MM/DD')}-${dayjs(end).format('MM/DD')}`;
}

/**
 * 竞品价格明细是否改为下载 Excel：所选周期（含首尾）超过 PRICE_DETAIL_MAX_DAYS 天
 * 仅自定义周期可能超过 30 天，近7天 / 近30天始终弹窗展示
 * @param {IPeriodValue} period 时间周期
 * @returns {boolean} 是否下载
 */
export function isPriceDetailExport(period: IPeriodValue): boolean {
  if (period.type !== 'custom' || !period.range) {
    return false;
  }
  const [start, end] = period.range;
  return dayjs(end).startOf('day').diff(dayjs(start).startOf('day'), 'day') + 1 > PRICE_DETAIL_MAX_DAYS;
}

/**
 * 把时间周期换算为闭区间时间戳（北京时间自然日）
 * @param {IPeriodValue} period 时间周期
 * @param {number} now 当前时间戳
 * @returns {[number, number]} 起止时间戳
 */
export function resolvePeriodRange(period: IPeriodValue, now = Date.now()): [number, number] {
  const today = dayjs(now).startOf('day');
  switch (period.type) {
    case 'yesterday':
      // 昨日：前一自然日全天
      return [today.subtract(1, 'day').valueOf(), today.subtract(1, 'millisecond').valueOf()];
    case 'last7':
      // 近7天：含今日共 7 天
      return [today.subtract(6, 'day').valueOf(), now];
    case 'last30':
      // 近30天：含今日共 30 天
      return [today.subtract(29, 'day').valueOf(), now];
    case 'custom':
      // 自定义：闭区间
      if (period.range) {
        return [dayjs(period.range[0]).startOf('day').valueOf(), dayjs(period.range[1]).endOf('day').valueOf()];
      }
      return [today.valueOf(), now];
    default:
      // 今日：00:00 至当前时刻
      return [today.valueOf(), now];
  }
}

/**
 * 当前日期 + 星期，例如 2026-09-04 周五
 * @param {number} now 时间戳
 * @returns {string} 展示文案
 */
export function formatDateWithWeek(now = Date.now()): string {
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const date = dayjs(now);
  return `${date.format('YYYY-MM-DD')} ${weeks[date.day()]}`;
}

/**
 * 会话分组标签：今天 / 7天内 / 30天内 / YYYY-MM
 * @param {number} time 时间戳
 * @param {number} now 当前时间戳
 * @returns {string} 分组名
 */
export function getSessionGroupLabel(time: number, now = Date.now()): string {
  const diff = dayjs(now).startOf('day').diff(dayjs(time).startOf('day'), 'day');
  if (diff <= 0) {
    return '今天';
  }
  if (diff < 7) {
    return '7天内';
  }
  if (diff < 30) {
    return '30天内';
  }
  return dayjs(time).format('YYYY-MM');
}

/**
 * 拆分 AI 总结要点为「小标题 + 内容」：按第一个中文 / 英文冒号拆分，冒号归入小标题；无冒号时整句为内容
 * @param {string} point 要点文本，如「拼多多：5 项违规」
 * @returns {{ label: string; value: string }} 小标题与内容
 */
export function splitSummaryPoint(point: string): { label: string; value: string } {
  const index = point.search(/[：:]/);
  if (index < 0) {
    return { label: '', value: point };
  }
  return { label: point.slice(0, index + 1), value: point.slice(index + 1) };
}

/**
 * 拆分 AI 行动建议为「标题 + 说明」：按第一个空格或冒号拆分（如「立即处理 联系渠道商…」）；无分隔符时整句为说明
 * @param {string} text 行动建议文本
 * @returns {{ title: string; desc: string }} 标题与说明
 */
export function splitSuggestion(text: string): { title: string; desc: string } {
  const match = text.match(/^(\S+?)[\s：:]+(.+)$/);
  if (!match) {
    return { title: '', desc: text };
  }
  return { title: match[1], desc: match[2] };
}

/**
 * 明细导出文件名中的日期段：单日 YYYYMMDD，区间 YYYYMMDD-YYYYMMDD（PRD 5.1.4.4）
 * @param {IPeriodValue} period 时间周期
 * @returns {string} 日期段
 */
export function getExportDateTag(period: IPeriodValue): string {
  const fmt = 'YYYYMMDD';
  const today = dayjs();
  switch (period.type) {
    case 'yesterday':
      return today.subtract(1, 'day').format(fmt);
    case 'last7':
      return `${today.subtract(6, 'day').format(fmt)}-${today.format(fmt)}`;
    case 'last30':
      return `${today.subtract(29, 'day').format(fmt)}-${today.format(fmt)}`;
    case 'custom': {
      if (!period.range) {
        return today.format(fmt);
      }
      const [start, end] = period.range;
      const a = dayjs(start).format(fmt);
      const b = dayjs(end).format(fmt);
      return a === b ? a : `${a}-${b}`;
    }
    default:
      return today.format(fmt);
  }
}
