/*
 * @Description: GTM 前端 mock 数据（接口联调前使用，联调后可整体移除）
 */
import dayjs from 'dayjs';
import { SHOP_TYPE_MAP } from '../../constants/gtm';
import type {
  IBasePriceVersion,
  IDailyCompetitorAdjust,
  IInspectionRow,
  ProcessStatus,
  ShopType,
  WarnLevel,
} from '../../types/gtm';

/**
 * 可复现的伪随机数生成器
 * @param {number} seed 种子
 * @returns {() => number} 0-1 随机数函数
 */
function createRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

// 全局随机源
const random = createRandom(20260922);

/**
 * 区间随机整数
 * @param {number} min 最小值
 * @param {number} max 最大值
 * @returns {number} 随机整数
 */
export function randomInt(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

/**
 * 随机取数组元素
 * @param {T[]} list 数组
 * @returns {T} 元素
 */
export function pick<T>(list: T[]): T {
  return list[Math.floor(random() * list.length)];
}



// 我品型号
export const OWN_MODELS = ['65E7Q', '65E55N', '55E5N', '75E8N Pro', '85U8N', '65U7N', '100U7N'];

// 竞品型号库
export const COMPETITOR_MODELS: { brand: string; model: string; spec: string }[] = [
  { brand: 'TCL', model: '65Q9L PRO', spec: 'Mini LED · 120Hz · 4+64GB' },
  { brand: 'TCL', model: '65Q10K', spec: 'Mini LED · 144Hz · 4+64GB' },
  { brand: '小米', model: 'S Pro 65 2026款', spec: 'Mini LED · 1200nits · 4+64GB' },
  { brand: '小米', model: 'S Pro 75', spec: 'Mini LED · 1500nits · 4+64GB' },
  { brand: '创维', model: '75A7H PRO', spec: 'Mini LED · 1000nits · 3+64GB' },
  { brand: '创维', model: '65A7H PRO', spec: 'Mini LED · 1000nits · 3+32GB' },
  { brand: '华为', model: 'VISION 5 PRO 75', spec: '4K · 120Hz · 鸿鹄画质' },
  { brand: '康佳', model: '65G7 Pro', spec: 'QD-Mini LED · 144Hz · 4+64GB' },
];

// 渠道名称
const CHANNEL_NAMES = ['京东', '淘天', '抖音', '拼多多'];

// 店铺名称
const SHOP_NAMES: Record<string, Record<ShopType, string>> = {
  京东: {
    self: '海信京东自营旗舰店',
    official: '海信电视京东官方旗舰店',
    brand: '海信京东品牌旗舰店',
    merchant: '智享电器专营店',
  },
  淘天: {
    self: '天猫超市海信自营',
    official: '海信官方旗舰店',
    brand: '海信品牌旗舰店（天猫）',
    merchant: '优品家电专营店',
  },
  抖音: {
    self: '海信抖音自营店',
    official: '海信官方旗舰店（抖音）',
    brand: '海信品牌旗舰店（抖音）',
    merchant: '甄选家电商城直播间',
  },
  拼多多: {
    self: '海信拼多多自营店',
    official: '海信官方旗舰店（拼多多）',
    brand: '海信品牌旗舰店（拼多多）',
    merchant: '百亿补贴家电馆',
  },
};

/**
 * 根据到手价/底价判定预警等级
 * @param {number} finalPrice 到手价
 * @param {number} basePrice 底价
 * @returns {WarnLevel} 预警等级
 */
export function judgeLevel(finalPrice: number, basePrice: number): WarnLevel {
  const ratio = finalPrice / basePrice;
  if (ratio <= 0.95) {
    return 'serious';
  }
  if (ratio < 0.98) {
    return 'urgent';
  }
  if (ratio < 1) {
    return 'normal';
  }
  return 'ok';
}

/**
 * 生成巡检明细
 * @returns {IInspectionRow[]} 巡检明细
 */
function createInspectionRows(): IInspectionRow[] {
  const rows: IInspectionRow[] = [];
  const statusPool: ProcessStatus[] = ['pending', 'pending', 'processing', 'ignored', 'processed'];
  OWN_MODELS.forEach((model, modelIndex) => {
    const basePrice = 3000 + modelIndex * 900;
    CHANNEL_NAMES.forEach((channel) => {
      (Object.keys(SHOP_TYPE_MAP) as ShopType[]).forEach((shopType) => {
        const finalPrice = Math.round(basePrice * (0.9 + random() * 0.18));
        const level = judgeLevel(finalPrice, basePrice);
        // 商家店铺仅展示有问题的店铺
        if (shopType === 'merchant' && level === 'ok') {
          return;
        }
        const pagePrice = Math.round(finalPrice * (1.05 + random() * 0.1));
        const priceDiff = finalPrice - basePrice;
        rows.push({
          id: `INS-${rows.length + 1}`,
          model,
          channel,
          shopName: SHOP_NAMES[channel][shopType],
          pagePrice,
          finalPrice,
          basePrice,
          priceDiff,
          priceDiffRate: Number(((priceDiff / basePrice) * 100).toFixed(1)),
          level,
          status: level === 'ok' ? null : pick(statusPool),
          salesVolume: randomInt(20, 600),
          salesAmount: randomInt(10, 400) * 10000,
          dataDate: dayjs().startOf('day').valueOf(),
        });
      });
    });
  });
  return rows;
}

// 巡检明细（内存表，支持处理/忽略状态变更）
export const inspectionTable: IInspectionRow[] = createInspectionRows();

/**
 * 生成竞品调价记录
 * @param {number} days 周期天数
 * @returns {IDailyCompetitorAdjust[]} 调价记录
 */
export function createCompetitorAdjusts(days: number): IDailyCompetitorAdjust[] {
  const list: IDailyCompetitorAdjust[] = [];
  const end = dayjs().startOf('hour');
  const start = end.subtract(days - 1, 'day');
  // 同一周期使用固定种子，保证列表/证据链/价格明细数据一致
  const rnd = createRandom(1000 + days);
  const rndInt = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
  COMPETITOR_MODELS.forEach((item, index) => {
    CHANNEL_NAMES.forEach((channel, channelIndex) => {
      const originPrice = 4000 + index * 500 + channelIndex * 80;
      const fluctuation = Number((rnd() * 30 - 15).toFixed(1));
      const currentPrice = Math.round(originPrice * (1 + fluctuation / 100));
      list.push({
        id: `CMP-${index}-${channelIndex}`,
        brand: item.brand,
        model: item.model,
        spec: item.spec,
        channel,
        currentPrice,
        originPrice,
        maxPrice: Math.max(originPrice, currentPrice) + rndInt(0, 300),
        minPrice: Math.min(originPrice, currentPrice) - rndInt(0, 300),
        avgPrice: Math.round((originPrice + currentPrice) / 2),
        fluctuation,
        adjustTime: end
          .subtract(rndInt(0, days - 1), 'day')
          .subtract(rndInt(0, 8), 'hour')
          .valueOf(),
        periodLabel: `${start.format('MMDD')}-${end.format('MMDD')}`,
        shopName: `${item.brand}${channel}官方旗舰店`,
        snapshotUrl: null,
        captureTime: end.valueOf(),
      });
    });
  });
  return list;
}

// 底价版本（内存表）
export const basePriceVersions: IBasePriceVersion[] = [
  {
    id: 'BP2026003',
    version: 'BP2026003',
    category: '电视',
    subCategory: '平板电视',
    effectiveDate: '2026-09-09',
    enabled: true,
    uploader: '哈利',
    uploadTime: dayjs('2026-09-08 18:20').valueOf(),
  },
  {
    id: 'BP2026002',
    version: 'BP2026002',
    category: '电视',
    subCategory: '平板电视',
    effectiveDate: '2026-08-01',
    enabled: false,
    uploader: '哈利',
    uploadTime: dayjs('2026-07-30 10:05').valueOf(),
  },
  {
    id: 'BP2026001',
    version: 'BP2026001',
    category: '电视',
    subCategory: '平板电视',
    effectiveDate: '2026-07-01',
    enabled: false,
    uploader: '王贵超',
    uploadTime: dayjs('2026-06-28 15:42').valueOf(),
  },
];

// 处理联系人
export const CONTACT_OPTIONS = ['王贵超', '郝萌', '于毅', '孙立倩', '刘鹤鸣', '李莎莎'].map((name) => ({
  label: name,
  value: name,
}));
