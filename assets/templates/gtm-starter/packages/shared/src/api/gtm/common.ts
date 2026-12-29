/*
 * @Description: GTM 公共接口：用户画像、证据链、导出、数据来源、型号字典
 */
import dayjs from 'dayjs';
import { mapDataSource } from '../../utils/gtm-data-source';
import { buildOwnPriceMetrics, buildPriceBreakdown } from '../../utils/gtm-inspection';
import { formatPrice, resolvePeriodRange } from '../../utils/gtm-format';
import { COMPETITOR_EVIDENCE_CHECKS, PROCESS_STATUS_MAP, WARN_LEVEL_MAP } from '../../constants/gtm';
import type {
  ExportFormat,
  IApiDataSource,
  IDataSourceInfo,
  IEvidenceDetail,
  IEvidenceQuery,
  IExportForm,
  IMscUserInfo,
  IOption,
  IPeriodValue,
  ISsoSession,
} from '../../types/gtm';
import { demoShopUrl } from './demo-api';
import { getInspectionEvidenceApi } from './inspection';
import { CONTACT_OPTIONS, createCompetitorAdjusts, inspectionTable } from './mock-data';
import { IS_GTM_DEMO, USE_GTM_MOCK, gtmRequest, mockSuccess, unwrap } from './request';

// 导出文件 MIME 类型
// 竞品证据链接口地址（scene=competitor 时使用）
const COMPETITOR_EVIDENCE_URL = '/gtm/gtm-backed/api/v1/dashboard/competitor-monitor/evidence';

const EXPORT_MIME: Record<ExportFormat, string> = {
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  word: 'application/msword',
  excel: 'application/vnd.ms-excel',
};

// 导出文件扩展名
export const EXPORT_EXT: Record<ExportFormat, string> = { pdf: 'pdf', ppt: 'ppt', word: 'doc', excel: 'xls' };

/**
 * 获取 msc-front 当前登录用户（与 msc-front 共用同一接口，校验登录态）
 * @returns {Promise<IMscUserInfo>} 登录用户
 */
export function getMscUserInfoApi(): Promise<IMscUserInfo> {
  return unwrap(gtmRequest<IMscUserInfo>({ url: '/gtm/msc/authority/user/infoPerformance', method: 'get' }));
}

/**
 * 获取 GTM 登录会话（职位角色、可见品类、默认品类）
 * @returns {Promise<ISsoSession>} 登录会话
 */
export function getSsoSessionApi(): Promise<ISsoSession> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<ISsoSession>({ defaultCategory: '', roles: [], categories: [], subCategories: [], brands: [], userId: '' }, 200));
  }
  return unwrap(gtmRequest<ISsoSession>({ url: '/gtm/gtm-backed/auth/sso/session', method: 'get' }));
}

/**
 * 获取页面数据来源说明与数据更新时间（dashboard/data-source）
 * @param {string} page 页面标识
 * @returns {Promise<IDataSourceInfo>} 数据来源
 */
export async function getDataSourceApi(page: string): Promise<IDataSourceInfo> {
  if (USE_GTM_MOCK) {
    const sources =
      page === 'competitorDetail'
        ? '京东/淘天/抖音等电商平台价格抓取'
        : '奥维云网（AVC）线上监测数据、全渠道价格巡检数据、竞品商品库';
    return unwrap(
      mockSuccess(
        { sources, updateFrequency: '每2小时自动扫描更新', syncTime: dayjs().startOf('hour').valueOf() },
        200,
      ),
    );
  }
  // 后端一次返回竞品表、我品表各自的最近加载时间，按页面取对应数据表
  const data = await unwrap(
    gtmRequest<IApiDataSource>({ url: '/gtm/gtm-backed/api/v1/dashboard/data-source', method: 'post', data: {} }),
  );
  return mapDataSource(data, page);
}

/**
 * 获取处理联系人选项
 * @returns {Promise<IOption[]>} 联系人
 */
export function getContactOptionsApi(): Promise<IOption[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess(CONTACT_OPTIONS, 200));
  }
  return unwrap(gtmRequest<IOption[]>({ url: '/gtm/gtm-backed/common/contacts', method: 'get' }));
}

/**
 * 构造近 7 日趋势点（演示用：缓慢上行）
 * @param {number} current 当前价格
 * @returns {{ date: string; value: number | null }[]} 趋势点
 */
function buildMockTrend(current: number): { date: string; value: number | null }[] {
  return Array.from({ length: 7 }, (_, index) => ({
    date: dayjs().subtract(6 - index, 'day').format('YYYY-MM-DD'),
    value: Math.round(current * (1 - (6 - index) * 0.012)),
  }));
}

/**
 * 构造我品证据链 mock
 * @param {string} id 巡检记录 ID
 * @returns {IEvidenceDetail | null} 证据链
 */
function buildOwnEvidence(id: string): IEvidenceDetail | null {
  const row = inspectionTable.find((item) => item.id === id);
  if (!row) {
    return null;
  }
  const levelLabel = row.level ? WARN_LEVEL_MAP[row.level].label : '正常';
  return {
    title: `${levelLabel} · 价格详情`,
    level: row.level,
    model: row.model,
    channel: row.channel,
    channelShop: `${row.channel} · ${row.shopName}`,
    metrics: buildOwnPriceMetrics(row.finalPrice, row.basePrice, row.priceDiffRate),
    priceBreakdown: buildPriceBreakdown(row.pagePrice, row.finalPrice),
    processStatusText: row.level === 'ok' || !row.status ? '--' : PROCESS_STATUS_MAP[row.status].label,
    productUrl: row.skuId ? `https://item.example.com/${row.skuId}.html` : null,
    captureTime: dayjs().startOf('hour').add(18, 'minute').valueOf(),
    screenshotUrl: '',
    skuId: row.skuId,
    // V1.1：证据截图下方的店铺跳转链接
    shopName: row.shopName,
    shopUrl: demoShopUrl(row.channel, row.shopName),
    // V1.0 小版本：近 7 日每日最新更新底价
    trend: buildMockTrend(row.basePrice || 0),
    compositions: [
      { label: '页面价格', value: formatPrice(row.pagePrice) },
      { label: '店铺优惠券', value: formatPrice(-Math.round((row.pagePrice || 0) * 0.04)) },
      { label: '平台补贴', value: formatPrice(-Math.round((row.pagePrice || 0) * 0.03)) },
      { label: '到手价', value: formatPrice(row.finalPrice) },
    ],
    checks: ['页面截图', '数据明细', '规则命中', '抓取时间戳'].map((label) => ({ label, passed: true })),
  };
}

/**
 * 构造竞品证据链 mock
 * @param {string} id 竞品记录 ID
 * @param {IPeriodValue} period 时间周期
 * @returns {IEvidenceDetail | null} 证据链
 */
function buildCompetitorEvidence(id: string, period: IPeriodValue): IEvidenceDetail | null {
  const [start, end] = resolvePeriodRange(period);
  const days = Math.max(1, dayjs(end).diff(dayjs(start), 'day') + 1);
  const row = createCompetitorAdjusts(days).find((item) => item.id === id);
  if (!row) {
    return null;
  }
  return {
    title: `${row.brand} ${row.model} · ${row.channel} · ${row.brand}官方旗舰店 · 证据链`,
    level: null,
    model: `${row.brand} ${row.model}`,
    channelShop: `${row.channel}·${row.brand}官方旗舰店`,
    metrics: [
      { label: '当前到手价', value: formatPrice(row.currentPrice), highlight: false },
      { label: 'T-1到手价', value: formatPrice(Math.round((row.currentPrice || 0) * 1.01)), highlight: false },
    ],
    channel: row.channel,
    captureTime: row.captureTime || 0,
    screenshotUrl: '',
    // V1.1：证据截图下方的店铺跳转链接
    shopName: `${row.brand}官方旗舰店`,
    shopUrl: demoShopUrl(row.channel, `${row.brand}官方旗舰店`),
    // V1.0 小版本：七日趋势与最新调价时间
    trend: buildMockTrend(row.currentPrice || 0),
    latestAdjustTime: dayjs().subtract(1, 'day').hour(20).minute(0).format('YYYY-MM-DD HH:mm'),
    compositions: [
      { label: '页面价', value: formatPrice(row.originPrice) },
      { label: '限时直降', value: formatPrice(Math.round((row.originPrice || 0) * 0.05)) },
      { label: '叠加平台券', value: formatPrice(0) },
    ],
    checks: COMPETITOR_EVIDENCE_CHECKS.map((label) => ({ label, passed: true })),
  };
}

/**
 * 获取证据链详情
 * @param {IEvidenceQuery} query 查询参数
 * @returns {Promise<IEvidenceDetail>} 证据链
 */
export async function getEvidenceApi(query: IEvidenceQuery): Promise<IEvidenceDetail> {
  if (USE_GTM_MOCK) {
    const detail = query.scene === 'own' ? buildOwnEvidence(query.id) : buildCompetitorEvidence(query.id, query.period);
    if (detail) {
      return unwrap(mockSuccess(detail, 500));
    }
    // 设计演示模式：旧 mock 里没有的记录（如冰箱）走演示数据层
    if (IS_GTM_DEMO) {
      return query.scene === 'own'
        ? getInspectionEvidenceApi(query.id)
        : unwrap(gtmRequest<IEvidenceDetail>({ url: COMPETITOR_EVIDENCE_URL, method: 'post', data: query }));
    }
    throw new Error('证据加载失败，请刷新后重试');
  }
  // 我品场景（每日页我品价格预警、巡检明细）走我品巡检证据链接口，请求体只有 id
  if (query.scene === 'own') {
    return getInspectionEvidenceApi(query.id);
  }
  // 竞品场景（每日页竞品调价提醒、竞品价格监控详情）走竞品监控证据链接口
  return unwrap(gtmRequest<IEvidenceDetail>({ url: COMPETITOR_EVIDENCE_URL, method: 'post', data: query }));
}

/**
 * 导出报告（返回文件 Blob）
 * @param {string} module 模块标识
 * @param {IExportForm} form 导出表单
 * @param {Record<string, unknown>} filter 当前筛选条件
 * @returns {Promise<Blob>} 文件
 */
export async function exportReportApi(
  module: string,
  form: IExportForm,
  filter: Record<string, unknown>,
): Promise<Blob> {
  if (USE_GTM_MOCK) {
    const content = `【${form.fileName}】\n模块：${module}\n内容范围：${form.scopes.join(
      '、',
    )}\n筛选条件：${JSON.stringify(filter)}\n（前端 mock 导出文件，联调后替换为后端生成文件）`;
    await mockSuccess(null, 800);
    return new Blob([content], { type: EXPORT_MIME[form.format] });
  }
  const res = await gtmRequest<Blob>({
    url: '/gtm/gtm-backed/common/export',
    method: 'post',
    data: { module, ...form, filter },
    responseType: 'blob',
  });
  return res as unknown as Blob;
}
