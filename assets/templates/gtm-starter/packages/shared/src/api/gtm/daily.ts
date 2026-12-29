/*
 * @Description: 每日重点工作接口
 * 核心指标 / 违规概览 / 我品预警 / 竞品调价 / 忽略预警 已对接真实后端（接口文档 GTM-20261117），不再走 mock；
 * AI 总结后端暂未实现，仍受 VITE_GTM_USE_MOCK 控制。
 * 后端路径为 /gtm/daily/*，前端统一加 /gtm/gtm-backed 前缀，由 Nginx / dev proxy 去掉该前缀后转发。
 */
import type {
  IAdjustStat,
  IAiSummary,
  IApiIgnoreResult,
  ICoreMetrics,
  IDailyCompetitorAdjust,
  IDailyFilter,
  IPriceWarning,
  IViolationOverview,
  IWarnLevelStat,
} from '../../types/gtm';
import type { ILaunchFilter, ILaunchRow, LaunchDateRange } from '../../types/gtm-pages';
import { getLaunchListApi } from './launch';
import { USE_GTM_MOCK, USE_GTM_MOCK_EMPTY, gtmRequest, mockSuccess, unwrap } from './request';

// GTM 后端每日重点工作接口前缀
const DAILY_URL_PREFIX = '/gtm/gtm-backed/gtm/daily';

/** 我品价格预警结果 */
export interface IPriceWarningResult {
  list: IPriceWarning[];
  total: number;
  stat: IWarnLevelStat;
}

/** 竞品调价提醒结果 */
export interface ICompetitorAdjustResult {
  list: IDailyCompetitorAdjust[];
  total: number;
  stat: IAdjustStat;
}

/**
 * 获取工作总览 AI 总结（后端暂未实现，仍走 mock）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<IAiSummary>} AI 总结
 */
export function getDailySummaryApi(filter: IDailyFilter): Promise<IAiSummary> {
  if (USE_GTM_MOCK_EMPTY) {
    // 空数据调试：AI 总结为空
    return unwrap(mockSuccess<IAiSummary>(null as unknown as IAiSummary));
  }
  if (USE_GTM_MOCK) {
    return unwrap(
      mockSuccess<IAiSummary>(
        {
          generatedAt: Date.now(),
          cards: [
            {
              key: 'price',
              label: '重点关注',
              title: '价格异常',
              tagType: 'error',
              content: '今日全渠道价格巡检完成率98.7%，发现价格异常12项，其中严重违规3项集中在拼多多渠道。',
              points: [
                '拼多多：5 项违规，2 项严重破价',
                '京东：3 项违规，1 项促销价差过大',
                '天猫：2 项违规，均为优惠券叠用',
                '抖音：2 项违规，直播间补贴超范围',
              ],
            },
            {
              key: 'market',
              label: '市场动态',
              title: '竞品调价',
              tagType: 'warning',
              content:
                'TCL 65Q9L PRO降价12.3%需重点关注，与我品65E7Q价差缩小至¥217。近3日TCL销量环比上升23.4%，我品对应型号销量下滑8.6%。',
              points: ['降价幅度最大：TCL 65Q9L PRO（-12.3%）', '对我冲击最强：65E7Q（销量 -8.6%）'],
            },
            {
              key: 'newProduct',
              label: '新品检测',
              title: '竞品上新',
              tagType: 'success',
              content: '竞品新品上架3款，核心传播集中于超薄嵌入与净味除菌。电视品类2款、冰箱1款，均瞄准中高端价格带。',
              points: [
                'TCL 65Q9L PRO：Mini LED · 首发 ¥5,522',
                '美的 鲜净感508 Ultra：超薄嵌入 · 首发 ¥8,999',
                '小米 S Pro 65 2026款：性价比 · 首发 ¥4,199',
              ],
            },
          ],
          suggestions: [],
          followUps: ['拼多多破价处理方案', 'TCL降价影响评估', '新品竞品卖点对比？'],
        },
        900,
      ),
    );
  }
  return unwrap(gtmRequest<IAiSummary>({ url: `${DAILY_URL_PREFIX}/summary`, method: 'post', data: filter }));
}

/**
 * 获取核心指标
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<ICoreMetrics>} 核心指标
 */
export function getCoreMetricsApi(filter: IDailyFilter): Promise<ICoreMetrics> {
  return unwrap(gtmRequest<ICoreMetrics>({ url: `${DAILY_URL_PREFIX}/core-metrics`, method: 'post', data: filter }));
}

/**
 * 获取价格违规概览（趋势 + 渠道分布）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<IViolationOverview>} 违规概览
 */
export function getViolationOverviewApi(filter: IDailyFilter): Promise<IViolationOverview> {
  return unwrap(
    gtmRequest<IViolationOverview>({ url: `${DAILY_URL_PREFIX}/violation-overview`, method: 'post', data: filter }),
  );
}

/**
 * 获取我品价格预警（严重级 Top5 + 三级计数）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<IPriceWarningResult>} 预警结果
 */
export function getPriceWarningsApi(filter: IDailyFilter): Promise<IPriceWarningResult> {
  return unwrap(
    gtmRequest<IPriceWarningResult>({ url: `${DAILY_URL_PREFIX}/price-warnings`, method: 'post', data: filter }),
  );
}

/**
 * 获取竞品调价提醒（波动超阈值 Top30 + 涨跌计数）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<ICompetitorAdjustResult>} 调价结果
 */
export function getCompetitorAdjustsApi(filter: IDailyFilter): Promise<ICompetitorAdjustResult> {
  return unwrap(
    gtmRequest<ICompetitorAdjustResult>({
      url: `${DAILY_URL_PREFIX}/competitor-adjusts`,
      method: 'post',
      data: filter,
    }),
  );
}

/**
 * 忽略预警（单向操作，无恢复接口；非待处理、无等级、已忽略的行返回 409）
 * 注意：/gtm/inspection/ignore 是另一个功能的占位接口，不要使用
 * @param {string} id 预警业务键（明细行 id）
 * @returns {Promise<IApiIgnoreResult>} 忽略结果
 */
export function ignoreWarningApi(id: string): Promise<IApiIgnoreResult> {
  return unwrap(
    gtmRequest<IApiIgnoreResult>({ url: '/gtm/gtm-backed/gtm/inspection/alert-ignore', method: 'post', data: { id } }),
  );
}

/** 竞品上新提醒结果 */
export interface INewProductResult {
  list: ILaunchRow[];
  /** 统计周期内新增款数 */
  total: number;
}

// 每日重点工作时间周期 → 竞品上新上市日期范围
const PERIOD_TO_LAUNCH_RANGE: Record<IDailyFilter['period']['type'], LaunchDateRange> = {
  today: 'today',
  yesterday: 'yesterday',
  last7: '7d',
  last30: '30d',
  custom: 'custom',
};
// 每日重点工作最多展示的上新条数
const DAILY_LAUNCH_LIMIT = 5;
/**
 * 获取竞品上新提醒（V1.1 新增，与竞品上新提醒页同源；后端暂未提供，仅设计演示 / mock 模式可用）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<INewProductResult>} 上新结果（最多 5 条，total 为统计周期内总条数）
 */
export function getNewProductsApi(filter: IDailyFilter): Promise<INewProductResult> {
  if (USE_GTM_MOCK) {
    const launchFilter: ILaunchFilter = {
      category: 'all',
      subCategories: [],
      channels: [],
      brands: [],
      dateRange: PERIOD_TO_LAUNCH_RANGE[filter.period.type],
      customRange: filter.period.range,
    };
    return getLaunchListApi(launchFilter, 1, DAILY_LAUNCH_LIMIT).then((page) => ({ list: page.list, total: page.total }));
  }
  return unwrap(
    gtmRequest<INewProductResult>({ url: `${DAILY_URL_PREFIX}/new-products`, method: 'post', data: filter }),
  );
}
