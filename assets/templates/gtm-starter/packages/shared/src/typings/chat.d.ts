declare namespace Chat {
  interface Chat {
    dateTime: string;
    text: string;
    requestId: string;
    taskId?: string;
    messageId?: string;
    convsersationId?: string;
    contentType?: string;
    conversationId?: string;
    type?: string;
    lastRequestId?: string; //type="2" ,归因分析的原始问题的id,用于从归因设置的归因
    inversion?: boolean;
    error?: boolean;
    loading?: boolean;
    conversationOptions?: ConversationRequest | null;
    requestOptions: { prompt: string; options?: ConversationRequest | null };
    analyseDisabled?: Boolean;
    analyseDisableds?: array;
    clarifyDisabled?: boolean; //澄清是否可点击
    businissInfo?: any;
    // LangGraph 模式专用字段
    processedMessages?: any[]; // ProcessedMessage[]
    interrupt?: any; // InterruptData
    actionRequestsMap?: Record<string, any>; // Record<string, ActionRequest>
    reviewConfigsMap?: Record<string, any>; // Record<string, ReviewConfig>
    guessQuestions?: string[]; // 猜你想问推荐问题（guess_questions 帧）
    elapsedSeconds?: number; // 本次问答总耗时（秒，end 帧 elapsed_seconds）
    createDate?: string | number; // 回答生成时间：历史记录取接口 createDate，新对话取发起时刻
    hideAvatar?: boolean;
    extend?: Extend;
    isLike?: string | null;
    /**
     * 系统级异常提醒（网络中断、无法获取 hidata 数据等）。
     * 仅在本次 SSE 链路失败时写入，历史记录不带该字段。
     */
    systemAlert?: import('../types/systemAlert').SystemAlert;
    /** 对话内数据结果（表格 / 多类型图表统一块，同步自海外智能投放助手） */
    dataResult?: import('../types/gtm-data').IDataResult;
    /** 用户消息附带的文件（对话框上传 / 文件库选择） */
    attachments?: import('../types/gtm-files').IGtmFileBrief[];
    /** 模糊指标澄清卡（有该字段的消息渲染为澄清卡而非普通回答） */
    clarify?: {
      card: import('../types/gtm-data').IMetricClarify;
      state: 'pending' | 'submitted' | 'skipped';
      label?: string; // 已提交的口径名称
    };
  }
  interface Extend {
    isReportSaved: boolean;
    lastRequestId: string;
    indexList: Boolean[];
    guessQuestions?: string[]; // 历史记录中的猜你想问推荐问题
  }
  interface History {
    title: string;
    isEdit: boolean;
    uuid: string;
    backSession?: string;
    sessionId?: string;
    updateDate?: string;
    replying?: string;
    replyingTask?: string;
  }

  interface ChatState {
    active: string | null;
    usingContext: boolean;
    history: History[];
    pageNum: number;
    pageSize: number;
    chat: { uuid: string; backSession?: string; sessionId?: string; data: Chat[] }[];
  }

  interface ConversationRequest {
    conversationId?: string;
    parentMessageId?: string;
  }

  interface ConversationResponse {
    conversationId: string;
    detail: {
      choices: { finish_reason: string; index: number; logprobs: any; text: string }[];
      created: number;
      id: string;
      model: string;
      object: string;
      usage: { completion_tokens: number; prompt_tokens: number; total_tokens: number };
    };
    id: string;
    parentMessageId: string;
    role: string;
    text: string;
  }
  interface AgentList {
    id: number;
    metricCode: string;
    name: string;
    metricName: string;
    attributionType: string;
    attributionCode: string;
    status: string;
    createUser: string;
    createTime: number;
    updateUser: string;
    updateTime: number;
  }
  interface AnalyseMetric {
    metricCode: string;
    metricName: string;
    attributionType?: string;
  }
  interface AnalyseSetting {
    metric: Chat.AnalyseMetric[];
    attributionDate: Date;
    comparisonType: string;
  }
}
