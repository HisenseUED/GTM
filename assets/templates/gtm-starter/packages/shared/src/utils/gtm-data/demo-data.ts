/*
 * @Description: 对话内数据结果的演示数据（仅设计演示 / mock 对话使用）：按问题关键词返回表格或不同类型图表的结果，
 *   用于展示搜索 / 筛选 / 排序 / 分页 / 前 100 行截断 / 图表切换 / 导出 / 数值缩写 / 图表命名
 */
import dayjs from 'dayjs';
import type { DataRow, IDataColumn, IDataResult } from '../../types/gtm-data';
import { buildChartTitle } from './chart-title';
// 固定种子伪随机，保证每次数据一致
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const CHANNELS = ['京东', '天猫', '抖音', '拼多多'];
const BRANDS: { brand: string; models: string[] }[] = [
  { brand: 'TCL', models: ['65Q9L PRO', '65T7K', '75Q10L'] },
  { brand: '小米', models: ['S Pro 65 2026款', 'Redmi Max 85'] },
  { brand: '创维', models: ['65A5D', '75A7H PRO'] },
  { brand: '华为', models: ['VISION 5 PRO 75', '65G7 Pro'] },
  { brand: '康佳', models: ['65G7 Pro', 'S Pro 75'] },
  { brand: '海信', models: ['65E7Q', '65E55N', '55E5N', '75E8N Pro', '85U8N'] },
];
const DIM = (key: string, label: string): IDataColumn => ({ key, label, role: 'dim' });
/**
 * 通用元信息
 * @param {string} range 数据范围
 * @returns {Pick<IDataResult, 'dataRange' | 'dataUpdated' | 'currencySymbol'>} 元信息
 */
function meta(range = '近7天'): Pick<IDataResult, 'dataRange' | 'dataUpdated' | 'currencySymbol'> {
  return { dataRange: range, dataUpdated: dayjs().format('YYYY-MM-DD HH:mm'), currencySymbol: '¥' };
}
/**
 * 价格明细（可指定行数；>100 行用于演示前 100 行截断）
 * @param {number} count 行数
 * @returns {DataRow[]} 行
 */
function priceRows(count: number): DataRow[] {
  const r = rng(17);
  const rows: DataRow[] = [];
  let i = 0;
  while (rows.length < count) {
    const { brand, models } = BRANDS[i % BRANDS.length];
    const model = models[Math.floor(r() * models.length)];
    const channel = CHANNELS[Math.floor(r() * CHANNELS.length)];
    const base = 3500 + Math.floor(r() * 9000);
    const rate = Number(((r() - 0.7) * 16).toFixed(1));
    rows.push({
      brand,
      model,
      channel,
      price: Math.round(base * (1 + rate / 100)),
      basePrice: base,
      gapRate: rate,
    });
    i += 1;
  }
  return rows;
}
const PRICE_COLUMNS: IDataColumn[] = [
  DIM('brand', '品牌'),
  DIM('model', '型号'),
  DIM('channel', '渠道'),
  { key: 'price', label: '到手价', role: 'metric', unit: '元', currency: true, agg: 'avg', define: '券后 / 促销后实际成交价格' },
  { key: 'basePrice', label: '月度底价', role: 'metric', unit: '元', currency: true, agg: 'avg', define: '底价文件维护的业务标准零售价' },
  { key: 'gapRate', label: '价差率', role: 'metric', unit: '%', axis: 'right', agg: 'avg', define: '(到手价 − 月度底价) ÷ 月度底价' },
];
/**
 * 按问题生成演示数据结果
 * @param {string} question 用户问题
 * @returns {IDataResult} 数据结果
 */
export function buildDemoDataResult(question: string): IDataResult {
  return { ...buildDemoDataResultBase(question), question };
}
/**
 * 按问题生成演示数据结果（不含 question 字段）
 * @param {string} question 用户问题
 * @returns {IDataResult} 数据结果
 */
function buildDemoDataResultBase(question: string): IDataResult {
  const q = question.toLowerCase();
  // 1) 全量明细：>100 行，演示截断与分页
  if (/明细|所有链接|全部链接|全部型号/.test(q)) {
    return {
      title: buildChartTitle(question, '各型号到手价明细'),
      summary: '共命中 128 条链接，页面仅展示前 100 行，可通过搜索、筛选缩小范围。',
      ...meta(),
      columns: PRICE_COLUMNS,
      rows: priceRows(128),
      queryType: 'detail',
    };
  }
  // 2) 趋势：折线
  if (/趋势|走势|变化|近\d+天/.test(q)) {
    const r = rng(5);
    const days = Array.from({ length: 14 }, (_, i) => dayjs().subtract(13 - i, 'day').format('MM-DD'));
    return {
      title: buildChartTitle(question, '各品牌到手价趋势'),
      summary: 'TCL 65Q9L PRO 近 14 天到手价累计下探 12.3%，与海信 65E7Q 价差缩小至 ¥217。',
      ...meta('近14天'),
      columns: [
        DIM('day', '日期'),
        { key: 'tcl', label: 'TCL 65Q9L PRO', role: 'metric', unit: '元', currency: true },
        { key: 'xm', label: '小米 S Pro 65', role: 'metric', unit: '元', currency: true },
        { key: 'hs', label: '海信 65E7Q', role: 'metric', unit: '元', currency: true },
      ],
      rows: days.map((day, i) => ({
        day,
        tcl: Math.round(5800 - i * 38 + r() * 60),
        xm: Math.round(5400 - i * 6 + r() * 70),
        hs: Math.round(5099 + (r() - 0.5) * 60),
      })),
      queryType: 'trend',
    };
  }
  // 3) 占比：饼图
  if (/占比|分布|构成/.test(q)) {
    return {
      title: '各渠道异常 SKU 占比',
      summary: '拼多多、京东两个渠道合计占异常 SKU 的 65%。',
      ...meta(),
      columns: [DIM('channel', '渠道'), { key: 'count', label: '异常SKU数', role: 'metric', unit: '个' }],
      rows: [
        { channel: '拼多多', count: 37 },
        { channel: '京东', count: 31 },
        { channel: '天猫', count: 14 },
        { channel: '抖音', count: 11 },
      ],
      queryType: 'composition',
    };
  }
  // 4) 销量 / 销额：组合图（销额柱 + 均价线，验证数值缩写 K/M 与双轴）
  if (/销量|销额|销售额|表现|排名|top/.test(q)) {
    const r = rng(9);
    const models = ['65E7Q', '65E55N', '55E5N', '75E8N Pro', '85U8N', '100U7N'];
    return {
      title: buildChartTitle(question, '各型号销额与均价对比'),
      summary: '65E7Q 销额领先，75E8N Pro 均价最高。',
      ...meta('近30天'),
      columns: [
        DIM('model', '型号'),
        { key: 'amount', label: '销额', role: 'metric', unit: '元', currency: true, define: '统计周期内销售金额' },
        { key: 'units', label: '销量', role: 'metric', unit: '台' },
        { key: 'avgPrice', label: '均价', role: 'metric', unit: '元', currency: true, axis: 'right' },
      ],
      rows: models.map((model, i) => {
        const units = Math.round(1900 - i * 260 + r() * 120);
        const avgPrice = Math.round(4800 + i * 620 + r() * 200);
        return { model, amount: units * avgPrice, units, avgPrice };
      }),
      queryType: 'multi-metric',
    };
  }
  // 5) 默认：竞品价差明细（36 行，验证分页 / 搜索 / 筛选 / 排序）
  return {
    title: buildChartTitle(question, '各竞品型号价差对比'),
    summary: '共 36 条竞品链接，拼多多渠道价差率最低，建议优先核查。',
    ...meta(),
    columns: PRICE_COLUMNS,
    rows: priceRows(36),
    queryType: 'detail',
  };
}
