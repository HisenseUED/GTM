/*
 * @Description: 对话内数据结果（表格 + 多类型图表统一模型）、模糊指标澄清的类型。
 *   同步自海外智能投放助手 Hilnsight（types/conversation.ts），按 GTM 场景裁剪（去掉全量数据 / SQL）。
 */
/** 视图类型：表格 + 7 种图 */
export type DataViewType = 'table' | 'bar' | 'hbar' | 'line' | 'area' | 'pie' | 'funnel' | 'combo';
/** 查询类型 → 默认视图（PRD 5.1.3.7） */
export type QueryType =
  | 'detail' // 明细查询 → 表格
  | 'compare' // 多对象对比 → 柱状图
  | 'rank' // 排名 → 条形图
  | 'trend' // 时间趋势 → 折线图
  | 'trend-cumulative' // 趋势并强调累计量 → 面积图
  | 'composition' // 构成占比 → 饼图
  | 'multi-metric' // 多指标综合对比 → 组合图
  | 'periodic' // 周期性分布 → 柱状图
  | 'relation' // 对象与指标关系 → 条形图
  | 'conversion' // 转化链路 → 漏斗图
  | 'risk-matrix' // 多维风险矩阵 → 柱状图
  | 'abs-vs-ratio'; // 绝对值与比率同时展示 → 组合图
/** 列元数据：维度 or 指标 */
export interface IDataColumn {
  key: string;
  label: string;
  /** 维度（分类）or 指标（数值） */
  role: 'dim' | 'metric';
  /** 指标单位，如 元 / 台 / %；用于坐标轴标题 */
  unit?: string;
  /** 指标定义，表头问号 tooltip 展示 */
  define?: string;
  /** 组合图里走右轴（相对值 / 单位值类指标：价差率、波动幅度…） */
  axis?: 'left' | 'right';
  /** 是否货币类（缩写前加币种符号） */
  currency?: boolean;
  /** 分类超过 100 个合并为「其他」时的聚合方式：sum 求和（默认，如销量）/ avg 取平均（如价格、比率） */
  agg?: 'sum' | 'avg';
}
export type DataRow = Record<string, string | number>;
export interface IDataResult {
  /** 自动命名的标题（PRD 5.1.3.8），最细维度 + 核心指标 */
  title: string;
  /** 结论摘要（展示在图表下方） */
  summary?: string;
  /** 数据范围，如「近7天」或「2026-08-25至2026-09-22」 */
  dataRange: string;
  /** 数据更新时间，精确到分钟 */
  dataUpdated: string;
  columns: IDataColumn[];
  /** 全部命中行（前端最多展示前 100 行） */
  rows: DataRow[];
  defaultView?: DataViewType;
  queryType?: QueryType;
  /** 币种符号，默认 ¥ */
  currencySymbol?: string;
  /** 触发本结果的用户问题（导出文件名取前五个字） */
  question?: string;
}
/** 一个候选指标（澄清卡片的单选项） */
export interface IClarifyCandidate {
  key: string;
  label: string;
  hint?: string;
}
/** 澄清卡预置结束态 */
export interface IClarifyPreset {
  state: 'submitted' | 'skipped';
  label?: string;
}
/** 一张「问题澄清」卡片的数据（插入对话流，不阻塞输入框） */
export interface IMetricClarify {
  /** 卡片前的一句引导语 */
  lead: string;
  title: string;
  /** 原始模糊问题文本 */
  originalText: string;
  /** 命中的模糊词 */
  ambiguousTerm: string;
  /** 候选指标（2~6 个） */
  candidates: IClarifyCandidate[];
  preset?: IClarifyPreset;
}
