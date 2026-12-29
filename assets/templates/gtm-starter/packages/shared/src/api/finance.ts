import axios from '@chatbi/shared/lib/api.request';

//获取主题信息、猜你想问
export const getTopic: any = () => {
  return axios.request({
    url: '/chat-bi/ai/getTopic',
    method: 'get',
  });
};
//查询所有agent信息
export const getAgentList: any = () => {
  return axios.request({
    url: '/chat-bi/agent/list/all',
    method: 'get',
  });
};
//分页查询agent列表
export const getAgentListByPage: any = () => {
  return axios.request({
    url: '/chat-bi/agent/list',
    method: 'get',
    params: {
      pageSize: 1000,
      pageNum: 1,
      status: 1,
    },
  });
};
//根据指标code获取对应的指标信息，指标的关联维度
export const getMetricInfo: any = (metricCode: string) => {
  return axios.request({
    url: `/dataplan/metric/info/${metricCode}`,
    method: 'get',
    params: {
      isLatestRelease: true,
    },
  });
};

//创建新窗口
export const creatNewSession: any = (chatName: string) => {
  return axios.request({
    url: '/chat-bi/ai/newSession',
    method: 'post',
    data: {
      sessionName: chatName,
    },
  });
};
//停止会话
export const stopChating: any = (taskId: string) => {
  return axios.request({
    url: '/chat-bi/ai/stop',
    method: 'post',
    data: {
      taskId,
    },
  });
};

//获取会话列表
export const getSessionList: any = (pageSize: number, pageNum: number) => {
  return axios.request({
    url: '/chat-bi/session/page',
    method: 'get',
    params: {
      pageSize,
      pageNum,
    },
  });
};

//获取会话历史记录
export const getHistory: any = (sessionId: string) => {
  return axios.request({
    url: '/chat-bi/chatRecords/getHistory',
    method: 'get',
    params: {
      sessionId,
    },
  });
};
//获取问答详情
export const getChatRecordsDetail: any = (params: { sessionId: string; requestId: string }) => {
  return axios.request({
    url: '/chat-bi/chatRecords/detail',
    method: 'get',
    params
  });
};

// 语音相关接口已迁移至 @chatbi/shared/api/voice

// @deprecated getAnalyseIndece 已迁移至 @chatbi/shared/api/quickApi，通过底部 re-export 提供
//通过code获取用户信息
export const getUserInfoxByCode: any = (code: string) => {
  return axios.request({
    url: '/chat-bi/sso/getLoginUserInfo',
    method: 'get',
    params: {
      code,
    },
  });
};

//更新会话title
export const updateSessionTitle: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/session/edit',
    method: 'post',
    data,
  });
};
//删除会话
export const deleteSession: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/session/delete',
    method: 'post',
    data,
  });
};
//点赞点踩
export const updateIsLike: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/chatRecords/like',
    method: 'post',
    data,
  });
};
//崔更
export const feedbackUpdate: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/urgeFeedback/0',
    method: 'post',
    data,
  });
};
//反馈需求
export const feedbackData: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/urgeFeedback/1',
    method: 'post',
    data,
  });
};

//检查用户是否首次登陆
export const checkFirstLogin: any = () => {
  return axios.request({
    url: '/chat-bi/dict/checkFirstLogin',
    method: 'post',
  });
};

export const getDictByKey: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/dict/getDictByKey',
    method: 'post',
    data,
  });
};

// 【指标归因】查询归因列表
export const getAnalyseList: any = (data: object) => {
  return axios.request({
    url: '/dataplan/metric/attribution/list',
    method: 'post',
    data,
  });
};
// @deprecated 以下快捷功能 API 已迁移至 @chatbi/shared/api/quickApi，通过底部 re-export 提供
// getAgentMetrics / getAgentDerivedMetrics / getAgentDimensions / getAgentDimensionsEnums
// getRecommend / getRecommendAnalyse / getPredictionDimensions / getPredictionMetrics
// getRecommendPredictionMetrics / getPredictFirInfluenceFactorList / getPredictInfluenceFactorEnums

//查询推荐问题列表
export const getRecommendQuestions: any = (params: object) => {
  return axios.request({
    url: '/chat-bi/recommendQuestions/list',
    method: 'get',
    params,
  });
};

// 【派生指标】获取派生指标类型列表
export const getDerivedTypeList: any = (params: object) => {
  return axios.request({
    url: '/dataplan/metric/derivedType/list',
    method: 'get',
    params,
  });
};
//获取生成报告技能
export const getReportSkills: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/report',
    method: 'post',
    data,
  });
};
//保存报告
export const saveReport: any = (data: object) => {
  return axios.request({
    url: '/chat-bi/report/save',
    method: 'post',
    data,
  });
};
//【权限查询】查询用户权限下的可见智能体列表
export const queryUserAgents: any = () => {
  return axios.request({
    url: '/dataplan/metric/permission/query/queryUserAgents',
    method: 'get',
  });
};

// ==================== 输入联想（模糊匹配） ====================

/** 输入联想候选项 */
export interface SuggestCandidate {
  /** 候选值（指标/维度等标识，或历史问题整句） */
  value: string;
  /** 候选类型: time/aggregation/dimension/metric/calculation/cacheQuestion */
  type: string;
  /** 展示文本 */
  questionValue: string;
}

/** 输入联想分词项 */
export interface SuggestParsedToken {
  word: string;
  type: string;
  dimension: string | null;
}

/** 输入联想接口 data */
export interface QuestionSuggestData {
  questionValue?: string;
  type?: string;
  parsedTokens?: SuggestParsedToken[];
  candidates?: SuggestCandidate[];
}

/** 输入联想接口响应（含外层包装） */
export interface QuestionSuggestResponse {
  code: number;
  status: number;
  msg: string;
  data?: QuestionSuggestData;
}

/** 输入联想（输入框模糊匹配） */
export const questionSuggest = (data: { question: string; agentId?: number }): Promise<QuestionSuggestResponse> => {
  // axios interceptor 运行时返回 response.data（非 AxiosResponse），需类型断言
  return axios.request({
    url: '/chat-bi/question/suggest',
    method: 'post',
    data,
  }) as unknown as Promise<QuestionSuggestResponse>;
};

// ==================== 快捷功能 API re-export（已迁移至 quickApi.ts） ====================
// @deprecated 请从 @chatbi/shared/api/quickApi 导入
export {
  getRecommend,
  getAgentDimensions,
  getAgentDimensionsEnums,
  getAgentMetrics,
  getAgentDerivedMetrics,
  getAnalyseIndece,
  getRecommendAnalyse,
  getPredictionDimensions,
  getPredictionMetrics,
  getRecommendPredictionMetrics,
  getPredictFirInfluenceFactorList,
  getPredictInfluenceFactorEnums,
} from './quickApi';

/** 停止 AI 生成任务 */
export const stopAiGeneration = (taskId: string): Promise<unknown> => {
  return axios.request({
    url: '/chat-bi/ai/stop',
    method: 'post',
    data: { taskId },
  });
};
