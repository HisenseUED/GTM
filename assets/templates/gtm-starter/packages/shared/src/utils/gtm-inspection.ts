/*
 * @Description: 我品价格巡检前后端数据转换（纯函数）：筛选入参转后端参数、后端明细/活动转页面数据
 */
import dayjs from 'dayjs';
import { ALL_VALUE, COLOR_FILTER_CATEGORY, PROCESS_STATUS_MAP, WARN_LEVEL_MAP } from '../constants/gtm';
import { formatPercent, formatPrice } from './gtm-format';
import type {
  ApiAlertLevel,
  ApiProcessStatus,
  IActivity,
  IActivityForm,
  IApiActivity,
  IEvidenceDetail,
  IApiActivityForm,
  IApiEvidence,
  IApiInspectionRow,
  IApiInspectionSummary,
  IInspectionFilter,
  IInspectionQuery,
  IInspectionRow,
  IInspectionStat,
  IPriceBreakdown,
  PeriodType,
  ProcessStatus,
  WarnLevel,
} from '../types/gtm';

// 前端预警等级 → 后端枚举（前端 normal 为「一般」，ok 为「正常」）
const LEVEL_TO_API: Record<WarnLevel, ApiAlertLevel> = {
  serious: 'SEVERE',
  urgent: 'URGENT',
  normal: 'GENERAL',
  ok: 'NORMAL',
};

// 后端预警等级 → 前端枚举
const API_TO_LEVEL: Record<ApiAlertLevel, WarnLevel> = {
  SEVERE: 'serious',
  URGENT: 'urgent',
  GENERAL: 'normal',
  NORMAL: 'ok',
};

// 前端处理状态 → 后端枚举
const STATUS_TO_API: Record<ProcessStatus, ApiProcessStatus> = {
  pending: 'OPEN',
  processing: 'PROCESSING',
  processed: 'DONE',
  ignored: 'IGNORED',
};

// 后端处理状态 → 前端枚举
const API_TO_STATUS: Record<ApiProcessStatus, ProcessStatus> = {
  OPEN: 'pending',
  PROCESSING: 'processing',
  DONE: 'processed',
  IGNORED: 'ignored',
};

// 前端抓取时间 → 后端枚举
const PERIOD_TO_API: Record<PeriodType, string> = {
  today: 'TODAY',
  yesterday: 'YESTERDAY',
  last7: 'LAST_7',
  last30: 'LAST_30',
  custom: 'CUSTOM',
};

// 日期格式
const DATE_FORMAT = 'YYYY-MM-DD';

/**
 * 是否选择了具体值（排除空值与「全部」）
 * @param {string} value 筛选值
 * @returns {boolean} 是否有效
 */
function hasValue(value: string | undefined): value is string {
  return !!value && value !== ALL_VALUE;
}

/**
 * 前端筛选转后端公共入参（page / summary 共用）
 * 选择活动后后端忽略抓取时间，这里不再传 period
 * @param {IInspectionFilter} filter 前端筛选
 * @returns {IInspectionQuery} 后端入参
 */
export function buildInspectionQuery(filter: IInspectionFilter): IInspectionQuery {
  const query: IInspectionQuery = {};
  if (filter.channels.length) {
    query.channels = [...filter.channels];
  }
  if (hasValue(filter.category)) {
    query.productGroup = filter.category;
  }
  if (filter.subCategories.length) {
    query.midClasses = [...filter.subCategories];
  }
  if (filter.warnLevels.length) {
    query.levels = filter.warnLevels.map((level) => LEVEL_TO_API[level]);
  }
  if (filter.processStatus !== ALL_VALUE) {
    query.processStatus = STATUS_TO_API[filter.processStatus];
  }
  if (hasValue(filter.shopName)) {
    query.shopName = filter.shopName;
  }
  if (filter.models.length) {
    query.models = [...filter.models];
  }
  // 颜色仅冰箱品类生效
  if (filter.category === COLOR_FILTER_CATEGORY && filter.colors.length) {
    query.colors = [...filter.colors];
  }
  if (hasValue(filter.activityId)) {
    query.activityId = filter.activityId;
    return query;
  }
  query.period = PERIOD_TO_API[filter.period.type];
  if (filter.period.type === 'custom' && filter.period.range) {
    const [start, end] = filter.period.range;
    query.startDate = dayjs(start).format(DATE_FORMAT);
    query.endDate = dayjs(end).format(DATE_FORMAT);
  }
  return query;
}

/**
 * 价差率转百分数（后端为小数，前端展示不再乘 100）
 * @param {number | null} rate 价差率小数
 * @returns {number | null} 百分数
 */
function toPercent(rate: number | null): number | null {
  return rate === null || rate === undefined ? null : Number((rate * 100).toFixed(2));
}

/**
 * 后端明细行转页面行
 * @param {IApiInspectionRow} row 后端明细行
 * @returns {IInspectionRow} 页面行
 */
export function mapInspectionRow(row: IApiInspectionRow): IInspectionRow {
  return {
    id: row.id,
    skuId: row.skuId,
    model: row.model,
    channel: row.channel,
    shopName: row.shopName,
    pagePrice: row.pagePrice,
    finalPrice: row.lowHandPrice,
    basePrice: row.basePrice,
    priceDiff: row.priceDiff,
    priceDiffRate: toPercent(row.priceDiffRate),
    level: row.alertLevel ? API_TO_LEVEL[row.alertLevel] : null,
    status: row.processStatus ? API_TO_STATUS[row.processStatus] : null,
    salesVolume: row.dealQty,
    salesAmount: row.dealAmt,
    dataDate: dayjs(row.dayDt).valueOf(),
    color: row.color || undefined,
    prevBasePrice: row.prevBasePrice,
  };
}

// 预警等级排序权重：严重 → 紧急 → 一般 → 正常 → 无等级
const LEVEL_RANK: Record<WarnLevel, number> = { serious: 0, urgent: 1, normal: 2, ok: 3 };
// 无等级行的排序权重（排在最后）
const NO_LEVEL_RANK = 4;

/**
 * 获取行的预警等级排序权重
 * @param {IInspectionRow} row 行
 * @returns {number} 权重，越小越靠前
 */
function getLevelRank(row: IInspectionRow): number {
  return row.level ? LEVEL_RANK[row.level] : NO_LEVEL_RANK;
}

/**
 * 按权重稳定排序（权重相同保持原顺序）
 * @param {T[]} list 列表
 * @param {(item: T) => number} getRank 取权重
 * @returns {T[]} 排序后的新列表
 */
function sortByRank<T>(list: T[], getRank: (item: T) => number): T[] {
  return list
    .map((item, index) => ({ item, index, rank: getRank(item) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => item);
}

/**
 * 当页内按型号、渠道分组并按预警等级排序（合并单元格依赖同型号同渠道的行相邻）
 * - 组内：严重 → 紧急 → 一般 → 正常 → 无等级，同等级保持后端顺序
 * - 分组：型号组、渠道组按组内最高等级排序，同等级按首次出现的先后
 * @param {IInspectionRow[]} rows 当页行
 * @returns {IInspectionRow[]} 重排后的行
 */
export function groupRowsByModelChannel(rows: IInspectionRow[]): IInspectionRow[] {
  const groups = new Map<string, Map<string, IInspectionRow[]>>();
  rows.forEach((row) => {
    if (!groups.has(row.model)) {
      groups.set(row.model, new Map());
    }
    const channels = groups.get(row.model) as Map<string, IInspectionRow[]>;
    if (!channels.has(row.channel)) {
      channels.set(row.channel, []);
    }
    (channels.get(row.channel) as IInspectionRow[]).push(row);
  });
  // 型号组：渠道组内按等级排序，渠道组按组内最高等级排序
  const modelGroups = Array.from(groups.values()).map((channels) =>
    sortByRank(
      Array.from(channels.values()).map((list) => sortByRank(list, getLevelRank)),
      (list) => getLevelRank(list[0]),
    ).flat(),
  );
  // 型号组按组内最高等级排序
  return sortByRank(modelGroups, (list) => getLevelRank(list[0])).flat();
}

/**
 * 后端表头统计转页面统计（前端 normal 为「一般」）
 * @param {IApiInspectionSummary} summary 后端统计
 * @returns {IInspectionStat} 页面统计
 */
export function mapInspectionStat(summary: IApiInspectionSummary): IInspectionStat {
  return {
    serious: summary.severe,
    urgent: summary.urgent,
    normal: summary.general,
    pending: summary.pending,
  };
}

/**
 * 我品价格详情指标卡（PRD V1.1）：到手价 / 月度底价 / 价差 / 价差率（价差为负时标红）
 * @param {number | null} finalPrice 到手价
 * @param {number | null} basePrice 月度底价
 * @param {number | null} rate 价差率（%）
 * @returns {IEvidenceDetail['metrics']} 指标卡
 */
export function buildOwnPriceMetrics(
  finalPrice: number | null,
  basePrice: number | null,
  rate: number | null,
): IEvidenceDetail['metrics'] {
  const diff = finalPrice === null || basePrice === null ? null : finalPrice - basePrice;
  return [
    { label: '到手价', value: formatPrice(finalPrice), highlight: false },
    { label: '月度底价', value: formatPrice(basePrice), highlight: false },
    {
      label: '价差 / 价差率',
      value: diff === null ? '--' : `${formatPrice(diff)} / ${formatPercent(rate)}`,
      highlight: (diff || 0) < 0,
    },
  ];
}

/**
 * 价格构成：页面价格 − 优惠 / 券 / 补贴 = 到手价（任一价格缺失时优惠为空）
 * @param {number | null} pagePrice 页面价格
 * @param {number | null} finalPrice 到手价
 * @returns {IPriceBreakdown} 价格构成
 */
export function buildPriceBreakdown(pagePrice: number | null, finalPrice: number | null): IPriceBreakdown {
  const discount = pagePrice === null || finalPrice === null ? null : Math.max(0, pagePrice - finalPrice);
  return { pagePrice, discount, finalPrice };
}

/**
 * 后端我品证据链转弹窗证据链
 * @param {IApiEvidence} data 后端证据链
 * @returns {IEvidenceDetail} 弹窗证据链
 */
export function mapInspectionEvidence(data: IApiEvidence): IEvidenceDetail {
  const level = data.alertLevel ? API_TO_LEVEL[data.alertLevel] : null;
  const priceDiffRate = toPercent(data.priceDiffRate);
  const { integrity } = data;
  return {
    skuId: data.skuId,
    title: `${level ? WARN_LEVEL_MAP[level].label : '正常'} · 价格详情`,
    level,
    model: data.model,
    channel: data.channel,
    channelShop: `${data.channel} · ${data.shopName}`,
    metrics: buildOwnPriceMetrics(data.lowHandPrice, data.basePrice, priceDiffRate),
    priceBreakdown: buildPriceBreakdown(data.pagePrice, data.lowHandPrice),
    processStatusText: data.processStatus ? PROCESS_STATUS_MAP[API_TO_STATUS[data.processStatus]].label : '--',
    productUrl: data.productUrl || null,
    captureTime: dayjs(data.loadDt).valueOf(),
    screenshotUrl: data.snapshotPicUrl || '',
    compositions: [
      { label: '页面价格', value: formatPrice(data.pagePrice) },
      { label: '到手价', value: formatPrice(data.lowHandPrice) },
    ],
    checks: [
      { label: '页面截图', passed: integrity?.screenshot === 'PRESENT' },
      { label: '数据明细', passed: integrity?.dataDetail === 'PRESENT' },
      { label: '规则命中', passed: integrity?.ruleHit === 'PRESENT' },
      { label: '抓取时间戳', passed: integrity?.captureTime === 'PRESENT' },
    ],
    trend: data.basePriceTrend,
    shopName: data.shopName,
    shopUrl: data.shopUrl || null,
  };
}

/**
 * 后端活动转页面活动
 * @param {IApiActivity} activity 后端活动
 * @returns {IActivity} 页面活动
 */
export function mapActivity(activity: IApiActivity): IActivity {
  return {
    id: activity.activityId,
    name: activity.name,
    category: activity.productGroup,
    midClass: activity.midClass,
    startDate: activity.startDate,
    endDate: activity.endDate,
    modelCount: activity.modelCount,
  };
}

/**
 * 新建活动表单转后端入参
 * @param {IActivityForm} form 页面表单
 * @returns {IApiActivityForm} 后端入参
 */
export function buildActivityForm(form: IActivityForm): IApiActivityForm {
  const [start, end] = form.range || [0, 0];
  return {
    name: form.name.trim(),
    productGroup: form.category,
    midClass: form.midClass,
    models: form.models,
    startDate: dayjs(start).format(DATE_FORMAT),
    endDate: dayjs(end).format(DATE_FORMAT),
  };
}
