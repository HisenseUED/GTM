/*
 * @Description: 竞品上新提醒接口（V1.1 新增）：AI 总结与建议、竞品上新明细（含竞品百科所需字段）。
 *   后端暂未提供，当前仅设计演示 / mock 模式可用；后端就绪后改为真实接口（路径 /gtm/launch/*）
 */
import dayjs from 'dayjs';
import type { IAiSummary } from '../../types/gtm';
import type { ILaunchFilter, ILaunchPage, ILaunchRow, LaunchImpactLevel } from '../../types/gtm-pages';
import { demoShopUrl } from './demo-api';
import { USE_GTM_MOCK, gtmRequest, mockSuccess, unwrap } from './request';
// 影响等级对应的颜色
export const LAUNCH_IMPACT_COLOR: Record<LaunchImpactLevel, string> = {
  high: '#f76560', // Arco red-5
  medium: '#ff9a2e', // Arco orange-5
  low: '#22bbb3', // 主题 primary-5
};
// 影响等级文案
export const LAUNCH_IMPACT_LABEL: Record<LaunchImpactLevel, string> = { high: '高影响', medium: '中影响', low: '低影响' };
// 演示行定义：距今天数、品牌、型号、渠道、品类、细分、规格、首发价、近一周均价、影响、销量、销额、副标题、定位、影响判断
interface IDemoLaunch {
  daysAgo: number;
  brand: string;
  model: string;
  channel: string;
  category: string;
  subCategory: string;
  specs: string[];
  firstPrice: number;
  weekAvgPrice: number;
  impactLevel: LaunchImpactLevel;
  impactPercent: number;
  impactText: string;
  sales: number;
  amount: number;
  sub: string;
  position: string;
  impact: string;
}
const DEMO_LAUNCHES: IDemoLaunch[] = [
  {
    daysAgo: 0, brand: 'TCL', model: '65Q9L PRO', channel: '京东', category: '电视', subCategory: '平板电视',
    specs: ['65寸', 'Mini LED', '120Hz', '4+64GB'], firstPrice: 6299, weekAvgPrice: 5522,
    impactLevel: 'high', impactPercent: 85, impactText: '直接对标65E7Q', sales: 1286, amount: 709.8,
    sub: 'Mini LED电视 · 中高端价格带', position: 'Mini LED电视 · 中高端价格带',
    impact: '与海信 65E7Q 价格带高度重叠，配置对标高，TCL降价后价差缩小至 ¥217，建议强化画质调校与系统生态优势的传播。',
  },
  {
    daysAgo: 0, brand: '美的', model: '鲜净感508 Ultra', channel: '天猫', category: '冰箱', subCategory: '冰箱',
    specs: ['508L', '超薄嵌入', '净味除菌', '一级能效'], firstPrice: 9999, weekAvgPrice: 8999,
    impactLevel: 'medium', impactPercent: 60, impactText: '冰箱品类需关注', sales: 892, amount: 802.9,
    sub: '超薄嵌入冰箱 · 高端价格带', position: '超薄嵌入冰箱 · 高端价格带',
    impact: '与海信 BCD-508WTDGVBP 直接对标，美的在嵌入工艺和净味技术上有品牌积累，建议强化我品养鲜技术与能耗表现。',
  },
  {
    daysAgo: 0, brand: '小米', model: 'S Pro 65 2026款', channel: '全渠道', category: '电视', subCategory: '平板电视',
    specs: ['65寸', 'Mini LED', '1200nits', '4+64GB'], firstPrice: 4499, weekAvgPrice: 4199,
    impactLevel: 'low', impactPercent: 40, impactText: '价格带不同', sales: 1523, amount: 639.5,
    sub: 'Mini LED电视 · 性价比价格带', position: 'Mini LED电视 · 性价比价格带',
    impact: '价格低于我品 55E5N，但尺寸更大，存在降维打击风险。需关注其向上渗透情况，当前对 65E7Q 影响有限。',
  },
  {
    daysAgo: 1, brand: '华为', model: 'VISION 5 PRO 65', channel: '京东', category: '电视', subCategory: '平板电视',
    specs: ['65寸', '4K', '鸿蒙系统', '3+32GB'], firstPrice: 4999, weekAvgPrice: 4704,
    impactLevel: 'medium', impactPercent: 55, impactText: '中低端价格带', sales: 623, amount: 293.1,
    sub: '智慧屏电视 · 中高端价格带', position: '智慧屏电视 · 鸿蒙生态',
    impact: '凭借鸿蒙生态吸引华为手机用户群体，对中低端价格带形成一定分流，建议强化我品画质参数与内容生态的对比传播。',
  },
  {
    daysAgo: 2, brand: '创维', model: '65A7H PRO', channel: '京东', category: '电视', subCategory: '平板电视',
    specs: ['65寸', '4K', '120Hz', '3+64GB'], firstPrice: 5299, weekAvgPrice: 4939,
    impactLevel: 'high', impactPercent: 70, impactText: '直接对标55E5N', sales: 986, amount: 487.2,
    sub: '4K智能电视 · 中端价格带', position: '4K智能电视 · 中端价格带',
    impact: '直接对标海信 55E5N/65E3N 系列，价格接近但品牌力稍弱，建议通过音质与内容生态差异化竞争。',
  },
  {
    daysAgo: 11, brand: '海尔', model: '卡萨帝 BCD-505WGCTDB9', channel: '天猫', category: '冰箱', subCategory: '冰箱',
    specs: ['505L', '零距离嵌入', '双循环', '一级能效'], firstPrice: 12999, weekAvgPrice: 11999,
    impactLevel: 'medium', impactPercent: 58, impactText: '高端冰箱价格带', sales: 412, amount: 494.4,
    sub: '嵌入冰箱 · 高端价格带', position: '嵌入冰箱 · 高端价格带',
    impact: '主打高端嵌入场景，与我品旗舰冰箱价格带部分重叠，建议关注其终端陈列与促销节奏。',
  },
  {
    daysAgo: 14, brand: '格力', model: '云锦III KFR-35GW', channel: '京东', category: '空调', subCategory: '家用空调',
    specs: ['1.5匹', '新一级能效', '自清洁', '智能语音'], firstPrice: 3999, weekAvgPrice: 3599,
    impactLevel: 'medium', impactPercent: 52, impactText: '主销价格带重叠', sales: 1760, amount: 633.4,
    sub: '壁挂空调 · 主销价格带', position: '壁挂空调 · 主销价格带',
    impact: '与我品 1.5 匹主销款价格带重叠，格力渠道优势明显，建议强化我品健康新风与静音卖点。',
  },
  {
    daysAgo: 18, brand: '小天鹅', model: '水魔方 TG100V88', channel: '天猫', category: '洗衣机', subCategory: '洗衣机',
    specs: ['10kg', '洗烘一体', '微泡净洗', '一级能效'], firstPrice: 3699, weekAvgPrice: 3399,
    impactLevel: 'low', impactPercent: 38, impactText: '价格带不同', sales: 905, amount: 307.6,
    sub: '洗烘一体机 · 中端价格带', position: '洗烘一体机 · 中端价格带',
    impact: '价格带略低于我品洗烘一体主力款，当前分流有限，建议持续跟踪其渠道促销力度。',
  },
  {
    daysAgo: 20, brand: 'TCL', model: '75Q10H', channel: '京东', category: '电视', subCategory: '平板电视',
    specs: ['75寸', 'Mini LED', '144Hz', '4+128GB'], firstPrice: 7999, weekAvgPrice: 7299,
    impactLevel: 'high', impactPercent: 78, impactText: '直接对标75E8N Pro', sales: 538, amount: 392.7,
    sub: 'Mini LED电视 · 高端大屏', position: 'Mini LED电视 · 高端大屏',
    impact: '75 寸高端大屏直接对标海信 75E8N Pro，高刷与内存配置略占优，建议强化我品控光分区与画质调校优势。',
  },
  {
    daysAgo: 22, brand: '康佳', model: '65E9 PRO', channel: '拼多多', category: '电视', subCategory: '平板电视',
    specs: ['65寸', '4K', '120Hz', '3+64GB'], firstPrice: 3299, weekAvgPrice: 2999,
    impactLevel: 'low', impactPercent: 30, impactText: '低价区间', sales: 2105, amount: 631.3,
    sub: '4K智能电视 · 入门价格带', position: '4K智能电视 · 入门价格带',
    impact: '聚焦拼多多低价走量，与我品主销价格带距离较大，需关注其向上渗透情况。',
  },
  {
    daysAgo: 25, brand: '荣耀', model: '智慧屏 X5 75', channel: '抖音', category: '电视', subCategory: '平板电视',
    specs: ['75寸', '4K', '120Hz', '4+64GB'], firstPrice: 4299, weekAvgPrice: 3999,
    impactLevel: 'medium', impactPercent: 50, impactText: '直播渠道分流', sales: 1180, amount: 471.8,
    sub: '智慧屏电视 · 性价比大屏', position: '智慧屏电视 · 性价比大屏',
    impact: '依托抖音直播放量，对 75 寸中端价格带形成分流，建议关注直播间破价与我品价格体系的联动。',
  },
  {
    daysAgo: 28, brand: '方太', model: 'EMC7 油烟机', channel: '天猫', category: '厨卫', subCategory: '油烟机',
    specs: ['25m³/min', '一级能效', '智能巡航', '静音'], firstPrice: 6999, weekAvgPrice: 6499,
    impactLevel: 'low', impactPercent: 35, impactText: '高端厨电', sales: 326, amount: 211.9,
    sub: '侧吸油烟机 · 高端价格带', position: '侧吸油烟机 · 高端价格带',
    impact: '定位高端厨电，与我品油烟机旗舰款存在一定重叠，当前影响有限，建议持续观察。',
  },
];
/**
 * 构造明细行（日期相对今天，保证任意时间打开演示都有数据）
 * @param {IDemoLaunch} item 演示定义
 * @param {number} index 序号
 * @returns {ILaunchRow} 行
 */
function toRow(item: IDemoLaunch, index: number): ILaunchRow {
  const date = dayjs().subtract(item.daysAgo, 'day');
  const monday = date.subtract((date.day() + 6) % 7, 'day');
  // V1.1：竞品百科的来源店铺（演示数据按首发渠道拼链接）
  const shopChannel = item.channel === '全渠道' ? '京东' : item.channel;
  const shopName = `${item.brand}${shopChannel}官方旗舰店`;
  return {
    id: `launch-${index + 1}`,
    month: date.format('YYYY-MM'),
    week: `${monday.format('MM.DD')}~${monday.add(6, 'day').format('MM.DD')}`,
    brand: item.brand,
    model: item.model,
    channel: item.channel,
    category: item.category,
    subCategory: item.subCategory,
    specs: item.specs,
    launchDate: date.format('YYYY-MM-DD'),
    firstPrice: item.firstPrice,
    weekAvgPrice: item.weekAvgPrice,
    impactLevel: item.impactLevel,
    impactPercent: item.impactPercent,
    impactText: item.impactText,
    sales: item.sales,
    amount: item.amount,
    sub: item.sub,
    position: item.position,
    impact: item.impact,
    shopName,
    shopUrl: demoShopUrl(shopChannel, shopName),
  };
}
/**
 * 上市日期范围起止（毫秒，闭区间）
 * @param {ILaunchFilter} filter 筛选
 * @returns {[number, number]} 起止
 */
function dateRangeOf(filter: ILaunchFilter): [number, number] {
  const today = dayjs().startOf('day');
  const end = today.endOf('day').valueOf();
  switch (filter.dateRange) {
    case 'today':
      return [today.valueOf(), end];
    case 'yesterday':
      return [today.subtract(1, 'day').valueOf(), today.subtract(1, 'day').endOf('day').valueOf()];
    case '30d':
      return [today.subtract(29, 'day').valueOf(), end];
    case 'custom':
      return filter.customRange ? [dayjs(filter.customRange[0]).startOf('day').valueOf(), dayjs(filter.customRange[1]).endOf('day').valueOf()] : [0, end];
    default:
      return [today.subtract(6, 'day').valueOf(), end];
  }
}
/**
 * 当前品类下可选品牌（演示：由全部上新数据汇总）
 * @param {string} category 品类（all 为全部）
 * @returns {string[]} 品牌
 */
export function getLaunchBrandOptions(category: string): string[] {
  const brands = DEMO_LAUNCHES.filter((item) => category === 'all' || item.category === category).map((item) => item.brand);
  return Array.from(new Set(brands));
}
/**
 * 获取竞品上新明细（默认按上市日期倒序，前端分页）
 * @param {ILaunchFilter} filter 筛选
 * @param {number} page 页码
 * @param {number} pageSize 每页条数
 * @returns {Promise<ILaunchPage>} 明细
 */
export function getLaunchListApi(filter: ILaunchFilter, page: number, pageSize: number): Promise<ILaunchPage> {
  if (USE_GTM_MOCK) {
    const [start, end] = dateRangeOf(filter);
    const all = DEMO_LAUNCHES.map(toRow)
      .filter((row) => {
        const time = dayjs(row.launchDate).valueOf();
        return time >= start && time <= end;
      })
      .filter((row) => filter.category === 'all' || row.category === filter.category)
      .filter((row) => !filter.subCategories.length || filter.subCategories.includes(row.subCategory))
      .filter((row) => !filter.channels.length || filter.channels.includes(row.channel) || row.channel === '全渠道')
      .filter((row) => !filter.brands.length || filter.brands.includes(row.brand))
      .sort((a, b) => b.launchDate.localeCompare(a.launchDate));
    return unwrap(
      mockSuccess<ILaunchPage>({ list: all.slice((page - 1) * pageSize, page * pageSize), total: all.length }, 400),
    );
  }
  return unwrap(
    gtmRequest<ILaunchPage>({
      url: '/gtm/gtm-backed/gtm/launch/list',
      method: 'post',
      data: { ...filter, page, pageSize },
    }),
  );
}
/**
 * 获取 AI 总结与建议（高影响新品 / 值得关注 / GTM 决策 三卡 + 追问）
 * @param {ILaunchFilter} filter 筛选
 * @returns {Promise<IAiSummary>} 总结
 */
export function getLaunchSummaryApi(filter: ILaunchFilter): Promise<IAiSummary> {
  if (USE_GTM_MOCK) {
    return unwrap(
      mockSuccess<IAiSummary>(
        {
          generatedAt: Date.now(),
          cards: [
            {
              key: 'high',
              label: '重点风险',
              title: '高影响新品',
              tagType: 'error',
              content: '本月发现 2 款高影响竞品新品，与我品主力型号直接对标。',
              points: [
                'TCL 65Q9L PRO：Mini LED + 120Hz，到手 ¥5,522，直接对标 65E7Q',
                '创维 65A7H PRO：4K + 120Hz，到手 ¥4,939，直接对标 55E5N',
                '趋势：头部竞品加速新品迭代，中端价格带竞争加剧',
              ],
            },
            {
              key: 'watch',
              label: '观察预警',
              title: '值得关注',
              tagType: 'warning',
              content: '3 款新品需持续观察市场表现与销量走势。',
              points: [
                '美的 鲜净感508 Ultra：嵌入冰箱首发热销，892 台/月，对标我品 508 系列',
                '华为 VISION 5 PRO 65：鸿蒙生态加持，对中低端形成分流',
                '小米 S Pro 65 2026：低价走量（1,523 台/月），存在向上渗透风险',
              ],
            },
            {
              key: 'price',
              label: '趋势提示',
              title: '价格带变化',
              tagType: 'info',
              content: '新品集中在 4,000–6,000 元价格带，与我品主力型号重合度高。',
              points: [
                '中端价格带：TCL、创维新品首发价 ¥4,939–¥5,522，直接冲击 65E7Q、55E5N',
                '低价入场：小米 S Pro 65 首发 ¥4,199，价格带下探',
                '趋势：头部竞品加速新品迭代，中端价格带竞争加剧',
              ],
            },
          ],
          suggestions: [
            '新品应对 强化 65E7Q 画质调校与系统生态优势的传播',
            '终端推广 加快我品 508 系列终端推广节奏，突出养鲜技术',
            '价格策略 在画质与内容生态上做差异化传播，避免直接价格战',
            '持续跟踪 监测小米 S Pro 65 销量走势，评估向上渗透风险',
          ],
          followUps: ['TCL 新品影响评估', '竞品新品卖点对比', '美的冰箱应对策略'],
        },
        500,
      ),
    );
  }
  return unwrap(gtmRequest<IAiSummary>({ url: '/gtm/gtm-backed/gtm/launch/summary', method: 'post', data: filter }));
}

/**
 * 当前日期竞品上新数量（左侧目录「竞品上新提醒」角标）
 * @returns {Promise<number>} 今日上新款数
 */
export function getLaunchTodayCountApi(): Promise<number> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<number>(DEMO_LAUNCHES.filter((item) => item.daysAgo === 0).length, 150));
  }
  return unwrap(gtmRequest<number>({ url: '/gtm/gtm-backed/gtm/launch/today-count', method: 'get' }));
}

/** 竞品百科近一周指标 */
export interface ILaunchWeekMetrics {
  /** 近一周销量（台） */
  units: number;
  /** 近一周销售额（万元） */
  amount: number;
  /** 近一周均价（元） */
  avgPrice: number | null;
}

// 近一周按近一月的 25% 估算（演示口径，后端提供近一周口径后替换）
const WEEK_RATIO = 0.25;

/**
 * 竞品百科指标卡（PRD V1.1 5.6.3）：近一周销量 / 近一周销售额 / 近一周均价
 * @param {ILaunchRow} row 竞品
 * @returns {ILaunchWeekMetrics} 近一周指标
 */
export function getLaunchWeekMetrics(row: ILaunchRow): ILaunchWeekMetrics {
  return {
    units: Math.max(1, Math.round(row.sales * WEEK_RATIO)),
    amount: Number((row.amount * WEEK_RATIO).toFixed(1)),
    avgPrice: row.weekAvgPrice,
  };
}

/**
 * 获取单个竞品上新详情（移动端竞品百科页按 id 加载）
 * @param {string} id 竞品 id
 * @returns {Promise<ILaunchRow>} 竞品
 */
export async function getLaunchDetailApi(id: string): Promise<ILaunchRow> {
  const all: ILaunchFilter = { category: 'all', subCategories: [], channels: [], brands: [], dateRange: 'custom', customRange: null };
  const page = await getLaunchListApi(all, 1, 1000);
  const row = page.list.find((item) => item.id === id);
  if (!row) {
    throw new Error('加载失败，请刷新后重试');
  }
  return row;
}
