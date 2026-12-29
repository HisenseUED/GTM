/*
 * @Description: V1.1 新增页面类型：重点产品表现、竞品上新提醒
 */
/* ======================= 重点产品表现 ======================= */
/** 时间周期粒度 */
export type KeyModelPeriodMode = 'week' | 'month';
/** 重点产品表现筛选 */
export interface IKeyModelFilter {
  /** 品类（单选，可全选）：all 或品类名 */
  category: string;
  /** 渠道（空数组表示全渠道） */
  channels: string[];
  /** 核心分类（空数组表示全分类） */
  coreTypes: string[];
  /** 周期粒度：周 / 月 */
  periodMode: KeyModelPeriodMode;
  /** 周期取值：周为起始日 YYYY-MM-DD，月为 YYYY-MM */
  period: string;
}
/** 重点产品明细行 */
export interface IKeyModelRow {
  id: string;
  /** 月（周模式为所属月，月模式为所选月） */
  month: string;
  /** 周（仅周模式有值，如 08.31~09.06） */
  week: string;
  brand: string;
  model: string;
  channel: string;
  /** 核心分类（如 LED / Mini LED / Laser） */
  coreType: string;
  /** 销量（台） */
  units: number;
  /** 销量环比（%） */
  unitsMoM: number;
  /** 销额（万元） */
  amount: number;
  amountMoM: number;
  /** 成交均价（元） */
  avgPrice: number;
  avgPriceMoM: number;
  /** 市场份额（%） */
  share: number;
  /** 份额变化（pct） */
  shareChange: number;
  /** 行业排名（按销额） */
  rank: number;
  /** 排名变化：正数上升、负数下降、0 不变 */
  rankChange: number;
}
/** 重点产品明细结果 */
export interface IKeyModelTable {
  list: IKeyModelRow[];
  /** 当前已选重点产品数 */
  modelCount: number;
}
/** 可选重点产品型号 */
export interface IKeyModelOption {
  name: string;
  brand: string;
  category: string;
  subCategory: string;
  coreType: string;
}
/** 时间周期选项 */
export interface IKeyModelPeriodOption {
  label: string;
  value: string;
}
/* ======================= 竞品上新提醒 ======================= */
/** 上市日期范围 */
export type LaunchDateRange = 'today' | 'yesterday' | '7d' | '30d' | 'custom';
/** 对我品影响等级 */
export type LaunchImpactLevel = 'high' | 'medium' | 'low';
/** 竞品上新筛选 */
export interface ILaunchFilter {
  /** 品类：all 或品类名 */
  category: string;
  /** 品类细分（空数组表示全部） */
  subCategories: string[];
  /** 渠道（多选，空数组表示全渠道） */
  channels: string[];
  /** 品牌（空数组表示全部） */
  brands: string[];
  dateRange: LaunchDateRange;
  /** 自定义日期范围（毫秒时间戳，闭区间） */
  customRange: [number, number] | null;
}
/** 竞品上新明细行 */
export interface ILaunchRow {
  id: string;
  /** 月（上市日期所在月，YYYY-MM） */
  month: string;
  /** 周（上市日期所在自然周，如 08.31~09.06） */
  week: string;
  brand: string;
  model: string;
  channel: string;
  category: string;
  /** 品类细分 */
  subCategory: string;
  /** 核心规格标签 */
  specs: string[];
  /** 上市日期 YYYY-MM-DD */
  launchDate: string;
  /** 首发价 */
  firstPrice: number;
  /** 近一周均价 */
  weekAvgPrice: number;
  impactLevel: LaunchImpactLevel;
  /** 影响条宽度（%） */
  impactPercent: number;
  /** 影响说明（如「直接对标 65E7Q」） */
  impactText: string;
  /** 近一月销量（台） */
  sales: number;
  /** 近一月销售额（万元） */
  amount: number;
  /** 副标题（竞品百科头部） */
  sub: string;
  /** 市场定位 */
  position: string;
  /** 对我品的影响判断 */
  impact: string;
  /** 来源店铺名称（V1.1：竞品百科产品信息下方的店铺跳转，后端待提供） */
  shopName?: string;
  /** 来源店铺链接（V1.1，后端待提供） */
  shopUrl?: string | null;
}
/** 竞品上新分页结果 */
export interface ILaunchPage {
  list: ILaunchRow[];
  total: number;
}
