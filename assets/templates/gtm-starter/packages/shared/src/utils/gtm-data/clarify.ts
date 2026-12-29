/*
 * @Description: 模糊指标追问锁定（PRD 5.1.3.11；同步自 Hilnsight data/clarify.ts，词典换为 GTM 口径）
 *   - 默认补全类（如时间范围未填）：直接按默认值补全，不弹卡片
 *   - 必须澄清类（指标口径有多个实质候选）：插入澄清卡，不阻塞输入框
 *   - 输入框回复时做意图路由：命中选项 / 命中新口径 / 切换新问题
 */
import type { IClarifyCandidate, IMetricClarify } from '../../types/gtm-data';
interface IAmbiguousDef {
  triggers: string[]; // 命中该模糊词的触发子串
  candidates: IClarifyCandidate[]; // 候选指标（2~6 个）
}
const AMBIGUOUS_DEFS: IAmbiguousDef[] = [
  {
    // 「价格」——页面价 / 到手价 / 底价口径不同
    triggers: ['价格', '卖多少钱', '多少钱'],
    candidates: [
      { key: 'LowHandPrice', label: '到手价', hint: '券后 / 促销后实际成交价格' },
      { key: 'PagePrice', label: '页面价格', hint: '商品页展示价格' },
      { key: 'BasePrice', label: '月度底价', hint: '底价文件维护的业务标准零售价' },
      { key: 'AvgPrice', label: '成交均价', hint: '销额 ÷ 销量' },
    ],
  },
  {
    // 「表现 / 效果 / 卖得怎么样」——未指明看哪个指标
    triggers: ['表现', '效果', '卖得', '销售情况'],
    candidates: [
      { key: 'Units', label: '销量', hint: '销售台数' },
      { key: 'Revenue', label: '销额', hint: '销售金额' },
      { key: 'Share', label: '市场份额', hint: '按销额计算' },
      { key: 'Overall', label: '综合评估', hint: '量、额、价、份额汇总' },
    ],
  },
  {
    // 「差距 / 价差」——绝对差额 or 比率
    triggers: ['差距', '价差'],
    candidates: [
      { key: 'GapAmt', label: '价差（元）', hint: '到手价 − 月度底价' },
      { key: 'GapRate', label: '价差率（%）', hint: '价差 ÷ 月度底价' },
    ],
  },
];
// 已明确口径的词：出现这些词说明用户已指明指标，不再追问
const DISAMBIGUATED_HINTS = [
  '到手价', '页面价', '底价', '原价', '均价', '价差率', '销量', '销额', '销售额', '份额', '波动幅度', '违规率',
];
/** 默认补全：时间范围缺省时取上一个完整自然月 */
export const DEFAULT_TIME_NOTE = '未指定时间范围，已默认取上一个完整自然月。';
// 新口径匹配：输入框回复时，判断是否命中某个数据列字段
const KNOWN_METRIC_FIELDS = ['到手价', '页面价', '底价', '均价', '价差率', '价差', '销量', '销额', '份额', '波动幅度'];
/** 识别结果 */
export type ClarifyDetect = { kind: 'none' } | { kind: 'clarify'; card: IMetricClarify };
/**
 * 识别用户问题是否需要澄清
 * @param {string} input 用户问题
 * @returns {ClarifyDetect} 识别结果
 */
export function detectClarify(input: string): ClarifyDetect {
  const text = input.trim();
  const norm = text.toLowerCase().replace(/\s+/g, '');
  const disambiguated = DISAMBIGUATED_HINTS.some((h) => norm.includes(h));
  for (const def of AMBIGUOUS_DEFS) {
    const term = def.triggers.find((t) => norm.includes(t));
    if (term && !disambiguated) {
      return {
        kind: 'clarify',
        card: {
          lead: '询问信息还不够明确，需要你补充一个关键信息，我好帮你落地。',
          title: '问题澄清',
          originalText: text,
          ambiguousTerm: term,
          candidates: def.candidates,
        },
      };
    }
  }
  return { kind: 'none' };
}
/** 意图路由结果 */
export type ClarifyRoute =
  | { type: 'option'; candidate: IClarifyCandidate; resolvedText: string } // 命中候选选项
  | { type: 'new-metric'; field: string; resolvedText: string } // 命中新口径（数据列字段）
  | { type: 'new-question' }; // 切换新问题
// 序数词 → 索引
const ORDINALS: RegExp[] = [
  /第?一(个)?|^1$|^a$/i,
  /第?二(个)?|^2$|^b$/i,
  /第?三(个)?|^3$|^c$/i,
  /第?四(个)?|^4$|^d$/i,
  /第?五(个)?|^5$|^e$/i,
  /第?六(个)?|^6$|^f$/i,
];
/**
 * 用候选指标重建一条明确的问题文本
 * @param {string} original 原问题
 * @param {string} label 候选名称
 * @returns {string} 问题
 */
export function buildResolvedText(original: string, label: string): string {
  return `${original}（按「${label}」口径）`;
}
/**
 * 对输入框回复做意图路由
 * @param {string} input 用户输入
 * @param {IMetricClarify} card 待澄清卡片
 * @returns {ClarifyRoute} 路由结果
 */
export function routeReply(input: string, card: IMetricClarify): ClarifyRoute {
  const raw = input.trim();
  const lower = raw.toLowerCase();
  const ordIndex = ORDINALS.findIndex((re) => re.test(raw));
  if (ordIndex >= 0 && card.candidates[ordIndex]) {
    const candidate = card.candidates[ordIndex];
    return { type: 'option', candidate, resolvedText: buildResolvedText(card.originalText, candidate.label) };
  }
  for (const candidate of card.candidates) {
    const labelCore = candidate.label.replace(/[（）()]/g, ' ').toLowerCase();
    const tokens = [candidate.key.toLowerCase(), ...labelCore.split(/[\s/、·]+/).filter((x) => x.length >= 2)];
    if (tokens.some((token) => token && lower.includes(token))) {
      return { type: 'option', candidate, resolvedText: buildResolvedText(card.originalText, candidate.label) };
    }
  }
  const field = KNOWN_METRIC_FIELDS.find((f) => raw.includes(f));
  if (field) {
    return { type: 'new-metric', field, resolvedText: raw };
  }
  return { type: 'new-question' };
}
