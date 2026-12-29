import { ss } from '@chatbi/shared/utils/storage';

const LOCAL_NAME = 'TopicStorage';
interface Field {
  id: string;
  metric: boolean;
  fieldType: string;
  showName: string;
}
export interface Item {
  code: string;
  description?: string;
  id: string;
  name?: string;
  type: string;
  templateName?: string;
  cnSuffix?: string;
  technicalCaliber?: string;
  // 以下为 API 返回但未声明的字段
  businessCaliber?: string; // 业务口径说明
  filterMetricType?: string; // 指标过滤类型（用于 filterListByRangeDisplay）
  displayName?: string; // 维度展示名称
}
interface DimensionEnum {
  dimensionValue: string;
  dimensionValueName: string;
}
interface DimensionEnums {
  [key: string]: DimensionEnum[];
}
interface OriginDimension {
  catalogId: number;
  description: string;
  dimensionCode: string;
  dimensionType: string;
  displayName: string;
  id: number;
  isCurrent: boolean;
  isEnum: boolean;
  isLatestRelease: boolean;
  name: string;
  originDataType: string;
  status: string;
  version: number;
}

interface Dimension {
  dimensionCode: string;
  dimensionName: string;
  type: string;
}
export interface DimensionAndEnumList {
  dimensionEnums: DimensionEnums;
  dimensions: Dimension[];
  options: { label: string; value: string; disabled?: boolean; type: string; enName: string | null; enum: { label: string; value: string, disabled?: boolean }[] }[];
}
interface Question {
  question: string;
  shortName: string;
  purpose?: string;
}
export interface ReportSkill {
  chapter: string;
  createdTime: string;
  creator: string;
  description: string;
  dimension: string;
  folderName: string;
  indicator: string;
  name: string;
  path: string;
  source: string;
  status: string;
}
export interface TopicInfo {
  induces: Field[];
  dimensions: Field[];
  dimensionList: OriginDimension[];
  induceList: Item[];
  allMetricsList: Item[]; //全量指标列表（含派生），口径解释本地查询用
  deInduceList: Item[];
  name: string;
  recommendQuestions: Record<string, Question[]>; //按purpose分组的推荐问题
  id: string;
  recommendMetrics: Item[]; //快捷取数推荐指标
  recommendAnalyseMetrics: Item[]; //快捷取数推荐归因指标
  recommendDimensions: {
    dimensions: { dimensionCode: string; dimensionName: string }[];
    dimensionEnums: DimensionEnums;
    options: { label: string; value: string; disabled?: boolean; enum: { label: string; value: string }[] }[];
  }; //快捷取数推荐指标维度
  classifyinduceList: { label: string; value: string; options: Item[] }[]; //快捷取数指标全集，按末级目录分类
  dimensionAndEnumList: DimensionAndEnumList | {}; //快捷维度及枚举值全集
  analyseInduceList: Item[]; //快捷分析归因指标全集
  classifyAnalyseInduceList: { label: string; value: string; options: Item[] }[]; //快捷分析归因指标分类全集
  classifyPredictInduceList: { label: string; value: string; options: Item[] }[]; //快捷预测归因指标全集
  predictDimensionAndEnumList: DimensionAndEnumList | {}; //快捷预测维度全集
  recommendPredictionMetrics: Item[]; //快捷预测推荐指标列表
  recommendPredictionDimensions: Item[]; //快捷预测推荐维度列表
  predictFactorList: Object[]; //快捷预测一级影响因素列表
  reportSkills: ReportSkill[]; //快捷报告技能列表
}
export interface AgentInfo {
  id: number | null;
  code: string;
  name: string;
  description: string;
  createTime: string;
  status: number;
  // 以下为 API 返回但未声明的字段（getAgentListByPage 返回的 agent 记录包含）
  metrics?: Item[]; // agent 配置的指标列表
  metricRangeDisplay?: string; // 指标范围展示类型（逗号分隔）
  derivedMetricDisplay?: string; // 派生指标范围展示类型
  timeRangeDescription?: string; // 时间范围描述
  dataRangeDescription?: string; // 数据范围描述
}

export interface TopicState {
  topicInfo: TopicInfo;
  agentList: AgentInfo[];
  usedAgent: AgentInfo;
  analyseList: {
    list: Chat.AgentList[];
    total: number;
    metricList: Chat.AnalyseMetric[];
  };
  /** 已按单条维度补查过维值的维度 code 集合，避免重复请求；切换智能体时清空 */
  refetchedDimensionCodes: string[];
}

export function defaultSetting(): TopicState {
  console.log('default topic Setting');
  return {
    topicInfo: {
      induces: [],
      dimensions: [],
      id: '',
      name: '',
      induceList: [],
      allMetricsList: [],
      deInduceList: [],
      dimensionList: [],
      recommendQuestions: {},
      recommendMetrics: [], //快捷取数推荐指标
      recommendAnalyseMetrics: [], //快捷取数推荐归因指标
      recommendDimensions: {
        dimensions: [],
        dimensionEnums: {},
        options: [],
      }, //快捷取数推荐指标维度
      classifyinduceList: [], //快捷取数分类指标全集
      dimensionAndEnumList: {}, //快捷维度及枚举值全集
      analyseInduceList: [], //快捷分析归因指标全集
      classifyAnalyseInduceList: [], //快捷分析归因指标分类全集
      classifyPredictInduceList: [], //快捷预测归因指标全集
      predictDimensionAndEnumList: [], //快捷预测维度及枚举值全集
      recommendPredictionMetrics: [], //快捷预测推荐指标列表
      recommendPredictionDimensions: [], //快捷预测推荐维度列表
      predictFactorList: [], //快捷预测一级影响因素列表
      reportSkills: [], //快捷报告技能列表
    },
    agentList: [],
    usedAgent: {
      id: null,
      code: '',
      name: '',
      description: '',
      createTime: '',
      status: 1,
    },
    analyseList: {}, //归因指标列表
    refetchedDimensionCodes: [], //已单条补查维值的维度 code 集合（防重复请求，切换智能体时清空）
  };
}

export function getLocalState(): TopicState {
  const localSetting: TopicState | undefined = ss.get(LOCAL_NAME);
  return { ...defaultSetting(), ...localSetting };
}

export function setLocalState(setting: TopicState): void {
  ss.set(LOCAL_NAME, setting);
}
