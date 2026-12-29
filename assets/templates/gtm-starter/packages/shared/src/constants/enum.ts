import { getI18n } from '@chatbi/shared/locales';
import iconMultiple from '@chatbi/shared/icons/chatIcons/ico-multiple.svg';
import iconAddition from '@chatbi/shared/icons/chatIcons/ico-addition.svg';
import iconDivision from '@chatbi/shared/icons/chatIcons/ico-division.svg';
const t = (key: string): string => {
  const i18n = getI18n();
  if (i18n?.global?.t) {
    return i18n.global.t(key);
  }
  return key;
};

export const GROUP_NODE_COLOR = {
  METRIC_SPLIT_NODE: '#18be571a',
  DIMENSION_COMBIN_NODE: '#457ff333',
};

export const COMPARISON_TYPE_OPTIONS = {
  NTB: {
    label: '年同比',
    value: 'YOY',
  },
  ZTB: {
    label: '周同比',
    value: 'WOW',
  },
  ZHB: {
    label: '周环比',
    value: 'WOW',
  },
  YHB: {
    label: '月环比',
    value: 'MOM',
  },
  RHB: {
    label: '日环比',
    value: 'DOD',
  },
};

/** 对比类型 Tab 枚举 */
export const COMPARE_TYPE = {
  TIME: { label: '时间对比', value: 'time_compare' },
  BUDGET: { label: '预实对比', value: 'budget_compare' },
  DIM_VALUE: { label: '维值对比', value: 'dim_value_compare' },
} as const;

export const nodeIconObj = {
  METRIC_NODE: 'root_node_ico',
  METRIC_SPLIT_NODE: 'indicator_node_ico',
  DIMENSION_COMBIN_NODE: 'group_node_ico',
  METRIC_FILTER_NODE: 'filter_node_ico',
  DRILL_DOWN_NODE: 'drilling_node_ico',
  DEFAULT_NODE: 'drilling_node_ico',
};

/** 预实对比选项枚举 */
export const BUDGET_COMPARE_OPTIONS = {
  MONTHLY_AVG_PLAN: { label: '月均值计划值', value: 'MONTHLY_AVG_PLAN' },
  MONTHLY_ACCUMULATE_PLAN: { label: '月累计计划值', value: 'MONTHLY_ACCUMULATE_PLAN' },
};

/** 报告名称为空时的默认展示名，用于列表展示、搜索匹配、保存兜底 */
export const DEFAULT_REPORT_NAME = '分析报告';
export const SIDER_COLLAPSE_THRESHOLD = 1500;

export const DATA_COLOR = {
  GROW_COLOR: '#CC2A1C',
  DOWN_COLOR: '#246FE7',
};
export const BACKGROUND_COLOR = {
  common: '#F0F1F1',
};
export const chartColors = [
  '#00AAA6',
  '#2F9CFF',
  '#FF4747',
  '#FF7D00',
  '#AEA4FF',
  '#72CB3D',
  '#E8D83B',
  '#ABCCFF',
  '#D6B8F1',
  '#66B9BE',
  '#E38080',
  '#FF8B3D',
  '#7D8CE5',
  '#BA9A00',
  '#31CEE6',
  '#5F9ED8',
  '#5C95EF',
  '#5EB2FF',
  '#0BD9C4',
  '#EE7C00',
  '#786BE2',
  '#3DE1A2',
  '#526DF9',
  '#A15BEO',
  '#1BADB6',
  '#F95757',
  '#E59937',
  '#A496D6',
  '#139FD8',
  '#4BC577',
];

/**
 * External 报告图表专用色板（7 色）
 * 仅 ChartBlock.vue 引用，BI 大盘和移动端图表继续使用 chartColors（30 色）
 * 顺序：蓝色、淡绿色、深绿色、紫色、浅蓝色、粉红色、橙色
 */
export const reportChartColors = [
  '#E67E67',
  '#4CCBCB',
  '#F0C45B',
  '#3B82F6',
  '#22C55E',
  '#84CC16',
  '#A855F7',
  '#1BC0C4',
  '#EC4899',
  '#FFB95A',
];
// 图表类型枚举常量
export const CHART_TYPE = {
  TABLE: 'table',
  LINE: 'line',
  PIE: 'pie',
  CARD: 'card',
  H_BAR: 'h-bar',
  BAR: 'bar',
  TOP: 'top',
};
export const SCROLL_BOTTOM = 186; // 视口底部输入区和padding高度
export const CHAT_TIP_MESSAGE = '非常抱歉，当前查询任务超时或服务器有异常，建议您重新查询一次';
export const CHAT_MESSAGE = 'CHAT_MESSAGE';
export const QUICK_OPTION_TYPES = {
  CHAT_BI: 0,
  GUESS: 1,
  QUICK_ASK: 2,
  QUICK_ANALYSE: 3,
  QUICK_PREDICT: 4,
  QUICK_REPORTFORM: 5,
  CLARIFY: 6, //澄清
  QUICK_REPORT: 7,
  DIRECT_ANALYSE: 8, //CosmicBiData直接归因
  QUICK_MONITOR: 9, //快捷监控
  QUICK_DATASET: 10, //默认数据集
};

// 输入框（VoiceInput）引用来源：开场白 / 对话页
export const INPUT_SOURCE = {
  PROLOGUE: 'Prologue',
  CHAT: 'chat',
};

/** 消息渲染来源场景：主问答页 / 我的报告问答区 / 数据大盘问答区 */
export const MESSAGE_SOURCE = {
  CHAT: 'chat',
  REPORT: 'report',
  DASHBOARD: 'dashboard',
} as const;

/** 消息渲染来源场景联合类型：'chat' | 'report' | 'dashboard' */
export type MessageSource = (typeof MESSAGE_SOURCE)[keyof typeof MESSAGE_SOURCE];

/**
 * 系统提醒级别
 * - WARNING：链路层异常（网络中断/超时），本次请求可原样重试
 * - ERROR：业务层异常（取数失败等），重试无意义，需用户重新发起对话
 */
export const SYSTEM_ALERT_LEVEL = {
  WARNING: 'warning',
  ERROR: 'error',
} as const;

/** 系统提醒级别联合类型：'warning' | 'error' */
export type SystemAlertLevel = (typeof SYSTEM_ALERT_LEVEL)[keyof typeof SYSTEM_ALERT_LEVEL];

/** 系统错误类型：用于区分文案与是否可重试 */
export const SYSTEM_ERROR_TYPE = {
  /** 网络中断、连接超时、服务不可达 */
  NETWORK: 'network',
  /** 服务端下发 error 事件，如无法获取 hidata 数据 */
  DATA_FETCH: 'dataFetch',
} as const;

/** 系统错误类型联合类型：'network' | 'dataFetch' */
export type SystemErrorType = (typeof SYSTEM_ERROR_TYPE)[keyof typeof SYSTEM_ERROR_TYPE];

/** 系统提醒默认自动消失时长（ms），0 表示常驻 */
export const SYSTEM_ALERT_DURATION = 5000;

/**
 * 合成错误消息的 id 前缀
 *
 * 链路异常时会合成一条 type='ai' 的消息以走通渲染管线（见 langgraphSse.handleErrorEvent）。
 * 该前缀用于在已有 systemAlert 提醒时把这条消息从气泡中剔除，避免错误文案重复展示；
 * 历史记录不带 systemAlert，仍按原样渲染为气泡文本。
 */
export const SYSTEM_ERROR_MESSAGE_ID_PREFIX = 'error-';

// quickType 到 purpose 的映射常量
export const QUICK_TYPE_TO_PURPOSE: Record<number, string> = {
  [QUICK_OPTION_TYPES.CHAT_BI]: 'default',
  [QUICK_OPTION_TYPES.QUICK_ASK]: 'quickQuestion',
  [QUICK_OPTION_TYPES.QUICK_ANALYSE]: 'quickAnalysis',
  [QUICK_OPTION_TYPES.QUICK_PREDICT]: 'quickForecast',
  [QUICK_OPTION_TYPES.QUICK_REPORTFORM]: 'reporting',
  [QUICK_OPTION_TYPES.QUICK_REPORT]: 'report',
  [QUICK_OPTION_TYPES.QUICK_MONITOR]: 'quickMonitor',
  [QUICK_OPTION_TYPES.QUICK_DATASET]: 'dataset',
};
export const CUSTOM_CONS = {
  CUSTOM: 'custom',
  ALL_VALUES: 'allValues',
};
export const DATE_TYPE = {
  DATE_SPECIFY: 'DATE_SPECIFY',
  DATE_RANGE: 'DATE_RANGE',
};

export const TIME_TYPE = {
  DAY: {
    label: '按日',
    value: 'DAY',
  },
  WEEK: {
    label: '按周',
    value: 'WEEK',
  },
  MONTH: {
    label: '按月',
    value: 'MONTH',
  },
} as const;
/** 时间粒度枚举值联合类型：'DAY' | 'WEEK' | 'MONTH' */
export type GranularityLabel = (typeof TIME_TYPE)[keyof typeof TIME_TYPE]['value'];
export const TIME_AGGREGATION_TYPE = {
  PER: 'PER',
  SUM: 'SUM',
  AVG: 'AVG',
};
//时间聚合类型常量
export const TIME_AGGREGATION_OPTIONS = {
  DAY: [
    { label: '每日', value: TIME_AGGREGATION_TYPE.PER, disabled: false },
    { label: '求和', value: TIME_AGGREGATION_TYPE.SUM, disabled: false },
    { label: '日平均', value: TIME_AGGREGATION_TYPE.AVG, disabled: false },
  ],
  WEEK: [
    { label: '每周', value: TIME_AGGREGATION_TYPE.PER, disabled: false },
    { label: '求和', value: TIME_AGGREGATION_TYPE.SUM, disabled: false },
    { label: '周平均', value: TIME_AGGREGATION_TYPE.AVG, disabled: false },
  ],
  MONTH: [
    { label: '每月', value: TIME_AGGREGATION_TYPE.PER, disabled: false },
    { label: '求和', value: TIME_AGGREGATION_TYPE.SUM, disabled: false },
    { label: '月平均', value: TIME_AGGREGATION_TYPE.AVG, disabled: false },
  ],
};
export const DATE_FORMAT = {
  [TIME_TYPE.DAY.value]: 'YYYY-MM-DD',
  [TIME_TYPE.WEEK.value]: 'YYYY-[W]W',
  [TIME_TYPE.MONTH.value]: 'YYYY-MM',
};
export const QUICK_GET_LIMIT = {
  DIMENSION: 5,
  INCIVATOR: 20,
};
export const QUICK_GET_TIME = {
  LAST_30_DAYS: {
    label: '近30日',
    value: 'last_30_days',
  },
  LAST_7_DAYS: {
    label: '近7日',
    value: 'last_7_days',
  },
  LAST_MONTH: {
    label: '上个月',
    value: 'last_month',
  },
  LAST_WEEK: {
    label: '上周',
    value: 'last_week',
  },
  YESTERDAY: {
    label: '昨日',
    value: 'yesterday',
  },
  LAST_12_WEEKS: {
    label: '近12周',
    value: 'last_12_weeks',
  },
  LAST_4_WEEKS: {
    label: '近4周',
    value: 'last_4_weeks',
  },
  LAST_12_MONTHS: {
    label: '近12月',
    value: 'last_12_months',
  },
  LAST_YEAR: {
    label: '去年',
    value: 'last_year',
  },
};
export const QUICK_GET_CALC_METHOD = {
  AMOUNT: { label: '是多少', value: 'amount' },
  TREND: { label: '变化趋势', value: 'trend' },
  RANKING: { label: '排名', value: 'ranking' },
  DETERIORATION: { label: '恶化的是谁', value: 'deterioration' },
  TARGET_MISS: { label: '未达目标的是谁', value: 'target_miss' },
};
// 快捷预测时间选项
export const QUICK_PREDICT_TIME = {
  FUTURE_15_DAYS: { label: '未来15天', value: 'FUTURE_15_DAYS' },
  NEXT_MONTH: { label: '下个月', value: 'NEXT_MONTH' },
  TOMORROW: { label: '明天', value: 'TOMORROW' },
  FUTURE_4_WEEKS: { label: '未来4周', value: 'FUTURE_4_WEEKS' },
  FUTURE_12_WEEKS: { label: '未来12周', value: 'FUTURE_12_WEEKS' },
  NEXT_WEEK: { label: '下周', value: 'NEXT_WEEK' },
  FUTURE_12_MONTHS: { label: '未来12月', value: 'FUTURE_12_MONTHS' },
  NEXT_YEAR: { label: '明年', value: 'NEXT_YEAR' },
};

//监控设置相关
export const LOGICAL_OPERATORS = {
  OR: 'OR',
  AND: 'AND',
};

export const LOGICAL_OPERATORS_OPTIONS = [
  {
    label: '或',
    value: LOGICAL_OPERATORS.OR,
  },
  {
    label: '且',
    value: LOGICAL_OPERATORS.AND,
  },
];

export const SKILL_ENG_TO_CHIN: Record<string, string> = {
  'data-query-for-judata': '营销域-门店运营-数据查询技能',
  'grep-metric-skill': '业务指标详情查询',
  'judata-analysis-enhancer': '营销域-门店运营-数据分析增强技能',
  'judata-nl2dsl': '营销域-门店运营-自然语言转DSL技能',
  'judata-query-chart': '营销域-门店运营-数据查询和图表构建技能',
  'multidim-data-analysis': '营销域-门店运营-数据分析技能-对比分析&多维分析&杜邦分析',
  'multidim-report': '营销域-门店运营-全渠道口径销售额分析报告技能',
  'multidim-strategy-advisor': '营销域-门店运营-策略建议技能',
};
export const PERSONALIZATION_SKILLS = ['data-query-for-judata', 'judata-analysis-enhancer', 'judata-nl2dsl',
  'judata-query-chart', 'multidim-data-analysis', 'multidim-report', 'multidim-strategy-advisor']

/** 对话卡片附加指标配对规则（仅 useCardData 使用；大盘派生指标已改由后端 derivations.displayValues 分组） */
export const DERIVATION_GROUP_RULES: string[][] = [
  ['日_上期值', '日_日环比'],
  ['日_周同期值', '日_周同比'],
  ['日_月同期值', '日_月同比'],
  ['日_年同期值', '日_年同比'],
  ['日_月累计'],
  ['日_月累计年同期值', '日_月累计年同比'],
	['日_月累计日均值'],
  ['日_月累计日均年同期值', '日_月累计日均年同比'],
  ['周_上期值', '周_周环比'],
  ['周_年同期值:', '周_年同比:'],
  ['月_上期值', '月_月环比'],
  ['月_年同期值', '月_年同比'],
];

/** 推荐问题最大展示数量 */
export const MAX_DISPLAY_QUESTIONS = 3;

export const ATTRIBUTION_FORMULA_MAP = {
  multiplication: {
    label: t('map.attributionFormula.multiplication'),
    value: 'TIMES',
    icon: iconMultiple,
  },
  addition: {
    label: t('map.attributionFormula.addition'),
    value: 'PLUS',
    icon: iconAddition,
  },
  division: {
    label: t('map.attributionFormula.division'),
    value: 'DIVIDED',
    icon: iconDivision,
  },
  correlation: {
    label: t('map.attributionFormula.correlation'),
    value: 'CORRELATION',
  },
};
export const VIEW = {
  allView: {
    label: t('map.view.allView'),
    value: 1,
  },
  publishView: {
    label: t('map.view.publishView'),
    value: 2,
  },
};
export const DATA_INDICATOR_TYPE_MAP = {
  atomic: {
    label: t('title.atomicIndicator'),
    value: 'atomic',
  },
  derivedAtomic: {
    label: t('title.deriveAtomicIndicator'),
    value: 'derived_atomic',
  },
  derive: {
    label: t('title.derivedIndicator'),
    value: 'derived',
  },
  composite: {
    label: t('title.compositeIndicator'),
    value: 'composite',
  },
};
