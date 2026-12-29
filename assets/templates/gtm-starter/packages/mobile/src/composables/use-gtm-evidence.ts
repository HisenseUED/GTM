/*
 * @Description: 证据链路由跳转：列表页通过路由进入证据链页，查询参数经 URL query 传递（刷新后仍可还原）
 */
import { useRouter } from 'vue-router';
import type { LocationQuery } from 'vue-router';
import { GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import type { EvidenceScene, IEvidenceQuery, IPeriodValue, PeriodType } from '@chatbi/shared/types/gtm';

// 合法的周期类型
const PERIOD_TYPES: PeriodType[] = ['today', 'yesterday', 'last7', 'last30', 'custom'];

/**
 * 将证据链查询参数序列化为路由 query
 * @param {IEvidenceQuery} query 查询参数
 * @returns {Record<string, string>} 路由 query
 */
function toRouteQuery(query: IEvidenceQuery): Record<string, string> {
  const { scene, id, period, source } = query;
  const result: Record<string, string> = { scene, id, periodType: period.type };
  if (source) {
    result.source = source;
  }
  if (period.range) {
    result.start = String(period.range[0]);
    result.end = String(period.range[1]);
  }
  return result;
}

/**
 * 从路由 query 还原证据链查询参数；缺少必要参数时返回 null
 * @param {LocationQuery} query 路由 query
 * @returns {IEvidenceQuery | null} 查询参数
 */
export function parseEvidenceQuery(query: LocationQuery): IEvidenceQuery | null {
  const scene = String(query.scene || '') as EvidenceScene;
  const id = String(query.id || '');
  const periodType = String(query.periodType || '') as PeriodType;
  if ((scene !== 'own' && scene !== 'competitor') || !id || !PERIOD_TYPES.includes(periodType)) {
    return null;
  }
  const start = Number(query.start);
  const end = Number(query.end);
  const range: IPeriodValue['range'] = query.start && query.end && !Number.isNaN(start + end) ? [start, end] : null;
  const result: IEvidenceQuery = { scene, id, period: { type: periodType, range } };
  // 来源仅接受 'daily'（每日页竞品调价提醒）
  if (query.source === 'daily') {
    result.source = 'daily';
  }
  return result;
}

/**
 * 证据链路由跳转
 * @returns {{ openEvidence: (query: IEvidenceQuery) => void }} 跳转方法
 */
export function useGtmEvidence(): { openEvidence: (query: IEvidenceQuery) => void } {
  const router = useRouter();

  /**
   * 进入证据链页
   * @param {IEvidenceQuery} query 查询参数
   */
  function openEvidence(query: IEvidenceQuery): void {
    router.push({ name: GTM_ROUTES.evidence, query: toRouteQuery(query) });
  }

  return { openEvidence };
}
