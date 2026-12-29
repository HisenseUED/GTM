import dayjs from 'dayjs';
import type { ManipulateType } from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import utc from 'dayjs/plugin/utc';
import { QUICK_GET_TIME, QUICK_PREDICT_TIME, TIME_TYPE, DATE_FORMAT, type GranularityLabel } from '@chatbi/shared/constants/enum';
import { getDefaultTime } from '@chatbi/shared/constants/dashboard';
dayjs.extend(isoWeek);
dayjs.extend(advancedFormat);
dayjs.extend(utc);

/** 将 dayjs 对象格式化为零填充周日期字符串 YYYY-W##（dayjs 原生 W token 不补零） */
export function formatWeekDate(dateObj: dayjs.Dayjs): string {
  return `${dateObj.year()}-W${String(dateObj.isoWeek()).padStart(2, '0')}`;
}

export function getCurrentDate(format: string = 'YYYY-MM-DD') {
  return dayjs().format(format);
}
// 日期格式化
export function formatDate(date: Date, format: string = 'YYYY-MM-DD') {
  return dayjs(date).format(format);
}
// 日期字符串解析（formatDate的反操作）
export function parseDate(dateString: string, format: string = 'YYYY-MM-DD'): Date | null {
  const parsed = dayjs(dateString, format);
  return parsed.isValid() ? parsed.toDate() : null;
}
// 时间戳日期格式化（毫秒级）
export function formatTimestampDate(timestamp: number, format: string = 'YYYY-MM-DD') {
  return dayjs(timestamp).format(format);
}

/**
 * 带偏移量的后端 ISO 时间串，如 2026-09-19T06:32:43.778+08:00 / 2026-09-19 06:32:43+0800
 * 捕获组 1 为墙上时间部分，捕获组 2 为偏移量部分
 */
const SERVER_ISO_WITH_OFFSET = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?)([+-]\d{2}:?\d{2})$/;

/**
 * 解析后端返回的时间值，统一得到本地时区的 dayjs 对象
 *
 * 后端 createDate / updateDate 返回形如 2026-09-19T06:32:43.778+08:00 的串，
 * 但其墙上时间实际是 UTC 时刻，`+08:00` 只是固定拼接的偏移量，并没有把时间换算到东八区。
 * 按标准 ISO 语义解析会得到比真实时间早 8 小时的瞬间，因此这里对「带偏移量的字符串」
 * 剥掉偏移量后按 UTC 解析，再转回浏览器本地时区。
 *
 * 其余输入保持 dayjs 默认行为：
 * - 毫秒时间戳 / Date（前端自己产生的时间，本身就是本地时刻）
 * - 以 Z 结尾的标准 UTC 串
 * - 不含时区信息的串（按本地时间解析）
 *
 * 注意：这是对后端时间序列化缺陷的前端补偿。后端若改为输出真实偏移量，必须同步移除此处的补偿逻辑。
 */
export function parseServerDate(dateInput: string | number | Date): dayjs.Dayjs {
  if (typeof dateInput === 'string') {
    const matched = SERVER_ISO_WITH_OFFSET.exec(dateInput.trim());
    if (matched) return dayjs.utc(matched[1]).local();
  }
  return dayjs(dateInput);
}

/**
 * 问答时间格式化（用于回答底部操作区的时间展示）
 * 兼容后端 createDate 的 ISO 字符串（如 2026-09-18T08:41:14.350+08:00）与毫秒时间戳
 * 无效值返回空串，由调用方决定不渲染
 */
export function formatAnswerTime(
  dateInput: string | number | Date | null | undefined,
  format: string = 'MM月DD日 HH:mm',
): string {
  if (!dateInput) return '';
  const parsed = parseServerDate(dateInput);
  return parsed.isValid() ? parsed.format(format) : '';
}

/**
 * 解析本次问答耗时（秒），供思考过程折叠框的「已完成 X分X秒」展示
 *
 * 数据来源有两处，单位不同，统一在此归一化：
 * - SSE end 事件的 elapsed_seconds：秒（可能带小数），优先取用
 * - SSE end 事件 / getHistory 历史记录的 costTime：毫秒
 *
 * 无有效值时返回 undefined，由调用方决定不渲染。
 */
export function resolveElapsedSeconds(elapsedSeconds?: unknown, costTime?: unknown): number | undefined {
  if (typeof elapsedSeconds === 'number' && Number.isFinite(elapsedSeconds) && elapsedSeconds >= 0) {
    return elapsedSeconds;
  }
  if (typeof costTime === 'number' && Number.isFinite(costTime) && costTime >= 0) {
    return costTime / 1000;
  }
  return undefined;
}

// 秒级时间戳日期格式化
export function formatSecondsTimestamp(timestamp: number, format: string = 'YYYY-MM-DD') {
  return dayjs(timestamp * 1000).format(format);
}


//判断日期字符串是否有效
export function isValidDate(dateString: string, format: string = 'YYYY-MM-DD') {
  // 使用dayjs解析日期，验证是否有效且与输入一致
  const parsed = dayjs(dateString, format);
  return parsed.isValid() && parsed.format(format) === dateString;
}

// 使用dayjs获取日期的时间戳（替代 new Date(dateString || 0).getTime()）
export function getDateTimestamp(dateInput: string | number | Date | null | undefined): number {
  if (!dateInput) {
    return dayjs(0).valueOf();
  }
  return dayjs(dateInput).valueOf();
}

// 根据输入字符串获取起始和结束时间
export function getDateRange(period: string, format: string): { startDate: string; endDate: string } {
  console.log('getDateRange', period, format);
  const now = dayjs();
  let start: dayjs.Dayjs;
  let end: dayjs.Dayjs;

  switch (period) {
    case QUICK_GET_TIME.LAST_30_DAYS.label:
      // 结束时间是昨天
      end = now.clone().subtract(1, 'day').endOf('day');
      // 开始时间是昨天往前推30天
      start = end.clone().subtract(29, 'day').startOf('day');
      break;
    case QUICK_GET_TIME.LAST_MONTH.label:
      end = now.clone().subtract(1, 'month').endOf('month');
      start = now.clone().subtract(1, 'month').startOf('month');
      break;
    case QUICK_GET_TIME.LAST_7_DAYS.label:
      end = now.clone().subtract(1, 'day').endOf('day');
      start = now.clone().subtract(7, 'day').startOf('day');
      break;
    case QUICK_GET_TIME.LAST_WEEK.label:
      // 获取当前是周几（0-6，0是周日）
      const dayOfWeek = now.day();
      // 计算上周日的日期（距离今天的天数）
      const daysToLastSunday = dayOfWeek === 0 ? 7 : dayOfWeek;
      end = now.clone().subtract(daysToLastSunday, 'day').endOf('day');
      // 计算上周一的日期（上周日减去6天）
      start = end.clone().subtract(6, 'day').startOf('day');
      break;
    case QUICK_GET_TIME.YESTERDAY.label:
      end = now.clone().subtract(1, 'day').endOf('day');
      start = now.clone().subtract(1, 'day').startOf('day');
      break;
    case QUICK_GET_TIME.LAST_12_WEEKS.label:
      // 本周不算，从上周开始倒推12周
      end = now.clone().subtract(1, 'week').startOf('isoWeek');
      start = now.clone().subtract(12, 'week').startOf('isoWeek');
      break;
    case QUICK_GET_TIME.LAST_4_WEEKS.label:
      // 本周不算，从上周开始倒推4周
      end = now.clone().subtract(1, 'week').startOf('isoWeek');
      start = now.clone().subtract(4, 'week').startOf('isoWeek');
      break;
    case QUICK_GET_TIME.LAST_12_MONTHS.label:
      // 本月不算，从上月开始倒推12个月
      end = now.clone().subtract(1, 'month').endOf('month');
      start = now.clone().subtract(12, 'month').startOf('month');
      break;
    case QUICK_GET_TIME.LAST_YEAR.label:
      end = now.clone().subtract(1, 'year').endOf('year');
      start = now.clone().subtract(1, 'year').startOf('year');
      break;
    // 快捷预测时间选项
    case QUICK_PREDICT_TIME.FUTURE_15_DAYS.label:
      // 未来15天：今天开始算15天
      start = now.clone().startOf('day');
      end = now.clone().add(14, 'day').endOf('day');
      break;
    case QUICK_PREDICT_TIME.NEXT_MONTH.label:
      // 下个月：下个月的起始、结束日期
      start = now.clone().add(1, 'month').startOf('month');
      end = now.clone().add(1, 'month').endOf('month');
      break;
    case QUICK_PREDICT_TIME.TOMORROW.label:
      // 明天：起始、结束日期都是明天
      start = now.clone().add(1, 'day').startOf('day');
      end = now.clone().add(1, 'day').endOf('day');
      break;
    case QUICK_PREDICT_TIME.FUTURE_12_WEEKS.label:
      // 未来12周：本周开始算12周
      start = now.clone().startOf('isoWeek');
      end = now.clone().add(11, 'week').startOf('isoWeek');
      break;
    case QUICK_PREDICT_TIME.FUTURE_4_WEEKS.label:
      // 未来4周：本周开始算四周
      start = now.clone().startOf('isoWeek');
      end = now.clone().add(3, 'week').startOf('isoWeek');
      break;
    case QUICK_PREDICT_TIME.NEXT_WEEK.label:
      // 下周：下周的起始、结束时间
      start = now.clone().add(1, 'week').startOf('isoWeek');
      end = now.clone().add(1, 'week').startOf('isoWeek');
      break;
    case QUICK_PREDICT_TIME.FUTURE_12_MONTHS.label:
      // 未来12月:本月开始算12个月
      start = now.clone().startOf('month');
      end = now.clone().add(11, 'month').endOf('month');
      break;
    case QUICK_PREDICT_TIME.NEXT_YEAR.label:
      // 明年：下一年
      start = now.clone().add(1, 'year').startOf('year');
      end = now.clone().add(1, 'year').endOf('year');
      break;
    default:
      end = now.endOf('day');
      start = now.startOf('day');
  }
  // 周粒度需要零填充 YYYY-W## 格式（dayjs 原生 W token 不补零）
  const isWeekFormat = format === DATE_FORMAT[TIME_TYPE.WEEK.value as keyof typeof DATE_FORMAT];
  return {
    startDate: isWeekFormat ? formatWeekDate(start) : start.format(format),
    endDate: isWeekFormat ? formatWeekDate(end) : end.format(format),
  };
}

// 计算时间差
export function calculateTimeDiff(
  attributionTime: any,
  attributionTab: string,
): { timeDiff: number; timeUnit: ManipulateType | undefined } {
  // 计算时间差
  let timeDiff = 7; // 默认7天
  let timeUnit: ManipulateType = 'day'; // 默认天

  if (attributionTime && attributionTime.startDate && attributionTime.endDate) {
    const attributionStart = getDateObj(attributionTab, attributionTime.startDate);
    const attributionEnd = getDateObj(attributionTab, attributionTime.endDate);
    switch (attributionTab) {
      case TIME_TYPE.DAY.value:
        // 按天计算时间差
        timeDiff = attributionEnd.diff(attributionStart, 'day') + 1;
        timeUnit = 'day';
        break;
      case TIME_TYPE.WEEK.value:
        // 按周计算时间差
        timeDiff = attributionEnd.diff(attributionStart, 'week') + 1;
        timeUnit = 'week';
        break;
      case TIME_TYPE.MONTH.value:
        // 按月计算时间差
        timeDiff = attributionEnd.diff(attributionStart, 'month') + 1;
        timeUnit = 'month';
        break;
      default:
        timeDiff = 7;
        timeUnit = 'day';
    }
  }

  return { timeDiff, timeUnit };
}
//根据按日，按周，按月获取日期格式化字符串
export function getDateFormat(type: string) {
  let formatStr = DATE_FORMAT[type as keyof typeof DATE_FORMAT] || DATE_FORMAT.DAY;
  return formatStr;
}
//根据按日，按周，按月获取日期对象
export function getDateObj(type: string, date: string) {
  // console.log('getDateObj', type, date);
  let dateObj: dayjs.Dayjs;
  if (type === TIME_TYPE.WEEK.value) {
    const [yearStr, weekStr] = date.split('-W');
    dateObj = dayjs().year(Number(yearStr)).isoWeek(Number(weekStr)).startOf('week');
  } else {
    dateObj = dayjs(date);
  }
  return dateObj;
}

/** 获取某月月首本地时间戳（该月1日 00:00:00.000） */
export function getMonthStartTimestamp(input: string | number | Date | dayjs.Dayjs): number {
  return dayjs(input).startOf('month').valueOf();
}

/**
 * 解析监控页面 URL 参数，返回初始粒度和时间
 * 用于监控推送链接跳转到"我的监控"页面时初始化时间筛选区
 */
const VALID_GRANULARITIES = new Set<string>([TIME_TYPE.DAY.value, TIME_TYPE.WEEK.value, TIME_TYPE.MONTH.value]);

export function parseMonitorUrlParams(
  granularityParam: string | undefined,
  timeParam: number,
): { granularity: GranularityLabel; time: string } {
  if (granularityParam && timeParam && VALID_GRANULARITIES.has(granularityParam)) {
    return {
      granularity: granularityParam as GranularityLabel,
      time: formatSecondsTimestamp(timeParam, getDateFormat(granularityParam)),
    };
  }
  return {
    granularity: TIME_TYPE.DAY.value,
    time: getDefaultTime(TIME_TYPE.DAY.value),
  };
}

/** 获取某月月末本地时间戳（该月最后一天 23:59:59.999） */
export function getMonthEndTimestamp(input: string | number | Date | dayjs.Dayjs): number {
  return dayjs(input).endOf('month').valueOf();
}
