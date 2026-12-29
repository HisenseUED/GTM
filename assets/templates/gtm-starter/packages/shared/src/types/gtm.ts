/*
 * @Description: GTM 竞价策略助手领域类型定义（Web / Mobile 共用）
 */

/** 统一接口响应结构：status === 0 表示成功 */
export interface IGtmResponse<T> {
  status: number;
  message: string;
  data: T;
}

/** 分页结果 */
export interface IPageResult<T> {
  list: T[];
  total: number;
  pageNum: number;
  pageSize: number;
}

/** 下拉选项 */
export interface IOption<V extends string | number = string> {
  label: string;
  value: V;
}

/** 时间周期 */
export type PeriodType = 'today' | 'yesterday' | 'last7' | 'last30' | 'custom';

/** 时间周期值：custom 时 range 为 [开始时间戳, 结束时间戳] */
export interface IPeriodValue {
  type: PeriodType;
  range: [number, number] | null;
}

/** 预警等级 */
export type WarnLevel = 'serious' | 'urgent' | 'normal' | 'ok';

/** 处理状态 */
export type ProcessStatus = 'pending' | 'processing' | 'processed' | 'ignored';

/** 品类下拉项（master-data/categories） */
export interface ICategoryOption {
  code: string;
  name: string;
  children: ICategoryOption[];
}

/** 渠道下拉项（master-data/channels，code 与 name 均为渠道中文名） */
export interface IChannelOption {
  code: string;
  name: string;
}

/** 品类树节点（品类细分仅保留名称） */
export interface ICategoryNode {
  label: string;
  value: string;
  children: string[];
}

/** 渠道 */
export type ChannelCode = 'all' | 'jd' | 'tmall' | 'douyin' | 'pdd';

/** 店铺类型 */
export type ShopType = 'self' | 'official' | 'brand' | 'merchant';

/** msc-front 登录用户信息（/authority/user/infoPerformance） */
export interface ISsoSession {
  /** 默认品类（空字符串表示无默认） */
  defaultCategory: string;
  /** 角色列表（职位展示：管理员、总经理优先，其余取第一个） */
  roles: string[];
  /** 账号可见品类 */
  categories: string[];
  /** 账号可见品类细分（如家用冰箱、洗衣机） */
  subCategories: string[];
  /** 账号可见品牌（如 Hisense、Ronshen） */
  brands: string[];
  /** 登录账号 */
  userId: string;
}
/** msc-front 登录用户信息（authority/user/infoPerformance） */
export interface IMscUserInfo {
  loginName: string;
  userName: string;
  userId: number | null;
  position: string;
  roleCodes: string[];
  tenCode?: string;
}

/* ======================= 筛选条件 ======================= */

/** 每日重点工作筛选 */
export interface IDailyFilter {
  /** 渠道（多选，空数组表示全渠道）：后端渠道字典值（已知渠道为英文枚举，其余为中文名，见 master-data/channels） */
  channels: string[];
  category: string;
  /** 品类细分（多选，空数组表示全部） */
  subCategories: string[];
  period: IPeriodValue;
}

/** 我品价格巡检筛选 */
export interface IInspectionFilter {
  /** 渠道（多选，空数组表示全渠道）：后端渠道中文名（来自 master-data/channels） */
  channels: string[];
  /** 品类（单选，可全选） */
  category: string;
  /** 品类细分（多选，空数组表示全部） */
  subCategories: string[];
  activityId: string;
  period: IPeriodValue;
  /** 预警等级（多选，空数组表示全部） */
  warnLevels: WarnLevel[];
  /** 处理状态（单选） */
  processStatus: ProcessStatus | 'all';
  /** 店铺名称（单选）：all 或店铺名称 */
  shopName: string;
  /** 我品型号（多选 + 搜索，空数组表示全部） */
  models: string[];
  /** 颜色（多选，空数组表示全部），仅冰箱品类生效 */
  colors: string[];
}

/** 竞品价格监控筛选 */
export interface ICompetitorFilter {
  /** 我品品类（单选，可全选） */
  category: string;
  /** 我品品类细分（多选，空数组表示全部） */
  subCategories: string[];
  /** 我品型号（多选，空数组表示全部） */
  ownModels: string[];
  /** 竞对品牌（多选，空数组表示全部） */
  competitorBrands: string[];
  /** 竞品型号（多选，最多 5 个） */
  competitorModels: string[];
  /** 渠道：V1.1 已去掉渠道筛选，固定为 all */
  channel: string;
  /** 价差范围（单选）：all / 0-5 / 5-10 / 10+ */
  priceGap: string;
  period: IPeriodValue;
  /** 颜色（多选，空数组表示全部），仅冰箱品类生效 */
  colors: string[];
}

/* ---- 竞品价格监控后端原始结构（经 utils/gtm-competitor 转换后供页面使用） ---- */

/** 后端时间范围枚举 */
export type ApiCompetitorTimeRange = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'custom';

/** 竞品价格监控公共筛选入参 */
export interface ICompetitorQuery {
  categoryName?: string;
  /** 我品品类细分（多选，V1.1） */
  midClasses?: string[];
  /** 我品型号（多选，V1.1） */
  ownModels?: string[];
  /** 竞对品牌（多选，V1.1） */
  competitorBrands?: string[];
  competitorModels?: string[];
  channel?: string;
  /** 颜色（多选，仅冰箱品类） */
  colors?: string[];
  /** 价差范围：0-5 / 5-10 / 10+ */
  priceGap?: string;
  timeRange: ApiCompetitorTimeRange;
  startDate?: string;
  endDate?: string;
}

/** 后端竞品监控列表行（今日/昨日与周期两种模式字段集合相同，不适用字段为 null） */
export interface IApiCompetitorRecord {
  id: string; // 记录 ID（证据链入参，形如 comp-2026-11-19-100133134399）
  dayDt: string | null;
  competitorBrand: string;
  competitorModel: string;
  competitorModelCode: string;
  channel: string;
  shopName: string | null;
  /** 最低价 SKU（今日/昨日模式列表展示） */
  skuId: string | null;
  /** 今日/昨日：型号最低到手价；周期模式：所选时间段内所有店铺 SKU 中的最低到手价 */
  currentPrice: number | null;
  originalPrice: number | null;
  maxPrice: number | null;
  minPrice: number | null;
  avgPrice: number | null;
  priceChangePct: number | null;
  priceChangeTime: string | null;
  snapshotUrl: string | null;
  loadDt: string | null;
  /** 颜色（冰箱品类，后端待提供） */
  color?: string | null;
  /** 我品对标型号（V1.1，后端待提供） */
  ownModel?: string | null;
  /** 我品到手价（V1.1，后端待提供） */
  ownPrice?: number | null;
  /** 价差：竞品到手价 − 我品到手价（元，V1.1，后端待提供） */
  priceGap?: number | null;
  /** 价差率（%，V1.1，后端待提供） */
  priceGapRate?: number | null;
}

/** 后端竞品监控列表分页 */
export interface IApiCompetitorPage {
  total: number;
  current: number;
  pageSize: number;
  dataAsOf: string | null;
  records: IApiCompetitorRecord[];
}

/** 后端竞品价格明细行 */
export interface IApiCompetitorPriceDetailRow {
  statDate: string;
  competitorBrand: string;
  competitorModel: string;
  channel: string;
  /** SKU 编码（粒度：每个 SKU 每天一行） */
  skuId: string | null;
  /** 店铺名称 */
  shopName: string | null;
  dailyPrice: number | null;
  originalPrice: number | null;
  priceChangePct: number | null;
  priceChangeTime: string | null;
}

/** 后端竞品价格明细分页 */
export interface IApiCompetitorPriceDetailPage {
  total: number;
  current: number;
  pageSize: number;
  records: IApiCompetitorPriceDetailRow[];
}

/** 后端数据来源响应（dashboard/data-source） */
export interface IApiDataSource {
  sources: IApiDataSourceItem[];
}
/** 后端数据来源条目 */
export interface IApiDataSourceItem {
  sourceKey: string;
  description: string;
  lastUpdateTime: string | null;
}

/** 后端竞品型号下拉项 */
export interface IApiCompetitorModelOption {
  competitorBrand: string;
  competitorModel: string;
}

/** 后端竞对品牌下拉项 */
export interface IApiCompetitorBrandOption {
  competitorBrand: string;
}

/** 后端我品型号下拉项 */
export interface IApiOwnModelOption {
  ownBrand: string;
  ownModel: string;
  categoryName: string;
}

/* ======================= 每日重点工作 ======================= */

/** AI 总结单卡 */
export interface IAiSummaryCard {
  key: string;
  label: string;
  title: string;
  tagType: 'error' | 'warning' | 'success' | 'info';
  content: string;
  points: string[];
}

/** AI 总结 */
export interface IAiSummary {
  generatedAt: number;
  cards: IAiSummaryCard[];
  suggestions: string[];
  followUps: string[];
}

/** 核心指标 */
export interface ICoreMetrics {
  inspectedSku: number | null;
  planSku: number | null;
  completionRate: number | null;
  abnormalCount: number | null;
  /** 严重计数（无巡检数据为 null） */
  seriousCount: number | null;
  /** 紧急计数（无巡检数据为 null） */
  urgentCount: number | null;
  /** 一般计数（后端暂未提供，恒为 null） */
  generalCount: number | null;
  /** 正常计数 */
  normalCount: number | null;
  violationRate: number | null;
  violationRateDelta: number | null;
  channelCount: number | null;
  channels: string[];
}

/** 违规趋势点 */
export interface ITrendPoint {
  date: string;
  /** 当日违规 SKU 数；null 表示当日数据未到货，不可当 0 渲染 */
  value: number | null;
}

/** 异常渠道分布 */
export interface IChannelDistribution {
  channel: string;
  count: number;
}

/** 价格违规概览 */
export interface IViolationOverview {
  trend: ITrendPoint[];
  distribution: IChannelDistribution[];
}

/** 预警等级统计 */
export interface IWarnLevelStat {
  serious: number;
  urgent: number;
  normal: number;
}

/** 我品价格预警记录 */
export interface IPriceWarning {
  id: string;
  level: WarnLevel;
  model: string;
  sku: string;
  channel: string;
  description: string;
  triggerTime: number;
  status: ProcessStatus;
}

/** 竞品调价记录 */
export interface ICompetitorAdjust {
  /** 前端拼接的唯一键（品牌|型号|渠道），后端不返回 id，证据链/价格明细用此键定位 */
  id: string;
  /** 数据日期（今日/昨日模式有值，周期模式为 null） */
  dayDt: string | null;
  brand: string;
  model: string;
  /** 竞品型号编码 */
  modelCode: string;
  /** 规格（接口暂未提供，恒为 null） */
  spec: string | null;
  channel: string;
  /** 店铺名称（后端返回） */
  shopName: string | null;
  /** 最低价 SKU（今日/昨日模式展示） */
  skuId: string | null;
  currentPrice: number | null;
  originPrice: number | null;
  maxPrice: number | null;
  minPrice: number | null;
  avgPrice: number | null;
  fluctuation: number | null;
  /** 调价时间：原样返回后端字符串（含义待数据侧确认），非时间戳 */
  adjustTimeText: string | null;
  /** 数据加载时间 yyyy-MM-dd HH:mm:ss */
  loadDt: string | null;
  /** 价格截图地址 */
  snapshotUrl: string | null;
  periodLabel: string;
  /** 颜色（冰箱品类有值） */
  color?: string;
  /** 我品对标型号 */
  ownModel?: string;
  /** 我品到手价 */
  ownPrice?: number | null;
  /** 价差：竞品到手价 − 我品到手价（元） */
  priceGap?: number | null;
  /** 价差率（%） */
  priceGapRate?: number | null;
}

/** 每日重点工作「竞品调价提醒」记录（来自 /gtm/daily/competitor-adjusts，字段与竞品价格监控模块不同） */
export interface IDailyCompetitorAdjust {
  id: string;
  brand: string;
  model: string;
  spec: string | null;
  channel: string;
  currentPrice: number | null;
  originPrice: number | null;
  maxPrice: number | null;
  minPrice: number | null;
  avgPrice: number | null;
  /** 日环比（%） */
  fluctuation: number | null;
  /** 调价时间：后端当前恒为 null，日期改用 captureTime */
  adjustTime: number | null;
  periodLabel: string;
  /** 店铺名称 */
  shopName: string | null;
  /** 价格截图地址，无截图时为 null */
  snapshotUrl: string | null;
  /** 抓取时间（毫秒时间戳），列表「日期」列与证据链抓取时间均取此字段 */
  captureTime: number | null;
}

/** 竞品上新提醒记录（每日重点工作） */
export interface INewProduct {
  id: string;
  brand: string;
  model: string;
  /** 核心规格，如 Mini LED · 120Hz · 4+64GB */
  spec: string | null;
  /** 上架时间（YYYY-MM-DD） */
  launchDate: string;
  /** 首发价 */
  launchPrice: number | null;
}

/** 调价统计 */
export interface IAdjustStat {
  down: number;
  up: number;
}

/** 数据来源说明 */
export interface IDataSourceInfo {
  sources: string;
  updateFrequency: string;
  /** 数据更新时间（时间戳）；后端未返回时为 null */
  syncTime: number | null;
}

/* ======================= 我品价格巡检 ======================= */

/** 巡检明细行 */
export interface IInspectionRow {
  id: string;
  /** SKU ID */
  skuId?: string;
  model: string;
  channel: string;
  shopName: string;
  pagePrice: number | null;
  finalPrice: number | null;
  basePrice: number | null;
  priceDiff: number | null;
  priceDiffRate: number | null;
  level: WarnLevel | null;
  status: ProcessStatus | null;
  salesVolume: number | null;
  salesAmount: number | null;
  /** 数据日期（时间戳），标明该行巡检数据所属日期 */
  dataDate: number;
  /** 颜色（冰箱品类有值） */
  color?: string;
  /** 底价维护前的月度底价（导出「修改前」sheet 用；未维护过底价时为空） */
  prevBasePrice?: number | null;
}

/** 巡检明细统计 */
export interface IInspectionStat extends IWarnLevelStat {
  pending: number;
}

/** 巡检明细分页结果 */
export interface IInspectionPage extends IPageResult<IInspectionRow> {
  stat: IInspectionStat;
  /** 数据最近更新时间 yyyy-MM-dd HH:mm（北京时间） */
  dataUpdatedAt: string | null;
}

/** 活动期间 */
export interface IActivity {
  id: string;
  name: string;
  /** 品类（productGroup） */
  category: string;
  /** 品类中类 */
  midClass: string;
  /** 开始日期 yyyy-MM-dd */
  startDate: string;
  /** 结束日期 yyyy-MM-dd */
  endDate: string;
  /** 白名单型号数量 */
  modelCount: number;
}

/** 新建活动表单 */
export interface IActivityForm {
  name: string;
  category: string;
  midClass: string;
  models: string[];
  range: [number, number] | null;
}

/* ---- 巡检后端原始结构（经 utils/gtm-inspection 转换后供页面使用） ---- */

/** 后端预警等级 */
export type ApiAlertLevel = 'SEVERE' | 'URGENT' | 'GENERAL' | 'NORMAL';

/** 后端处理状态 */
export type ApiProcessStatus = 'OPEN' | 'PROCESSING' | 'DONE' | 'IGNORED';

/** 巡检公共筛选入参（page / summary 共用） */
export interface IInspectionQuery {
  /** 渠道（多选，V1.1） */
  channels?: string[];
  productGroup?: string;
  /** 品类细分（多选，V1.1） */
  midClasses?: string[];
  smallClass?: string;
  /** 预警等级（多选，V1.1） */
  levels?: ApiAlertLevel[];
  processStatus?: ApiProcessStatus;
  period?: string;
  startDate?: string;
  endDate?: string;
  activityId?: string;
  /** 店铺名称 */
  shopName?: string;
  /** 我品型号（多选，V1.1） */
  models?: string[];
  /** 颜色（多选，仅冰箱品类） */
  colors?: string[];
}

/** 后端巡检明细行 */
export interface IApiInspectionRow {
  /** 预警业务键（原 alertKey） */
  id: string;
  /** SKU ID */
  skuId: string;
  dayDt: string;
  dataHour: string;
  model: string;
  channel: string;
  shopName: string;
  productGroup: string;
  midClass: string | null;
  smallClass: string | null;
  pagePrice: number | null;
  lowHandPrice: number | null;
  basePrice: number | null;
  priceDiff: number | null;
  /** 价差率（小数，-0.030 表示 -3.0%） */
  priceDiffRate: number | null;
  alertLevel: ApiAlertLevel | null;
  processStatus: ApiProcessStatus | null;
  dealQty: number | null;
  dealAmt: number | null;
  actions: string[];
  /** 颜色（冰箱品类，后端待提供） */
  color?: string | null;
  /** 底价维护前的月度底价（后端待提供，导出「修改前」sheet 用） */
  prevBasePrice?: number | null;
}

/** 后端巡检明细分页 */
export interface IApiInspectionPage {
  total: number;
  page: number;
  pageSize: number;
  rows: IApiInspectionRow[];
}

/** 后端表头统计 */
export interface IApiInspectionSummary {
  severe: number;
  urgent: number;
  general: number;
  normal: number;
  pending: number;
  dataUpdatedAt: string | null;
}

/** 后端活动 */
export interface IApiActivity {
  activityId: string;
  name: string;
  productGroup: string;
  midClass: string;
  startDate: string;
  endDate: string;
  modelCount: number;
}

/** 新建活动入参 */
export interface IApiActivityForm {
  name: string;
  productGroup: string;
  midClass: string;
  models: string[];
  startDate: string;
  endDate: string;
}

/** 底价版本 */
export interface IBasePriceVersion {
  id: string;
  version: string;
  category: string;
  subCategory: string;
  effectiveDate: string;
  enabled: boolean;
  uploader: string;
  uploadTime: number;
}

/** 底价文件校验错误 */
export interface IBasePriceError {
  row: number;
  reason: string;
}

/** 底价上传结果 */
export interface IBasePriceUploadResult {
  success: boolean;
  errors: IBasePriceError[];
  version: IBasePriceVersion | null;
}

/** 价格异常处理表单 */
export interface IProcessForm {
  contact: string | null;
  opinion: string;
  deadline: number | null;
}

/* ======================= 证据链 ======================= */

/** 证据链场景 */
export type EvidenceScene = 'own' | 'competitor';

/** 证据链查询入参 */
export interface IEvidenceQuery {
  scene: EvidenceScene;
  id: string;
  /** 时间周期（竞品证据链字段随周期变化） */
  period: IPeriodValue;
  /** 来源：每日重点工作竞品调价提醒固定传 'daily'；竞品价格监控明细不传 */
  source?: 'daily';
}

/** 证据链指标卡 */
export interface IEvidenceMetric {
  label: string;
  value: string;
  highlight: boolean;
}

/** 价格构成明细 */
export interface IPriceComposition {
  label: string;
  value: string;
}

/** 后端忽略预警结果（POST /gtm/inspection/alert-ignore 的 data） */
export interface IApiIgnoreResult {
  /** 同请求 */
  id: string;
  /** 固定为 IGNORED */
  status: ApiProcessStatus;
  /** 忽略时间 yyyy-MM-dd HH:mm:ss */
  ignoredAt: string;
}

/** 后端证据链完整性项取值 */
export type ApiIntegrityStatus = 'PRESENT' | 'MISSING';

/** 后端证据链完整性（POST /gtm/inspection/evidence 的 integrity） */
export interface IApiEvidenceIntegrity {
  /** 有截图 */
  screenshot: ApiIntegrityStatus;
  /** 页面价和到手价都有效 */
  dataDetail: ApiIntegrityStatus;
  /** 有等级（无等级视为 MISSING） */
  ruleHit: ApiIntegrityStatus;
  /** 有抓取时间 */
  captureTime: ApiIntegrityStatus;
  /** 四项都 PRESENT 时为 true */
  complete: boolean;
}

/** 后端我品证据链（POST /gtm/inspection/evidence 的 data） */
export interface IApiEvidence {
  skuId: string;
  dayDt: string;
  dataHour: string;
  /** 抓取时间 yyyy-MM-dd HH:mm:ss */
  loadDt: string;
  model: string;
  channel: string;
  shopName: string;
  pagePrice: number | null;
  lowHandPrice: number | null;
  basePrice: number | null;
  /** 价差率（小数，-0.030 表示 -3.0%） */
  priceDiffRate: number | null;
  alertLevel: ApiAlertLevel | null;
  /** 价格截图地址，无截图时为 null */
  snapshotPicUrl: string | null;
  integrity: IApiEvidenceIntegrity;
  /** 近 7 日每日最新更新底价（后端待提供；日期升序，当日无数据时 value 为 null） */
  basePriceTrend?: IEvidenceTrendPoint[];
  /** 店铺链接（V1.1：证据截图下方的店铺跳转，后端待提供） */
  shopUrl?: string | null;
  /** 处理状态（V1.1 价格详情「数据信息」，后端待提供） */
  processStatus?: ApiProcessStatus | null;
  /** 商品链接（V1.1 价格详情「数据信息」，后端待提供） */
  productUrl?: string | null;
}

/** 证据链详情 */
export interface IEvidenceDetail {
  /** SKU ID（我品巡检证据链返回） */
  skuId?: string;
  title: string;
  level: WarnLevel | null;
  model: string;
  channelShop: string;
  metrics: IEvidenceMetric[];
  captureTime: number;
  screenshotUrl: string;
  compositions: IPriceComposition[];
  checks: { label: string; passed: boolean }[];
  /** 近 7 日趋势点（我品为月度底价，竞品为到手价；value 为 null 表示当日无数据，不可当 0）；后端待提供 */
  trend?: IEvidenceTrendPoint[];
  /** 竞品最新调价时间（后端字符串原样展示；无调价记录为空，界面显示 --）；后端待提供 */
  latestAdjustTime?: string | null;
  /** 店铺名称（V1.1：证据截图下方蓝字，点击跳转店铺链接） */
  shopName?: string;
  /** 渠道（V1.1 七日底价趋势副标题用） */
  channel?: string;
  /** 价格构成（V1.1 我品价格详情）：页面价格 − 优惠 / 券 / 补贴 = 到手价 */
  priceBreakdown?: IPriceBreakdown;
  /** 处理状态文案（V1.1 我品价格详情「数据信息」） */
  processStatusText?: string;
  /** 商品链接（V1.1 我品价格详情「数据信息」） */
  productUrl?: string | null;
  /** 店铺链接（无链接时只展示店铺名称，不可点击） */
  shopUrl?: string | null;
}

/** 价格构成（页面价格 − 优惠 / 券 / 补贴 = 到手价） */
export interface IPriceBreakdown {
  pagePrice: number | null;
  /** 优惠 / 券 / 补贴合计（元，正数） */
  discount: number | null;
  finalPrice: number | null;
}

/** 证据链趋势点 */
export interface IEvidenceTrendPoint {
  /** 日期 YYYY-MM-DD */
  date: string;
  /** 价格（元）；null 表示当日无数据 */
  value: number | null;
}

/* ======================= 竞品价格监控 ======================= */

/** 竞品价格明细（弹窗） */
export interface ICompetitorPriceDetail {
  id: string;
  /** 数据日期 yyyy-MM-dd */
  statDate: string;
  brand: string;
  model: string;
  channel: string;
  /** SKU 编码 */
  skuId: string | null;
  /** 店铺名称 */
  shopName: string | null;
  finalPrice: number | null;
  originPrice: number | null;
  /** 日环比（%）=（当日到手价 - 前一日到手价）/ 前一日到手价，取后端 priceChangePct */
  fluctuation: number | null;
  /** 调价时间：原样返回后端字符串，非时间戳 */
  adjustTimeText: string | null;
}

/* ======================= 导出 ======================= */

/** 导出格式 */
export type ExportFormat = 'pdf' | 'ppt' | 'word' | 'excel';

/** 导出报告表单 */
export interface IExportForm {
  format: ExportFormat;
  scopes: string[];
  fileName: string;
}

/* ======================= 对话 ======================= */

/** 附件（V1.0 暂不开放上传，类型保留供后续版本使用） */
export interface IChatAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'done' | 'error';
  url: string;
}

/** 历史会话中的单条消息（回答以 LangGraph 原始消息存储，恢复时走同一渲染管线） */
export interface IChatHistoryMessage {
  /** 请求 ID：同一轮问答的问与答共用 */
  requestId: string;
  role: 'user' | 'assistant';
  /** 用户问题文本；回答为空 */
  content: string;
  /** 回答的 LangGraph 原始消息（values 快照 messages） */
  langGraphMessages: Record<string, unknown>[];
  createdAt: number;
  /** 点赞状态：'1' 有用 / '0' 无用 / '' 未评价 */
  isLike: string;
  elapsedSeconds?: number;
  guessQuestions?: string[];
}

/** 会话摘要 */
export interface IChatSession {
  id: string;
  title: string;
  updatedAt: number;
  dataDeadline: number;
}

/** 会话详情 */
export interface IChatSessionDetail extends IChatSession {
  messages: IChatHistoryMessage[];
}

/** 反馈提交入参：like 有用 / dislike 无用 / cancel 取消评价 / feedback 反馈原因 */
export interface IFeedbackForm {
  requestId: string;
  sessionId: string;
  type: 'like' | 'dislike' | 'cancel' | 'feedback';
  reasons: string[];
  remark: string;
}

/** LangGraph SSE 原始帧（与 ChatBI handleLangGraphMessage 入参一致） */
export interface ILangGraphFrame {
  event?: string;
  data: string;
}

/** 流式回调：原样透传 LangGraph 帧，由 LangGraphState 统一解析 */
export interface IChatStreamHandlers {
  onFrame: (frame: ILangGraphFrame) => void;
  onClose: () => void;
  onError: (error: unknown) => void;
}

/** 流式提问入参 */
export interface IChatAskParams {
  sessionId: string;
  requestId: string;
  question: string;
}

/* ======================= 重点产品销额·销量·均价 ======================= */

/** 重点产品趋势点 */
export interface IKeyProductTrend {
  date: string; // 日期（MM/DD）
  sales: number; // 销量（台）
  avgPrice: number; // 均价（元）
}

/** 重点产品经营指标 */
export interface IKeyProduct {
  model: string; // 型号
  sales: number; // 销量（台）
  salesDelta: number | null; // 销量环比（%）
  amount: number; // 销额（万元）
  amountDelta: number | null; // 销额环比（%）
  avgPrice: number; // 均价（元）
  avgPriceDelta: number | null; // 均价环比（%）
  trend: IKeyProductTrend[]; // 近 6 日趋势
}
