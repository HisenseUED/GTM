/*
 * @Description: GTM 筛选条件默认值与联动纯函数
 */
import { ALL_VALUE, CATEGORY_TREE, COLOR_FILTER_CATEGORY } from '../constants/gtm';
import type {
  ICategoryNode,
  ICompetitorFilter,
  IDailyFilter,
  IInspectionFilter,
  IOption,
  IPeriodValue,
} from '../types/gtm';

/**
 * 默认时间周期：今日
 * @returns {IPeriodValue} 时间周期
 */
export function createDefaultPeriod(): IPeriodValue {
  return { type: 'today', range: null };
}

/**
 * 每日重点工作默认筛选：全渠道 + 账号所属品类 + 细分全部 + 今日
 * @param {string} category 账号所属品类
 * @returns {IDailyFilter} 筛选条件
 */
export function createDailyFilter(category: string): IDailyFilter {
  return { channels: [], category, subCategories: [], period: createDefaultPeriod() };
}

/**
 * 我品价格巡检默认筛选：账号所属品类 + 细分全部 + 抓取时间今日
 * @param {string} category 账号所属品类
 * @returns {IInspectionFilter} 筛选条件
 */
export function createInspectionFilter(category: string): IInspectionFilter {
  return {
    channels: [],
    category,
    subCategories: [],
    activityId: ALL_VALUE,
    period: createDefaultPeriod(),
    warnLevels: [],
    processStatus: 'all',
    shopName: ALL_VALUE,
    models: [],
    colors: [],
  };
}

/**
 * 竞品价格监控默认筛选
 * @param {string} category 账号所属品类
 * @returns {ICompetitorFilter} 筛选条件
 */
export function createCompetitorFilter(category: string): ICompetitorFilter {
  return {
    category,
    subCategories: [],
    ownModels: [],
    competitorBrands: [],
    competitorModels: [],
    channel: ALL_VALUE,
    priceGap: ALL_VALUE,
    period: createDefaultPeriod(),
    colors: [],
  };
}

/**
 * 是否展示颜色筛选（仅冰箱品类）
 * @param {string} category 品类
 * @returns {boolean} 是否展示
 */
export function isColorFilterVisible(category: string): boolean {
  return category === COLOR_FILTER_CATEGORY;
}

/**
 * 品类选项
 * @param {string} allLabel 全部选项文案
 * @returns {IOption[]} 选项
 */
export function getCategoryOptions(allLabel = '全部品类', tree: ICategoryNode[] = CATEGORY_TREE): IOption[] {
  return [{ label: allLabel, value: ALL_VALUE }, ...tree.map((item) => ({ label: item.label, value: item.value }))];
}

/**
 * 品类细分选项（随品类联动）
 * @param {string} category 品类
 * @param {string} allLabel 全部选项文案
 * @returns {IOption[]} 选项
 */
export function getSubCategoryOptions(
  category: string,
  allLabel = '全部品类细分',
  tree: ICategoryNode[] = CATEGORY_TREE,
): IOption[] {
  const nodes = category === ALL_VALUE ? tree : tree.filter((item) => item.value === category);
  const children = nodes.flatMap((item) => item.children);
  return [{ label: allLabel, value: ALL_VALUE }, ...children.map((name) => ({ label: name, value: name }))];
}

/**
 * 自定义周期是否缺少日期范围（自定义时日期范围必填）
 * @param {IPeriodValue} period 时间周期
 * @returns {boolean} 是否缺少
 */
export function isCustomRangeMissing(period: IPeriodValue): boolean {
  return period.type === 'custom' && !period.range;
}

/**
 * 深拷贝筛选条件（用于"已提交筛选"快照）
 * @param {T} filter 筛选条件
 * @returns {T} 副本
 */
export function cloneFilter<T>(filter: T): T {
  return JSON.parse(JSON.stringify(filter)) as T;
}

/**
 * 每日重点工作筛选转我品价格巡检筛选（从每日重点工作跳转时携带筛选项）
 * 渠道：每日重点工作为字典值（已知渠道为英文枚举），巡检按渠道中文名过滤，需转回中文名
 * @param {IDailyFilter} filter 每日重点工作筛选
 * @param {IOption[]} channelList 渠道字典（label 为中文名）
 * @returns {Partial<IInspectionFilter>} 巡检筛选（仅包含可对应的字段）
 */
export function dailyToInspectionFilter(filter: IDailyFilter, channelList: IOption[]): Partial<IInspectionFilter> {
  const channels = filter.channels.map((value) => channelList.find((item) => item.value === value)?.label || value);
  const { type, range } = filter.period;
  return {
    channels,
    category: filter.category,
    subCategories: [...filter.subCategories],
    period: { type, range: range ? [range[0], range[1]] : null },
  };
}
