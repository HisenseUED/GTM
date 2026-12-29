/*
 * @Description: 图表 / 表格标题自动命名（PRD 5.1.3.8；同步自 Hilnsight utils/chartTitle，词典换为 GTM 口径）
 *   规则：聚焦问题里提到的最细维度（品牌 > 品类 > 品类细分 > 型号 > 关键词）+ 核心指标 →「各{维度}{指标}对比」；
 *   前端展示最长 18 字符，上限 30 字符，完整标题悬浮显示。
 */
/** 维度优先级（从粗到细）：越靠后颗粒度越细 */
const DIM_LEVELS: { canonical: string; synonyms: string[] }[] = [
  { canonical: '品牌', synonyms: ['品牌', 'tcl', '小米', '创维', '华为', '康佳', '美的', '海信', '海尔'] },
  { canonical: '品类', synonyms: ['品类', '电视', '冰箱', '空调', '洗衣机', '厨电', '厨卫'] },
  { canonical: '品类细分', synonyms: ['细分', '平板电视', '激光电视', '油烟机', '燃气灶', '热水器', '洗碗机'] },
  { canonical: '型号', synonyms: ['型号', 'sku', '65e7q', '65q9l', '55e5n', '75e8n', '85u8n'] },
  { canonical: '关键词', synonyms: ['关键词', '搜索词'] },
];
/** 指标识别（越具体越优先，排在前面的先匹配） */
const METRIC_DEFS: { label: string; synonyms: string[] }[] = [
  { label: '价差率', synonyms: ['价差率', '价差'] },
  { label: '到手价', synonyms: ['到手价'] },
  { label: '月度底价', synonyms: ['底价'] },
  { label: '波动幅度', synonyms: ['波动幅度', '波动'] },
  { label: '违规率', synonyms: ['违规率'] },
  { label: '销额', synonyms: ['销额', '销售额', 'gmv'] },
  { label: '销量', synonyms: ['销量'] },
  { label: '均价', synonyms: ['均价', '成交均价'] },
  { label: '市场份额', synonyms: ['份额'] },
  { label: '价格', synonyms: ['价格', '降价', '调价'] },
];
// 前端展示最大字符 / 上限
const MAX_DISPLAY = 18;
const MAX_TITLE = 30;
/**
 * 根据用户问题生成标题：最细维度 + 核心指标
 * @param {string} question 用户问题
 * @param {string} fallback 命不中时的兜底标题
 * @returns {string} 标题
 */
export function buildChartTitle(question: string, fallback = ''): string {
  const q = question.toLowerCase();
  let dim = '';
  for (let i = DIM_LEVELS.length - 1; i >= 0; i -= 1) {
    if (DIM_LEVELS[i].synonyms.some((s) => q.includes(s.toLowerCase()))) {
      dim = DIM_LEVELS[i].canonical;
      break;
    }
  }
  const metric = METRIC_DEFS.find((m) => m.synonyms.some((s) => q.includes(s.toLowerCase())))?.label || '';
  if (!dim || !metric) {
    return fallback;
  }
  return `各${dim}${metric}对比`;
}
/**
 * 展示用标题：超过 18 字符截断加「…」（上限 30，仍超则硬截到 30）
 * @param {string} title 完整标题
 * @returns {string} 展示标题
 */
export function displayTitle(title: string): string {
  if (title.length <= MAX_DISPLAY) {
    return title;
  }
  const capped = title.length > MAX_TITLE ? title.slice(0, MAX_TITLE) : title;
  return `${capped.slice(0, MAX_DISPLAY)}…`;
}
/**
 * 标题是否被截断（用于判断悬浮是否显示全文）
 * @param {string} title 完整标题
 * @returns {boolean} 是否截断
 */
export function isTitleTruncated(title: string): boolean {
  return title.length > MAX_DISPLAY;
}
