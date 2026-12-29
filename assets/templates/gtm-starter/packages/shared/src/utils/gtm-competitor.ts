/*
 * @Description: 竞品价格监控前后端数据转换（纯函数）：筛选入参转后端参数、后端明细转页面数据
 */
import dayjs from 'dayjs';
import { ALL_VALUE, COLOR_FILTER_CATEGORY } from '../constants/gtm';
import type {
  ApiCompetitorTimeRange,
  ICompetitorAdjust,
  ICompetitorFilter,
  ICompetitorPriceDetail,
  ICompetitorQuery,
  IApiCompetitorPriceDetailRow,
  IApiCompetitorRecord,
  PeriodType,
} from '../types/gtm';

// 前端抓取时间 → 后端枚举
const PERIOD_TO_API: Record<PeriodType, ApiCompetitorTimeRange> = {
  today: 'today',
  yesterday: 'yesterday',
  last7: 'last7days',
  last30: 'last30days',
  custom: 'custom',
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
 * 前端筛选转后端公共入参（列表接口）
 * @param {ICompetitorFilter} filter 前端筛选
 * @returns {ICompetitorQuery} 后端入参
 */
export function buildCompetitorQuery(filter: ICompetitorFilter): ICompetitorQuery {
  const query: ICompetitorQuery = { timeRange: PERIOD_TO_API[filter.period.type] };
  if (hasValue(filter.category)) {
    query.categoryName = filter.category;
  }
  if (filter.subCategories.length) {
    query.midClasses = [...filter.subCategories];
  }
  if (filter.ownModels.length) {
    query.ownModels = [...filter.ownModels];
  }
  if (filter.competitorBrands.length) {
    query.competitorBrands = [...filter.competitorBrands];
  }
  if (hasValue(filter.priceGap)) {
    query.priceGap = filter.priceGap;
  }
  if (filter.competitorModels.length) {
    query.competitorModels = filter.competitorModels;
  }
  if (hasValue(filter.channel)) {
    query.channel = filter.channel;
  }
  // 颜色仅冰箱品类生效
  if (filter.category === COLOR_FILTER_CATEGORY && filter.colors.length) {
    query.colors = [...filter.colors];
  }
  if (filter.period.type === 'custom' && filter.period.range) {
    const [start, end] = filter.period.range;
    query.startDate = dayjs(start).format(DATE_FORMAT);
    query.endDate = dayjs(end).format(DATE_FORMAT);
  }
  return query;
}

/**
 * 后端调价时间字符串转时间戳（仅用于排序展示，解析失败返回 null）
 * @param {string | null} value 时间字符串
 * @returns {number | null} 时间戳
 */
function toTimestamp(value: string | null): number | null {
  if (!value) {
    return null;
  }
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.valueOf() : null;
}

/**
 * 拼接前端侧唯一键（后端不返回 id）
 * @param {string} brand 品牌
 * @param {string} model 型号
 * @param {string} channel 渠道
 * @returns {string} 唯一键
 */
export function buildCompetitorKey(brand: string, model: string, channel: string): string {
  return `${brand}|${model}|${channel}`;
}

/**
 * 后端列表行转页面行
 * @param {IApiCompetitorRecord} row 后端列表行
 * @param {string} periodLabel 周期文案
 * @returns {ICompetitorAdjust} 页面行
 */
export function mapCompetitorRecord(row: IApiCompetitorRecord, periodLabel: string): ICompetitorAdjust {
  return {
    id: row.id,
    dayDt: row.dayDt,
    brand: row.competitorBrand,
    model: row.competitorModel,
    modelCode: row.competitorModelCode,
    spec: null,
    channel: row.channel,
    shopName: row.shopName,
    skuId: row.skuId || null,
    currentPrice: row.currentPrice,
    originPrice: row.originalPrice,
    maxPrice: row.maxPrice,
    minPrice: row.minPrice,
    avgPrice: row.avgPrice,
    fluctuation: row.priceChangePct,
    adjustTimeText: row.priceChangeTime,
    loadDt: row.loadDt,
    snapshotUrl: row.snapshotUrl,
    periodLabel,
    color: row.color || undefined,
    ownModel: row.ownModel || undefined,
    ownPrice: row.ownPrice ?? null,
    priceGap: row.priceGap ?? null,
    priceGapRate: row.priceGapRate ?? null,
  };
}

/**
 * 后端价格明细行转页面行
 * @param {IApiCompetitorPriceDetailRow} row 后端明细行
 * @returns {ICompetitorPriceDetail} 页面行
 */
export function mapCompetitorPriceDetail(row: IApiCompetitorPriceDetailRow): ICompetitorPriceDetail {
  return {
    id: `${buildCompetitorKey(row.competitorBrand, row.competitorModel, row.channel)}|${row.skuId || ''}|${row.statDate}`,
    statDate: row.statDate,
    brand: row.competitorBrand,
    model: row.competitorModel,
    channel: row.channel,
    skuId: row.skuId || null,
    shopName: row.shopName || null,
    finalPrice: row.dailyPrice,
    originPrice: row.originalPrice,
    fluctuation: row.priceChangePct,
    adjustTimeText: row.priceChangeTime,
  };
}

export { toTimestamp as parseCompetitorTimeText };
