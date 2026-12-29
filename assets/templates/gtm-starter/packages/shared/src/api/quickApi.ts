/**
 * 快捷功能相关 API
 * 从 packages/shared/src/api/finance.ts 抽离
 * finance.ts 中保留 re-export 以保持向后兼容
 */

import axios from '@chatbi/shared/lib/api.request';

// ==================== 快捷取数 API ====================

/** 快捷取数 — 获取推荐指标维度 */
export const getRecommend = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/query/recommend',
    method: 'get',
    params,
  });
};

/** 查询全部维度详情 */
export const getAgentDimensions = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/getAgentDimensions',
    method: 'get',
    params,
  });
};

/** 根据维度 code 查询维度枚举值 */
export const getAgentDimensionsEnums = (data: Record<string, unknown>) => {
  return axios.request({
    url: '/chat-bi/es/dimension/search',
    method: 'post',
    data,
  });
};

/** 查询全部指标详情（快捷取数：传入 dimensionCodes 获取维度关联指标） */
export const getAgentMetrics = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/getAgentMetrics',
    method: 'get',
    params,
  });
};

/** 查询全部派生指标详情（快捷取数：传入 metricCodes 获取指标关联维度） */
export const getAgentDerivedMetrics = (data: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/derivedTemplate/list',
    method: 'post',
    data,
  });
};

// ==================== 快捷分析 API ====================

/** 快捷分析 — 查询归因指标列表 */
export const getAnalyseIndece = () => {
  return axios.request({
    url: '/chat-bi/ascribe/list',
    method: 'get',
  });
};

/** 快捷分析 — 推荐查询归因指标 */
export const getRecommendAnalyse = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/attribution/recommend',
    method: 'get',
    params,
  });
};

// ==================== 快捷预测 API ====================

/** 快捷预测 — 查询全部维度（根据指标 code 查询关联维度） */
export const getPredictionDimensions = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/prediction/dimensions/query',
    method: 'get',
    params,
  });
};

/** 快捷预测 — 查询全部指标（根据维度 code 查询关联指标） */
export const getPredictionMetrics = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/prediction/metrics/query',
    method: 'get',
    params,
  });
};

/** 快捷预测 — 查询推荐指标列表 */
export const getRecommendPredictionMetrics = (params: Record<string, unknown>) => {
  return axios.request({
    url: '/dataplan/metric/prediction/metrics/recommend',
    method: 'get',
    params,
  });
};

/** 快捷预测 — 查询一级影响因素列表 */
export const getPredictFirInfluenceFactorList = () => {
  return axios.request({
    url: '/dataplan/metric/influence-factor/list',
    method: 'get',
  });
};

/** 快捷预测 — 查询某个一级影响因素的二、三、四级影响因素枚举值 */
export const getPredictInfluenceFactorEnums = (id: string) => {
  return axios.request({
    url: `/dataplan/metric/influence-factor/enums/${id}`,
    method: 'get',
  });
};

// ==================== 指标口径查询 API ====================

export interface BatchMetricDetailByNameRequest {
  names: string[];
}

export interface MetricCaliberDetail {
  id: number;
  metricCode: string;
  name: string;
  businessCaliber?: string;
}

export interface BatchMetricDetailByNameResponse {
  status: number;
  message: string;
  data: {
    list?: MetricCaliberDetail[];
  };
}

/** 按指标全称查询详情，业务响应体已由请求拦截器拆包 */
export const batchDetailByName = (
  data: BatchMetricDetailByNameRequest,
): Promise<BatchMetricDetailByNameResponse> => {
  return axios.request({
    url: '/dataplan/metric/batchDetailByName',
    method: 'post',
    data,
  }) as unknown as Promise<BatchMetricDetailByNameResponse>;
};
