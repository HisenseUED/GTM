/**
 * 模糊匹配（输入联想）类型定义与数据适配纯函数
 * 接口调用收敛在 topic store 的 fetchFuzzyMatchFun action 中，View 层不直接触碰 API
 */

import type { SuggestCandidate } from '@chatbi/shared/api/finance';

/** 匹配结果类型枚举 */
export type FuzzyMatchType = 'association' | 'measure' | 'dimension' | 'time' | 'aggregation' | 'calculation';

/** 模糊匹配单项 */
export interface FuzzyMatchItem {
  /** 回填/直发文本（后端 questionValue，为空时已回退为 value） */
  questionValue: string;
  /** 展示文本（字段名或历史问题整句） */
  value: string;
  /** 匹配类型 */
  type: FuzzyMatchType;
  /** 缓存耗时（秒），后端暂未返回，保留渲染骨架 */
  cacheTime: number | null;
  /** 是否已加速，cacheQuestion 类候选固定为 true */
  isAccelerated: boolean;
}

/** 后端候选类型 → 前端展示类型映射 */
const BACKEND_TYPE_MAP: Record<string, FuzzyMatchType> = {
  cacheQuestion: 'association',
  metric: 'measure',
  dimension: 'dimension',
  time: 'time',
  aggregation: 'aggregation',
  calculation: 'calculation',
};

/** 后端候选项 → 面板展示项：展示用 value，回填用 questionValue（空则回退 value） */
function toFuzzyMatchItem(candidate: SuggestCandidate): FuzzyMatchItem | null {
  const type = BACKEND_TYPE_MAP[candidate.type];
  if (!type || !candidate.value) return null;
  return {
    questionValue: candidate.questionValue || candidate.value,
    value: candidate.value,
    type,
    cacheTime: null,
    isAccelerated: candidate.type === 'cacheQuestion',
  };
}

/** 后端候选列表 → 面板展示项列表（过滤无法映射的候选） */
export function mapSuggestCandidates(candidates: SuggestCandidate[]): FuzzyMatchItem[] {
  return candidates.map(toFuzzyMatchItem).filter((item): item is FuzzyMatchItem => item !== null);
}
