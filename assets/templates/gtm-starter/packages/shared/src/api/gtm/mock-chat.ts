/*
 * @Description: GTM 对话 mock：按 LangGraph SSE 协议（values / messages / guess_questions / end）生成帧，
 *   与真实接口走同一条 LangGraphState 解析与 AnswerLangGraph 渲染链路；联调后可整体移除
 */
import dayjs from 'dayjs';
import type { IChatAskParams, IChatSessionDetail, IChatStreamHandlers, ILangGraphFrame } from '../../types/gtm';

/** LangGraph 原始消息（mock 构造用） */
type LgMessage = Record<string, unknown>;

// 工具调用（常规工具，对齐数字化门店问答的思考方式：只展示工具调用，不展示子智能体）
const TOOL_CALLS = [
  {
    name: 'query_channel_prices',
    args: { channels: ['京东', '淘天', '抖音', '拼多多'], compare_with: '月度底价' },
    result: '京东、淘天、抖音、拼多多共 28 个链接，3 个低于月度底价',
  },
  {
    name: 'detect_price_anomaly',
    args: { level_rule: '严重 / 紧急 / 一般', window: '近 7 日' },
    result: '严重 2 项（拼多多、抖音），紧急 1 项（京东官旗）',
  },
  {
    name: 'review_price_adjust',
    args: { metrics: ['销量', '销额', '均价'], period: '近 7 日' },
    result: '近 7 日销量环比 +12.4%，均价 -1.4%',
  },
];
// 猜你想问
const GUESS_QUESTIONS = ['这些价值是否支撑当前价格和销量', '海信 65E7Q 的竞品是谁？', '当前最紧急的异常是什么？'];

/**
 * 构造帧
 * @param {string} event 事件类型
 * @param {unknown} data 数据
 * @returns {ILangGraphFrame} 帧
 */
function frame(event: string, data: unknown): ILangGraphFrame {
  return { event, data: JSON.stringify(data) };
}

/**
 * 生成回答正文（markdown）
 * @param {string} question 问题
 * @returns {string} 正文
 */
function buildAnswer(question: string): string {
  return [
    `### 分析结论：${question}`,
    '',
    '1. 4 个用户卖点价值问题均形成了可用的量价对照；',
    '2. 相对各自参照组，本品价高 262-427 元，量高 46-76 台；',
    '3. 这些用户卖点价值在更高价格下仍获得更高销量，当前价格和销量均有用户价值支撑。',
    '',
    '| 渠道 | 到手价 | 月度底价 | 价差率 |',
    '| --- | --- | --- | --- |',
    '| 京东 | ¥4,899 | ¥5,199 | -5.8% |',
    '| 拼多多 | ¥4,599 | ¥5,199 | -11.5% |',
    '| 抖音 | ¥5,099 | ¥5,199 | -1.9% |',
    '',
    '> 建议：优先核查拼多多渠道严重破价链接，24h 内完成整改。',
  ].join('\n');
}

/**
 * 常规工具调用（LangGraph tool_calls）
 * @param {string} requestId 请求 ID
 * @returns {LgMessage[]} tool_calls
 */
function buildTaskCalls(requestId: string): LgMessage[] {
  return TOOL_CALLS.map((call, index) => ({
    id: `${requestId}-call-${index}`,
    name: call.name,
    args: call.args,
  }));
}

/**
 * 生成一轮完整的 LangGraph 消息（用于历史会话）
 * @param {string} requestId 请求 ID
 * @param {string} question 问题
 * @returns {LgMessage[]} 消息
 */
export function buildMockTurnMessages(requestId: string, question: string): LgMessage[] {
  const taskCalls = buildTaskCalls(requestId);
  return [
    { id: `${requestId}-human`, type: 'human', content: question },
    { id: `${requestId}-plan`, type: 'ai', content: '', tool_calls: taskCalls },
    ...taskCalls.map((call, index) => ({
      id: `${requestId}-tool-${index}`,
      type: 'tool',
      name: TOOL_CALLS[index].name,
      tool_call_id: call.id,
      content: TOOL_CALLS[index].result,
    })),
    {
      id: `${requestId}-answer`,
      type: 'ai',
      content: buildAnswer(question),
      response_metadata: { finish_reason: 'stop' },
    },
  ];
}

/**
 * 模拟 LangGraph 流式输出
 * 约定：问题包含"失败"时模拟服务异常（error 帧）；包含"直接改价"时返回超出能力范围话术
 * @param {IChatAskParams} params 提问参数
 * @param {IChatStreamHandlers} handlers 回调
 * @param {AbortSignal} signal 中断信号
 * @returns {Promise<void>} 完成
 */
export function mockLangGraphStream(
  params: IChatAskParams,
  handlers: IChatStreamHandlers,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cursor = 0;
    const schedule = (fn: () => void, delay: number) => {
      cursor += delay;
      timers.push(setTimeout(fn, cursor));
    };
    signal.addEventListener('abort', () => {
      timers.forEach((timer) => clearTimeout(timer));
      resolve();
    });

    const { requestId, question } = params;
    const human: LgMessage = { id: `${requestId}-human`, type: 'human', content: question };

    // 服务异常
    if (question.includes('失败')) {
      schedule(() => {
        handlers.onError(new Error('3002｜Trace ID: e6e232e1210a49ac9b5964319a3b50e5'));
        resolve();
      }, 1200);
      return;
    }

    // 超出能力范围：直接输出固定话术
    if (/修改.*后台|直接改价/.test(question)) {
      const text = '该问题暂不在系统能力范围内。系统不支持直接改价，可生成调价建议供参考。';
      schedule(
        () =>
          handlers.onFrame(
            frame('values', {
              messages: [
                human,
                { id: `${requestId}-answer`, type: 'ai', content: text, response_metadata: { finish_reason: 'stop' } },
              ],
            }),
          ),
        600,
      );
      schedule(() => {
        handlers.onClose();
        resolve();
      }, 200);
      return;
    }

    const taskCalls = buildTaskCalls(requestId);
    const plan: LgMessage = { id: `${requestId}-plan`, type: 'ai', content: '', tool_calls: taskCalls };
    const toolResults: LgMessage[] = [];

    // 1. 任务拆解：发起工具调用
    schedule(() => handlers.onFrame(frame('values', { messages: [human, plan] })), 500);
    // 2. 工具依次完成
    taskCalls.forEach((call, index) => {
      schedule(() => {
        toolResults.push({
          id: `${requestId}-tool-${index}`,
          type: 'tool',
          name: TOOL_CALLS[index].name,
          tool_call_id: call.id,
          content: TOOL_CALLS[index].result,
        });
        handlers.onFrame(frame('values', { messages: [human, plan, ...toolResults] }));
      }, 900);
    });
    // 3. 汇总结果逐字输出（messages 增量帧）
    const answer = buildAnswer(question);
    const chunks = answer.match(/[\s\S]{1,4}/g) || [];
    chunks.forEach((chunk) => {
      schedule(
        () =>
          handlers.onFrame(frame('messages', [{ id: `${requestId}-answer`, type: 'AIMessageChunk', content: chunk }])),
        30,
      );
    });
    // 4. 完整快照 + 结束标记
    schedule(() => {
      handlers.onFrame(
        frame('values', {
          messages: [
            human,
            plan,
            ...toolResults,
            { id: `${requestId}-answer`, type: 'ai', content: answer, response_metadata: { finish_reason: 'stop' } },
          ],
        }),
      );
    }, 100);
    // 5. 猜你想问 + 耗时
    schedule(() => handlers.onFrame(frame('guess_questions', { questions: GUESS_QUESTIONS })), 100);
    schedule(() => handlers.onFrame(frame('end', { elapsed_seconds: Math.round(cursor / 1000) })), 50);
    schedule(() => {
      handlers.onClose();
      resolve();
    }, 50);
  });
}

// 超长提问（用于验证用户气泡超过 276px 折叠 / 展开 / 收起），挂在最近一条会话「65E7Q竞品对标分析」上
const LONG_QUESTION = [
  '我希望从用户实际使用价值的角度，系统分析海信 65E7Q 这款电视在观影、游戏、日常使用等场景下的核心优势，',
  '重点关注它的 U+ Mini LED 分区控光与信芯 H6 超频版芯片在实际画质体验中能带来多大提升、',
  '170Hz 原生高刷与四路 HDMI 2.1 对游戏玩家意味着什么、帝瓦雷音响和星聚桌面系统在家庭影音娱乐中的实际表现，',
  '以及 1.8% 超低反射率黑曜屏 Pro 和 Eye Care 护眼模式在明亮客厅环境下的观看舒适度。',
  '此外，也请结合当前到手价（约 3884—4400 元区间）说明它的性价比定位，',
  '并简要对比 TCL Q9L Pro、小米 S Pro 65 等竞品，帮助我判断在 65 英寸 Mini LED 电视中这款产品的用户价值是否突出。\n',
  '具体希望回答以下问题：\n',
  '1. 与 TCL Q9L Pro 相比，海信 65E7Q 在游戏性能（170Hz/HSR300Hz vs 144Hz/HSR288Hz、FreeSync Premium Pro 认证、输入延迟）',
  '和 HDR 实际亮度表现（XDR Pro 标称 7000nits vs 实景测试约 1800—2200nits）上的真实差距有多大，是否足以构成用户的“选边”依据？\n',
  '2. 对于足球 / 体育赛事观众和主机游戏玩家这两类典型用户，海信 65E7Q 的 MEMC 运动补偿、AI 游戏妙控台、300Hz 疾速模式',
  '以及 4 路满血 HDMI 2.1 在真实场景下的体验价值分别是什么？\n',
  '3. 海信 65E7Q 的 VIDAA / 星聚桌面系统长期使用体验如何——包括无开机广告的纯净系统是否名副其实、4GB+64GB 存储是否够用、',
  'NAS 蓝光 ISO 播放和全功能 CEC 联动（Apple TV、回音壁、机顶盒）的稳定性，以及系统更新周期和维护承诺，',
  '是否值得作为“用五年不换”的家庭主力电视？',
].join('');

/**
 * 模糊问题追问演示会话：置顶在历史对话里，按提示输入模糊问题即可触发澄清卡
 * @returns {IChatSessionDetail} 会话
 */
function createClarifyDemoSession(): IChatSessionDetail {
  const now = Date.now() + 30 * 1000;
  const requestId = 'S-CLARIFY-DEMO-r1';
  const question = '演示一下模糊问题追问';
  const answer = [
    '## 模糊问题追问演示',
    '当问题里的指标口径不明确时，系统会先插入一张「问题澄清」卡，不会直接作答。在下方输入框发送以下问题试试：',
    '- 输入 **海信 65E7Q 价格怎么样** → 「价格」有到手价 / 页面价格 / 月度底价 / 成交均价多个口径，弹出单选澄清卡',
    '- 输入 **65E7Q 卖得怎么样** → 「卖得怎么样」未指明指标，候选为销量 / 销额 / 市场份额 / 综合评估',
    '- 输入 **65E7Q 和 TCL 的差距** → 「差距」可看价差（元）或价差率（%）',
    '澄清卡出现后有三种玩法：直接点选一个口径并提交；选「其他」自行输入口径；或者不点卡片，在输入框里直接回复口径或换一个新问题（系统会自动识别意图）。',
  ].join('\n\n');
  return {
    id: 'S-CLARIFY-DEMO',
    title: '模糊问题追问演示（单选卡 / 自行输入）',
    updatedAt: now,
    dataDeadline: 0,
    messages: [
      { requestId, role: 'user', content: question, langGraphMessages: [], createdAt: now, isLike: '' },
      {
        requestId,
        role: 'assistant',
        content: '',
        langGraphMessages: [
          { id: `${requestId}-human`, type: 'human', content: question },
          { id: `${requestId}-answer`, type: 'ai', content: answer, response_metadata: { finish_reason: 'stop' } },
        ],
        createdAt: now + 1000,
        isLike: '',
        elapsedSeconds: 1,
        guessQuestions: ['海信 65E7Q 价格怎么样', '65E7Q 卖得怎么样', '65E7Q 和 TCL 的差距'],
      },
    ],
  };
}

/**
 * 异常场景演示会话：置顶在历史对话里，按提示输入关键词即可触发对应的报错效果
 * @returns {IChatSessionDetail} 会话
 */
function createErrorDemoSession(): IChatSessionDetail {
  const now = Date.now() + 60 * 1000;
  const requestId = 'S-ERR-DEMO-r1';
  const question = '演示一下异常场景';
  const answer = [
    '## 异常场景演示',
    '在下方输入框发送以下关键词，即可模拟对应的报错效果，报错条会出现在输入框上方：',
    '- 输入 **网络异常** → 提示「当前网络不可用，请检查网络连接后重试」，主按钮「重试」',
    '- 输入 **数据异常** → 提示「数据获取异常，请稍后重试；若持续异常请信鸿联系管理员(xxxx)排查数据源；」，主按钮「重试」',
    '- 输入 **无品类权限** → 提示「暂无权限，请联系管理员增加该品类的权限」，主按钮「联系管理员」',
    '点击「重试」会重新提交原问题并正常回答；「取消」仅关闭报错条。',
  ].join('\n\n');
  return {
    id: 'S-ERR-DEMO',
    title: '异常场景演示（网络 / 数据 / 权限）',
    updatedAt: now,
    dataDeadline: 0,
    messages: [
      { requestId, role: 'user', content: question, langGraphMessages: [], createdAt: now, isLike: '' },
      {
        requestId,
        role: 'assistant',
        content: '',
        langGraphMessages: [
          { id: `${requestId}-human`, type: 'human', content: question },
          { id: `${requestId}-answer`, type: 'ai', content: answer, response_metadata: { finish_reason: 'stop' } },
        ],
        createdAt: now + 1000,
        isLike: '',
        elapsedSeconds: 1,
        guessQuestions: ['网络异常', '数据异常', '无品类权限'],
      },
    ],
  };
}

/**
 * 生成历史会话
 * @returns {IChatSessionDetail[]} 会话
 */
function createSessions(): IChatSessionDetail[] {
  const titles = [
    '65E7Q竞品对标分析',
    '高价值卖点量价验证',
    '海信品牌溢价趋势',
    'TCL 65Q9L降价影响',
    '拼多多渠道破价归因',
    '75E8N Pro 调价复盘',
    '抖音直播间价格异常排查',
    '双11 大促底价预警',
  ];
  const offsets = [0, 2, 5, 12, 40, 45, 60, 75];
  const now = dayjs();
  return Array.from({ length: 36 }).map((_, index) => {
    const updatedAt = now.subtract(offsets[index % offsets.length] + Math.floor(index / 8) * 20, 'day').valueOf();
    const title = titles[index % titles.length];
    const requestId = `S-${index + 1}-r1`;
    return {
      id: `S-${index + 1}`,
      title,
      updatedAt,
      dataDeadline: updatedAt,
      messages: [
        {
          requestId,
          role: 'user',
          // 第一条会话使用超长提问，验证用户气泡折叠
          content: index === 0 ? LONG_QUESTION : title,
          langGraphMessages: [],
          createdAt: updatedAt,
          isLike: '',
        },
        {
          requestId,
          role: 'assistant',
          content: '',
          langGraphMessages: buildMockTurnMessages(requestId, title),
          createdAt: updatedAt + 60 * 1000,
          isLike: '',
          elapsedSeconds: 86,
          guessQuestions: GUESS_QUESTIONS,
        },
      ],
    };
  });
}

// 会话（内存表）
export const sessionTable: IChatSessionDetail[] = [createErrorDemoSession(), createClarifyDemoSession(), ...createSessions()];
