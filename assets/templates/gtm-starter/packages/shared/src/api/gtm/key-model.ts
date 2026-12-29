/*
 * @Description: 重点产品表现接口（V1.1 新增）：AI 智能归因、重点产品明细、可选型号、已选重点产品读写。
 *   后端暂未提供，当前仅设计演示 / mock 模式可用；后端就绪后改为真实接口（路径 /gtm/key-model/*）
 */
import dayjs from 'dayjs';
import type { IAiSummary } from '../../types/gtm';
import type {
  IKeyModelFilter,
  IKeyModelOption,
  IKeyModelPeriodOption,
  IKeyModelRow,
  IKeyModelTable,
  KeyModelPeriodMode,
} from '../../types/gtm-pages';
import { USE_GTM_MOCK, gtmRequest, mockSuccess, unwrap } from './request';
// 可选的重点产品最多个数
export const KEY_MODEL_MAX = 100;
// 渠道 / 核心分类选项（演示字典）
export const KEY_MODEL_CHANNELS = ['京东', '淘天', '抖音', '拼多多'];
export const KEY_MODEL_CORE_TYPES = ['LED', 'Mini LED', 'OLED', 'Laser'];
// Mock 模式下已选重点产品的本地存储 key
const STORAGE_KEY = 'gtm-key-model-selection';
// 默认重点产品（与演示 Demo 明细表一致）
const DEFAULT_SELECTION = [
  'Vidda 65V5K',
  'Vidda 65V5K Pro',
  '海信 75E7K',
  '海信 75E8N Pro',
  'Vidda 55V5K',
  '海信 85E8K',
  '海信 55E7H',
  '海信 100E8K',
];
const opt = (name: string, brand: string, category: string, subCategory: string, coreType: string): IKeyModelOption => ({
  name,
  brand,
  category,
  subCategory,
  coreType,
});
// 可选型号字典（演示）
const MODEL_OPTIONS: IKeyModelOption[] = [
  opt('海信 65E7Q', '海信', '电视', '平板电视', 'LED'),
  opt('海信 75E8N Pro', '海信', '电视', '平板电视', 'Mini LED'),
  opt('海信 55E5N', '海信', '电视', '平板电视', 'LED'),
  opt('海信 85E8K', '海信', '电视', '平板电视', 'Mini LED'),
  opt('海信 65E5N Pro', '海信', '电视', '平板电视', 'LED'),
  opt('海信 75E7K', '海信', '电视', '平板电视', 'Mini LED'),
  opt('海信 55E7H', '海信', '电视', '平板电视', 'LED'),
  opt('海信 100E8K', '海信', '电视', '平板电视', 'Laser'),
  opt('海信 65A7H PRO', '海信', '电视', '平板电视', 'LED'),
  opt('海信 85E7N', '海信', '电视', '平板电视', 'Mini LED'),
  opt('Vidda 55V5K', 'Vidda', '电视', '平板电视', 'LED'),
  opt('Vidda 65V5K', 'Vidda', '电视', '平板电视', 'LED'),
  opt('Vidda 65V5K Pro', 'Vidda', '电视', '平板电视', 'Mini LED'),
  opt('Vidda 75V7K', 'Vidda', '电视', '平板电视', 'Mini LED'),
  opt('Vidda 85V3K', 'Vidda', '电视', '平板电视', 'LED'),
  opt('TCL 65Q9L PRO', 'TCL', '电视', '平板电视', 'Mini LED'),
  opt('TCL 75Q10H', 'TCL', '电视', '平板电视', 'Mini LED'),
  opt('TCL 55V8G', 'TCL', '电视', '平板电视', 'LED'),
  opt('创维 65A5D', '创维', '电视', '平板电视', 'LED'),
  opt('创维 75A5D', '创维', '电视', '平板电视', 'LED'),
  opt('小米 电视 S65', '小米', '电视', '平板电视', 'Mini LED'),
  opt('小米 电视 ES75', '小米', '电视', '平板电视', 'LED'),
  opt('华为 智慧屏 S65', '华为', '电视', '平板电视', 'LED'),
  opt('华为 智慧屏 V75', '华为', '电视', '平板电视', 'Mini LED'),
  opt('康佳 65E9', '康佳', '电视', '平板电视', 'LED'),
  opt('长虹 65D7 PRO', '长虹', '电视', '平板电视', 'LED'),
  opt('海信 BCD-516WTDGVBP', '海信', '冰箱', '冰箱', '十字对开门'),
  opt('海信 BCD-606WTDGVBP', '海信', '冰箱', '冰箱', '对开门'),
  opt('海信 BCD-452WMK1DP', '海信', '冰箱', '冰箱', '多门'),
  opt('容声 BCD-513WKK1FPG', '容声', '冰箱', '冰箱', '十字对开门'),
  opt('海尔 BCD-520WGHFD14S8U1', '海尔', '冰箱', '冰箱', '对开门'),
  opt('美的 BCD-508WTPZM', '美的', '冰箱', '冰箱', '多门'),
  opt('海信 KFR-35GW/A8X700Z-A1', '海信', '空调', '家用空调', '一级'),
  opt('海信 KFR-72LW/A8X700Z-A1', '海信', '空调', '家用空调', '一级'),
  opt('格力 KFR-35GW/NDLaA', '格力', '空调', '家用空调', '一级'),
  opt('美的 KFR-35GW/N8MHA1', '美的', '空调', '家用空调', '一级'),
  opt('海信 HG100DG12F', '海信', '洗衣机', '洗衣机', '洗烘一体'),
  opt('海信 HG100DSE12F', '海信', '洗衣机', '洗衣机', '滚筒'),
  opt('海尔 EG100HBDC8SU1', '海尔', '洗衣机', '洗衣机', '洗烘一体'),
  opt('小天鹅 TG100V88WMUIADY5', '小天鹅', '洗衣机', '洗衣机', '滚筒'),
  opt('海信 CXW-230-HQ708', '海信', '厨卫', '油烟机', '油烟机'),
  opt('海信 JZT-HB301', '海信', '厨卫', '燃气灶', '燃气灶'),
  opt('方太 EMC7油烟机', '方太', '厨卫', '油烟机', '油烟机'),
  opt('老板 60X2油烟机', '老板', '厨卫', '油烟机', '油烟机'),
];
// 默认重点产品的基础指标（来自演示 Demo）：渠道、销量、销量环比、销额(万)、销额环比、均价、均价环比、份额、份额变化、排名、排名变化
type BaseMetric = [string, number, number, number, number, number, number, number, number, number, number];
const BASE_METRICS: Record<string, BaseMetric> = {
  'Vidda 65V5K': ['京东', 1286, -8.6, 682.3, -11.2, 5305, -2.8, 22.3, -0.8, 1, 0],
  'Vidda 65V5K Pro': ['淘天', 1498, -2.3, 613.6, -8.3, 4099, -6.2, 18.7, -0.4, 2, 0],
  '海信 75E7K': ['京东', 782, 4.1, 546.0, 5.8, 6982, 1.6, 24.1, 0.3, 3, 1],
  '海信 75E8N Pro': ['全渠道', 718, 5.2, 506.2, 6.7, 7050, 1.4, 28.5, 0.5, 4, -1],
  'Vidda 55V5K': ['拼多多', 1866, -11.5, 471.7, -13.1, 2529, -1.8, 31.2, -0.1, 5, 0],
  '海信 85E8K': ['京东', 342, 3.8, 452.9, 4.5, 13243, 0.7, 35.6, 1.2, 6, 0],
  '海信 55E7H': ['抖音', 924, -3.7, 395.0, 1.5, 4275, 5.4, 16.8, 0.2, 7, 1],
  '海信 100E8K': ['全渠道', 68, 8.3, 293.1, 9.6, 43103, 1.2, 42.1, 2.0, 8, 1],
};
/**
 * 由型号名生成稳定的伪随机数（0~1）
 * @param {string} name 型号
 * @param {number} salt 盐值
 * @returns {number} 随机数
 */
function seeded(name: string, salt: number): number {
  let h = salt * 2654435761;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) % 1000003;
  }
  return (h % 10000) / 10000;
}
/**
 * 生成周期展示文案（月 / 周）
 * @param {KeyModelPeriodMode} mode 粒度
 * @param {string} period 周期取值
 * @returns {{ month: string; week: string }} 月、周文案
 */
function periodLabels(mode: KeyModelPeriodMode, period: string): { month: string; week: string } {
  if (mode === 'month') {
    return { month: period, week: '—' };
  }
  const start = dayjs(period);
  const end = start.add(6, 'day');
  return { month: start.format('YYYY-MM'), week: `${start.format('MM.DD')}~${end.format('MM.DD')}` };
}
/**
 * 构造某型号的明细行
 * @param {IKeyModelOption} model 型号
 * @param {IKeyModelFilter} filter 筛选
 * @returns {IKeyModelRow} 行
 */
function buildRow(model: IKeyModelOption, filter: IKeyModelFilter): IKeyModelRow {
  const base = BASE_METRICS[model.name];
  const labels = periodLabels(filter.periodMode, filter.period);
  const s = (salt: number): number => seeded(model.name, salt);
  const [channel, units, unitsMoM, amount, amountMoM, avgPrice, avgPriceMoM, share, shareChange, rank, rankChange] =
    base ||
    ([
      KEY_MODEL_CHANNELS[Math.floor(s(1) * KEY_MODEL_CHANNELS.length)],
      Math.round(200 + s(2) * 1500),
      Number(((s(3) - 0.5) * 20).toFixed(1)),
      Number((150 + s(4) * 450).toFixed(1)),
      Number(((s(5) - 0.5) * 20).toFixed(1)),
      Math.round(2500 + s(6) * 9000),
      Number(((s(7) - 0.5) * 10).toFixed(1)),
      Number((10 + s(8) * 30).toFixed(1)),
      Number(((s(9) - 0.5) * 3).toFixed(1)),
      9,
      0,
    ] as BaseMetric);
  return {
    id: model.name,
    month: labels.month,
    week: labels.week,
    brand: model.brand,
    model: model.name.replace(`${model.brand} `, ''),
    channel,
    coreType: model.coreType,
    units,
    unitsMoM,
    amount,
    amountMoM,
    avgPrice,
    avgPriceMoM,
    share,
    shareChange,
    rank,
    rankChange,
  };
}
/**
 * 读取已选重点产品
 * @returns {string[]} 型号名列表
 */
function readSelection(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : null;
    if (Array.isArray(list) && list.every((item) => typeof item === 'string')) {
      return list as string[];
    }
  } catch (error) {
    // 本地存储不可用时使用默认选择
  }
  return DEFAULT_SELECTION;
}
/**
 * 周期选项：周取近 8 个自然周（周一起），月取近 6 个月
 * @param {KeyModelPeriodMode} mode 粒度
 * @returns {IKeyModelPeriodOption[]} 选项
 */
export function getKeyModelPeriodOptions(mode: KeyModelPeriodMode): IKeyModelPeriodOption[] {
  if (mode === 'month') {
    return Array.from({ length: 6 }, (_, i) => {
      const m = dayjs().subtract(i, 'month');
      return { label: m.format('YYYY年MM月'), value: m.format('YYYY-MM') };
    });
  }
  // 上一个完整自然周（周一~周日）起，向前 8 周
  const lastMonday = dayjs().startOf('day').subtract((dayjs().day() + 6) % 7, 'day').subtract(7, 'day');
  return Array.from({ length: 8 }, (_, i) => {
    const start = lastMonday.subtract(i, 'week');
    return {
      label: `${start.format('YYYY-MM-DD')} ~ ${start.add(6, 'day').format('YYYY-MM-DD')}`,
      value: start.format('YYYY-MM-DD'),
    };
  });
}
/**
 * 获取可选重点产品型号字典
 * @returns {Promise<IKeyModelOption[]>} 型号字典
 */
export function getKeyModelOptionsApi(): Promise<IKeyModelOption[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<IKeyModelOption[]>(MODEL_OPTIONS, 200));
  }
  return unwrap(gtmRequest<IKeyModelOption[]>({ url: '/gtm/gtm-backed/gtm/key-model/options', method: 'get' }));
}
/**
 * 获取已选重点产品（型号名列表）
 * @returns {Promise<string[]>} 型号名
 */
export function getKeyModelSelectionApi(): Promise<string[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<string[]>(readSelection(), 100));
  }
  return unwrap(gtmRequest<string[]>({ url: '/gtm/gtm-backed/gtm/key-model/selection', method: 'get' }));
}
/**
 * 保存已选重点产品
 * @param {string[]} models 型号名列表
 * @returns {Promise<string[]>} 保存后的型号名
 */
export function saveKeyModelSelectionApi(models: string[]): Promise<string[]> {
  if (USE_GTM_MOCK) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
    return unwrap(mockSuccess<string[]>(models, 200));
  }
  return unwrap(
    gtmRequest<string[]>({ url: '/gtm/gtm-backed/gtm/key-model/selection', method: 'post', data: { models } }),
  );
}
/**
 * 获取重点产品明细（按已选重点产品、渠道、核心分类过滤）
 * @param {IKeyModelFilter} filter 筛选
 * @returns {Promise<IKeyModelTable>} 明细
 */
export function getKeyModelTableApi(filter: IKeyModelFilter): Promise<IKeyModelTable> {
  if (USE_GTM_MOCK) {
    const selection = readSelection();
    const all = selection
      .map((name) => MODEL_OPTIONS.find((item) => item.name === name))
      .filter((item): item is IKeyModelOption => !!item)
      // V1.1：按品类过滤（全部品类不过滤）
      .filter((item) => !filter.category || filter.category === 'all' || item.category === filter.category)
      .map((model) => buildRow(model, filter));
    const list = all
      .filter((row) => !filter.channels.length || filter.channels.includes(row.channel) || row.channel === '全渠道')
      .filter((row) => !filter.coreTypes.length || filter.coreTypes.includes(row.coreType));
    return unwrap(mockSuccess<IKeyModelTable>({ list, modelCount: selection.length }, 400));
  }
  return unwrap(
    gtmRequest<IKeyModelTable>({ url: '/gtm/gtm-backed/gtm/key-model/table', method: 'post', data: filter }),
  );
}
/**
 * 获取 AI 智能归因（销量下滑 / 价格波动 / 份额变化 三卡 + 追问）
 * @param {IKeyModelFilter} filter 筛选
 * @returns {Promise<IAiSummary>} 归因
 */
export function getKeyModelSummaryApi(filter: IKeyModelFilter): Promise<IAiSummary> {
  if (USE_GTM_MOCK) {
    return unwrap(
      mockSuccess<IAiSummary>(
        {
          generatedAt: Date.now(),
          cards: [
            {
              key: 'sales',
              label: '重点风险',
              title: '销量下滑归因',
              tagType: 'error',
              content: '共有 3 款型号销量下滑：65E7Q、55E5N、65E3N Pro',
              points: [
                '65E7Q：-8.6%，65寸价格带竞争加剧，中端分流明显',
                '55E5N：-11.5%，拼多多渠道破价引发内耗，主力机型承压',
                '趋势：中低端价格带波动加大，高端大屏持续增长',
              ],
            },
            {
              key: 'price',
              label: '观察预警',
              title: '价格波动分析',
              tagType: 'warning',
              content: '2 款型号均价波动超 5%：65E5N Pro（-6.2%）、55E7H（+5.4%）',
              points: [
                '大幅下降：65E5N Pro ¥4,099，降幅 6.2%，大促让利拉低均价',
                '小幅下降：65E7Q -2.8%、55E5N -1.8%，价格战波及中高端',
                '大幅上升：55E7H +5.4%，高端配置升级带动均价上行',
              ],
            },
            {
              key: 'share',
              label: '趋势提示',
              title: '份额变化归因',
              tagType: 'info',
              content: '份额变化较大型号：85E8K（+1.2pct）、75E8N Pro（+0.5pct）、65E7Q（-0.8pct）',
              points: [
                '上升：85E8K 高端大屏需求旺盛，85 寸份额持续扩大',
                '下降：65E7Q 价格带竞争分流，65 寸份额下滑 0.8pct',
                '趋势：高端大屏份额持续扩大，中端 65 寸份额承压',
              ],
            },
          ],
          suggestions: [
            '立即处理 强化 65E7Q 画质与生态差异化传播，巩固中高端份额',
            '重点核查 55E5N 拼多多渠道破价，排查价格内耗来源',
            '策略调整 65E5N Pro 大促后及时收缩让利，避免均价持续下探',
            '长期优化 跟踪 85E8K 高端大屏份额，评估加大资源投入',
          ],
          followUps: ['65E7Q销量下滑深度分析', '竞品降价影响评估', '促销策略优化建议'],
        },
        filter.channels.length ? 500 : 700,
      ),
    );
  }
  return unwrap(
    gtmRequest<IAiSummary>({ url: '/gtm/gtm-backed/gtm/key-model/summary', method: 'post', data: filter }),
  );
}
