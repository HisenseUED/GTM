/*
 * @Description: 竞品价格监控接口
 * 列表/价格明细已对接真实后端（接口文档 2026-11-18），路径暂定走 /api/v1/dashboard/*（文档标注与前端路由待最终对齐）。
 * AI 总结后端暂未实现，仍受 VITE_GTM_USE_MOCK 控制。
 */
import { ALL_VALUE, EXPORT_MAX_ROWS, MOCK_COMPETITOR_BRANDS, PRESET_FRIDGE_COLORS } from '../../constants/gtm';
import { buildCompetitorQuery, mapCompetitorPriceDetail, mapCompetitorRecord } from '../../utils/gtm-competitor';
import { formatPeriodShortRange } from '../../utils/gtm-format';
import type {
  IAiSummary,
  IApiCompetitorBrandOption,
  IApiCompetitorModelOption,
  IApiCompetitorPage,
  IApiCompetitorPriceDetailPage,
  IApiOwnModelOption,
  ICompetitorAdjust,
  ICompetitorFilter,
  ICompetitorPriceDetail,
  IOption,
  IPageResult,
  IPeriodValue,
} from '../../types/gtm';
import { DEMO_FRIDGE_COMPETITORS, DEMO_FRIDGE_MODELS } from './demo-api';
import { COMPETITOR_MODELS, OWN_MODELS } from './mock-data';
import { USE_GTM_MOCK, gtmDownload, gtmRequest, mockSuccess, unwrap } from './request';
import type { IGtmDownload } from './request';

// 后端竞品价格监控接口前缀（文档标注的 /api/v1/dashboard，待与前端路由方案最终对齐）
const COMPETITOR_URL_PREFIX = '/gtm/gtm-backed/api/v1/dashboard';

/**
 * 获取竞品 AI 总结（后端暂未实现，仍走 mock）
 * @param {ICompetitorFilter} filter 筛选条件
 * @returns {Promise<IAiSummary>} AI 总结
 */
export function getCompetitorSummaryApi(filter: ICompetitorFilter): Promise<IAiSummary> {
  if (USE_GTM_MOCK) {
    return unwrap(
      mockSuccess<IAiSummary>(
        {
          generatedAt: Date.now(),
          cards: [
            {
              key: 'down',
              label: '重点风险',
              title: '竞品破价',
              tagType: 'error',
              content: '发现 2 款竞品大幅降价，与我品高端型号价差显著缩小。',
              points: [
                'TCL 65Q9L PRO 拼多多到手价下调 12.3%，与 65E7Q 价差缩小至 ¥217',
                '小米 S Pro 65 抖音直播间降价 8.6%',
              ],
            },
            {
              key: 'diff',
              label: '观察预警',
              title: '价差波动',
              tagType: 'warning',
              content: '3 款竞品需持续观察价差与销量分流情况。',
              points: ['创维 75A7H PRO 价差波动 5.2%', '康佳 65G7 Pro 京东券后价波动 6.1%'],
            },
            {
              key: 'sales',
              label: '趋势提示',
              title: '销量分流',
              tagType: 'info',
              content: '头部竞品以价换量迹象明显，我品中端型号承压。',
              points: [
                'TCL 65Q9L PRO：降价后近 3 日销量环比 +23.4%',
                '65E7Q：同期销量 -8.6%，中端价格带分流明显',
                '趋势：高端线竞争加剧，需关注价差与销量联动',
              ],
            },
          ],
          suggestions: [
            '立即评估 65E7Q 在拼多多渠道的跟价必要性',
            '重点跟踪 TCL 降价后 3 日销量分流数据',
            '策略调整 强化 Mini LED 卖点传播，避免直接价格战',
            '长期优化 建立竞品调价分级预警与跟价决策机制',
          ],
          followUps: ['TCL降价影响评估', '竞品降价应对策略', '65E7Q底价调整评估'],
        },
        900,
      ),
    );
  }
  return unwrap(gtmRequest<IAiSummary>({ url: `${COMPETITOR_URL_PREFIX}/ai-summary`, method: 'post', data: filter }));
}

/**
 * 获取竞品价格监控明细分页
 * @param {ICompetitorFilter} filter 筛选条件
 * @param {number} pageNum 页码
 * @param {number} pageSize 每页条数
 * @returns {Promise<IPageResult<ICompetitorAdjust>>} 分页结果
 */
export async function getCompetitorPageApi(
  filter: ICompetitorFilter,
  pageNum: number,
  pageSize: number,
): Promise<IPageResult<ICompetitorAdjust>> {
  const query = buildCompetitorQuery(filter);
  const page = await unwrap(
    gtmRequest<IApiCompetitorPage>({
      url: `${COMPETITOR_URL_PREFIX}/competitor-monitor`,
      method: 'post',
      data: { ...query, page: pageNum, pageSize },
    }),
  );
  // 调价周期：后端不返回，用筛选起止拼 MM/dd-MM/dd（今日/昨日模式不展示该列）
  const periodLabel = formatPeriodShortRange(filter.period);
  return {
    list: (page.records || []).map((row) => mapCompetitorRecord(row, periodLabel)),
    total: page.total,
    pageNum: page.current,
    pageSize: page.pageSize,
  };
}

/** 价格明细定位条件：品牌 + 型号 + 渠道 */
export interface ICompetitorDetailTarget {
  brand: string;
  model: string;
  channel: string;
}

/**
 * 价格明细查询 / 导出公共入参（品牌 + 型号 + 渠道 + 起止日期）
 * @param {ICompetitorDetailTarget} target 定位条件
 * @param {IPeriodValue} period 时间周期
 * @returns {Record<string, string>} 入参
 */
function buildPriceDetailBody(target: ICompetitorDetailTarget, period: IPeriodValue): Record<string, string> {
  const [startDate, endDate] = resolveDetailRange(period);
  return {
    competitorBrand: target.brand,
    competitorModel: target.model,
    channel: target.channel,
    startDate,
    endDate,
  };
}

/**
 * 获取竞品价格明细分页（粒度：每个 SKU 每天一行；按后端返回顺序渲染，日期正序 + 同日 SKU 升序，前端不重排）
 * @param {ICompetitorDetailTarget} target 定位条件
 * @param {IPeriodValue} period 时间周期
 * @param {number} pageNum 页码
 * @param {number} pageSize 每页条数（后端仅支持 15 / 30 / 50，超出按 15 处理）
 * @returns {Promise<IPageResult<ICompetitorPriceDetail>>} 分页结果
 */
export async function getCompetitorPriceDetailApi(
  target: ICompetitorDetailTarget,
  period: IPeriodValue,
  pageNum: number,
  pageSize: number,
): Promise<IPageResult<ICompetitorPriceDetail>> {
  // 已对接真实接口：与竞品监控列表一致，不受 VITE_GTM_USE_MOCK 控制
  const page = await unwrap(
    gtmRequest<IApiCompetitorPriceDetailPage>({
      url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/price-detail`,
      method: 'post',
      data: { ...buildPriceDetailBody(target, period), page: pageNum, pageSize },
    }),
  );
  return {
    list: (page.records || []).map(mapCompetitorPriceDetail),
    total: page.total,
    pageNum: page.current,
    pageSize: page.pageSize,
  };
}

/**
 * 导出竞品价格明细 Excel（入参与明细查询一致，page / pageSize 不生效；空数据也返回带表头的文件）
 * @param {ICompetitorDetailTarget} target 定位条件
 * @param {IPeriodValue} period 时间周期
 * @returns {Promise<IGtmDownload>} 文件内容与文件名（文件名取自 Content-Disposition）
 */
export function exportCompetitorPriceDetailApi(
  target: ICompetitorDetailTarget,
  period: IPeriodValue,
): Promise<IGtmDownload> {
  return gtmDownload({
    url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/price-detail/export`,
    method: 'post',
    data: buildPriceDetailBody(target, period),
  });
}

/**
 * 价格明细查询的首行基准日：起始日期的前一天（日环比以前一日到手价为基准）
 * @param {IPeriodValue} period 时间周期
 * @returns {string} 基准日 yyyy-MM-dd
 */
export function getPriceDetailBaseDate(period: IPeriodValue): string {
  const [startDate] = resolveDetailRange(period);
  const date = new Date(`${startDate}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return formatDate(date.getTime());
}

/**
 * 周期转价格明细查询的起止日期（自定义周期取用户选择区间，其余周期由后端按最新数据日期计算，这里只传一个兜底区间）
 * @param {IPeriodValue} period 时间周期
 * @returns {[string, string]} 起止日期 yyyy-MM-dd
 */
function resolveDetailRange(period: IPeriodValue): [string, string] {
  const end = new Date();
  const start = new Date(end);
  if (period.type === 'custom' && period.range) {
    return [formatDate(period.range[0]), formatDate(period.range[1])];
  }
  const days = period.type === 'last30' ? 29 : period.type === 'last7' ? 6 : 0;
  start.setDate(start.getDate() - days);
  return [formatDate(start.getTime()), formatDate(end.getTime())];
}

/**
 * 时间戳转 yyyy-MM-dd
 * @param {number} value 时间戳
 * @returns {string} 日期字符串
 */
function formatDate(value: number): string {
  const date = new Date(value);
  const pad = (num: number): string => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * 获取竞对品牌下拉选项（按品类、渠道过滤，均可不传）
 * @param {{ categoryName?: string; channel?: string }} params 查询条件
 * @returns {Promise<IOption[]>} 品牌选项（不含「全部」，由调用方补充）
 */
export function getCompetitorBrandOptionsApi(params: { categoryName?: string; channel?: string }): Promise<IOption[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess(MOCK_COMPETITOR_BRANDS.map((brand) => ({ label: brand, value: brand })), 200));
  }
  return unwrap(
    gtmRequest<IApiCompetitorBrandOption[]>({
      url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/brand-options`,
      method: 'post',
      data: params,
    }),
  ).then((list) => (list || []).map((item) => ({ label: item.competitorBrand, value: item.competitorBrand })));
}
/**
 * 获取竞品型号下拉选项（关键字、品类、品牌、渠道均可不传，都不传时后端返回前 20 个）
 * @param {{ keyword?: string; categoryName?: string; competitorBrands?: string[]; channel?: string; limit?: number }} params 查询条件
 * @returns {Promise<IOption[]>} 型号选项（value 为竞品型号；同型号多品牌时 label 带上品牌区分）
 */
export function getCompetitorModelOptionsApi(params: {
  keyword?: string;
  categoryName?: string;
  /** 竞对品牌（V1.1 多选，空表示全部） */
  competitorBrands?: string[];
  channel?: string;
  limit?: number;
}): Promise<IOption[]> {
  if (USE_GTM_MOCK) {
    const brands = params.competitorBrands || [];
    const source = params.categoryName === '冰箱' ? DEMO_FRIDGE_COMPETITORS.flatMap(({ brand, models }) => models.map((model) => ({ brand, model }))) : COMPETITOR_MODELS;
    const keyword = (params.keyword || '').toLowerCase();
    const list = source
      .filter((item) => !brands.length || brands.includes(item.brand))
      .filter((item) => !keyword || item.model.toLowerCase().includes(keyword));
    return unwrap(
      mockSuccess(
        list.map((item) => ({ label: `${item.brand} ${item.model}`, value: item.model })),
        200,
      ),
    );
  }
  return unwrap(
    gtmRequest<IApiCompetitorModelOption[]>({
      url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/model-options`,
      method: 'post',
      data: params,
    }),
  ).then((list) => list.map((item) => ({ label: `${item.competitorBrand} ${item.competitorModel}`, value: item.competitorModel })));
}

/**
 * 获取我品型号下拉选项（映射表只含海信、VIDDA，不传任何条件也会返回）
 * @param {{ keyword?: string; categoryName?: string; limit?: number }} params 查询条件
 * @returns {Promise<IOption[]>} 型号选项（value 为我品型号）
 */
export function getOwnModelOptionsApi(params: { keyword?: string; categoryName?: string; limit?: number } = {}): Promise<IOption[]> {
  if (USE_GTM_MOCK) {
    const isTv = !params.categoryName || params.categoryName === ALL_VALUE || params.categoryName === '电视';
    const list = isTv ? OWN_MODELS : params.categoryName === '冰箱' ? DEMO_FRIDGE_MODELS : [];
    return unwrap(
      mockSuccess(
        list.map((model) => ({ label: `海信 ${model}`, value: model })),
        200,
      ),
    );
  }
  return unwrap(
    gtmRequest<IApiOwnModelOption[]>({
      url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/own-model-options`,
      method: 'post',
      data: params,
    }),
  ).then((list) => list.map((item) => ({ label: `${item.ownBrand} ${item.ownModel}`, value: item.ownModel })));
}

/**
 * 获取所选筛选范围内的全部竞品明细（导出明细用，逐页拉取，上限 EXPORT_MAX_ROWS）
 * @param {ICompetitorFilter} filter 筛选条件
 * @returns {Promise<{ list: ICompetitorAdjust[]; truncated: boolean; total: number }>} 明细、是否超过单次上限（超过则不拉取明细）与命中总数
 */
export async function getCompetitorExportRowsApi(
  filter: ICompetitorFilter,
): Promise<{ list: ICompetitorAdjust[]; truncated: boolean; total: number }> {
  const list: ICompetitorAdjust[] = [];
  let total = 0;
  let pageNum = 1;
  do {
    const page = await getCompetitorPageApi(filter, pageNum, 50);
    total = page.total;
    // 命中数超过单次导出上限：不再继续拉取，由页面提示缩小范围（PRD 5.1.4.4）
    if (total > EXPORT_MAX_ROWS) {
      return { list: [], truncated: true, total };
    }
    list.push(...page.list);
    pageNum += 1;
    // 防止后端返回空页导致死循环
    if (!page.list.length) {
      break;
    }
  } while (list.length < Math.min(total, EXPORT_MAX_ROWS));
  return { list, truncated: false, total };
}

/**
 * 获取竞品监控颜色下拉选项（冰箱品类；V1.0 小版本新增，接口路径与入参待后端确认）
 * @param {{ categoryName?: string }} params 查询条件
 * @returns {Promise<string[]>} 颜色名称列表
 */
export function getCompetitorColorOptionsApi(params: { categoryName?: string } = {}): Promise<string[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<string[]>([...PRESET_FRIDGE_COLORS], 200));
  }
  return unwrap(gtmRequest<string[]>({ url: `${COMPETITOR_URL_PREFIX}/competitor-monitor/color-options`, method: 'post', data: params }));
}
