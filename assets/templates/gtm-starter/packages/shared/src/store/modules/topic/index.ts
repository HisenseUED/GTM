import { defineStore } from 'pinia';
import type { AgentInfo, Item, TopicInfo, TopicState } from './helper';
import { defaultSetting, getLocalState, setLocalState } from './helper';
import { processMetricsList } from '@chatbi/shared/utils/dataResolve/dataUtil';
import { CUSTOM_CONS } from '@chatbi/shared/constants/enum';
import { isLangGraphMode, isQiankun } from '@chatbi/shared/constants/config';
import { checkAuth, AUTH_KEY_ENUMS } from '@chatbi/shared/composables/useCheckAuth';
import { useQiankunStore } from '../qiankun';
import { batchDetailByName } from '@chatbi/shared/api/quickApi';

import {
  getAgentMetrics,
  getAgentDerivedMetrics,
  getAgentDimensions,
  getRecommendQuestions,
  getRecommend,
  getAgentListByPage,
  getAnalyseList,
  getAgentDimensionsEnums,
  getRecommendAnalyse,
  getPredictionMetrics,
  getPredictionDimensions,
  getRecommendPredictionMetrics,
  getPredictFirInfluenceFactorList,
  getPredictInfluenceFactorEnums,
  getReportSkills,
  queryUserAgents,
  questionSuggest,
} from '@chatbi/shared/api/finance';
import { mapSuggestCandidates } from './fuzzyMatch';
import type { FuzzyMatchItem } from './fuzzyMatch';

/** 保留响应顺序，只选择精确同名的非空白业务口径 */
function findBusinessCaliber(list: unknown, name: string): string {
  if (!Array.isArray(list)) {
    return '';
  }
  for (const item of list as unknown[]) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const detail = item as Record<string, unknown>;
    if (detail.name === name && typeof detail.businessCaliber === 'string' && detail.businessCaliber.trim()) {
      return detail.businessCaliber;
    }
  }
  return '';
}

/**
 * 把单条维度的原始维值列表映射成 options[].enum 数组。
 * 与原 processRecommendDimensionsOptions 内联实现完全等价：
 *  - 非组合维度（dimensionType !== 'COMBO'）且非预测场景，在头部插入 "各${维度名}" 选项
 *  - 维值项使用 dimensionValue/dimensionValueName 兜底，disabled 默认 false
 * 抽出此纯函数是为了让单条维度补查（refetchDimensionEnumsByCode）走与初始化完全一致的映射规则。
 */
function buildDimensionEnumList(
  dimensionItem: any,
  rawEnumList: any[],
  isPredict = false,
): { label: string; value: string; disabled: boolean }[] {
  return [
    ...(isPredict || dimensionItem.dimensionType === 'COMBO'
      ? []
      : [
          {
            label: `各${dimensionItem.dimensionName}`,
            value: CUSTOM_CONS.ALL_VALUES,
            disabled: false,
          },
        ]),
    ...rawEnumList.map((enumItem: any) => ({
      label: enumItem.dimensionValueName,
      value: enumItem.dimensionValue || enumItem.dimensionValueName, //dimensionValue可能为空
      disabled: false, //新增disabled属性，默认不禁用,级联关系判断时使用
    })),
  ];
}

/** 快捷预测入口是否展示，入口未展示时跳过快捷预测相关接口 */
function isQuickPredictVisible(): boolean {
  return !!useQiankunStore().state.entryList?.quickPredict?.visible;
}

export const useTopicStore = defineStore('Topic-store', {
  state: (): TopicState => getLocalState(),
  actions: {
    updateTopicInfo(topicInfo: Partial<TopicInfo>) {
      this.topicInfo = { ...this.topicInfo, ...topicInfo };
      this.recordState();
    },
    updateAgentList(list: AgentInfo[]) {
      this.agentList = [...list];
      if (list.length) {
        this.usedAgent = list[0]; //默认使用第一个
      }
      this.recordState();
    },
    updateUsedAgentById(id: number) {
      this.usedAgent = this.agentList.find((item) => item.id === id) || this.agentList[0];
      this.initDataByAgent();
      // this.getAgentMetricsFun();
      // // this.getAgentDerivedMetricsFun();getAgentDerivedMetricsFun不依赖agentId
      // this.getAgentDimensionsFun();
      // this.getRecommendQuestionsFun();
      // this.getRecommendFun();
      // this.getRecommendAnalyseFun();
      // this.getPredictInduceListFun();
      // this.getPredictDimensionListFun();
      // this.getRecommendPredictionFun();
      // this.recordState();
    },
    //更新智能体相关的数据
    initDataByAgent(){
      // 切换智能体时清空"已单条补查维值"缓存，避免上个智能体的补查状态串到新智能体
      this.refetchedDimensionCodes = [];
      this.getAgentMetricsFun();
      // this.getAgentDerivedMetricsFun();getAgentDerivedMetricsFun不依赖agentId
      this.getAgentDimensionsFun();
      this.getRecommendQuestionsFun();
      this.getRecommendFun();
      this.getRecommendAnalyseFun();
      this.getPredictInduceListFun();
      this.getPredictDimensionListFun();
      this.getRecommendPredictionFun();
      this.getReportSkillsFun();
    },
    resetTopicInfo() {
      this.topicInfo = { ...defaultSetting().topicInfo };
      this.recordState();
    },
    async getAgentListFun() {
      // 独立模式（非 qiankun）下，QUERY_PAGE（问数页面）权限是智能体可用性的前置门控：
      // 无此权限时，即使后端 queryUserAgents 返回了可见智能体，也强制按"无可用智能体"处理——
      // 不调 queryUserAgents、agentList 置空、返回 false 冻结所有依赖 agentId 的下游数据加载。
      // qiankun 模式的 QUERY_PAGE 校验已由 main.ts mount 阶段 403 拦截处理，此处 !isQiankun 短路放行。
      // queryUserMenus 接口失败时 userAgentAuthList 为空 → checkAuth 返回 false → 同样命中门控（fail-closed）。
      if (!isQiankun && !checkAuth(AUTH_KEY_ENUMS.QUERY_PAGE)) {
        this.updateAgentList([]);
        return false;
      }
      const res = await queryUserAgents();
      const userAgentsIds = res.data?.list || []; //用户可见的智能体列表
      const hasAgentAuth = userAgentsIds.length > 0;
      if (hasAgentAuth) {
        await getAgentListByPage().then((res: any) => {
          if (res.code === 200) {
            let agentList = (res.data.records || []).filter((item: any) => userAgentsIds.includes(item.id)); //筛选出用户可见的智能体
            // let agentList = res.data.records || [];
            this.updateAgentList(agentList);
          }
        });
      }
      return hasAgentAuth;
    },
    // 按照subjectName分组指标
    groupMetricsBySubject(metrics: any[]) {
      // 先按照subjectName分组
      const grouped = metrics.reduce((acc: any, item: any) => {
        const subjectName = item.subjectName || '其他';
        if (!acc[subjectName]) {
          acc[subjectName] = [];
        }
        acc[subjectName].push(item);
        return acc;
      }, {});

      // 转换为要求的结构
      return Object.keys(grouped).map((subjectName) => ({
        label: subjectName,
        value: subjectName,
        options: grouped[subjectName].map((item: any) => ({
          label: item.name,
          value: item.metricCode,
          disabled: false, //新增disabled属性，默认不禁用,级联关系判断时使用
        })),
      }));
    },
    //获取全量指标和归因全量指标接口
    async getAgentMetricsFun() {
      const baseParams = {
        agentId: this.usedAgent.id,
        isFilter: true,
      };
      // 两个请求相互独立，并行发起以避免串行等待和状态不一致
      const metricsPromise = getAgentMetrics(baseParams);
      const analysePromise = isLangGraphMode
        ? null
        : getAgentMetrics({ ...baseParams, type: 'attribution' });
      // 立即附着 no-op catch：防止 await metricsPromise 期间 analysePromise 先失败，
      // 造成短暂无 handler 的 rejected promise 触发 unhandledrejection 告警
      analysePromise?.catch(() => {});

      // 分别处理全量指标请求
      try {
        const metricsRes = await metricsPromise;
        const metricsList = (metricsRes.data?.list || []) as Item[];
        this.topicInfo.allMetricsList = metricsList;
        this.topicInfo.induceList = metricsList.filter((item) => item.metricType !== 'derived');
        this.topicInfo.classifyinduceList = this.groupMetricsBySubject(this.topicInfo.induceList);
      } catch (error) {
        console.error('getAgentMetrics (base) failed:', error);
        this.topicInfo.allMetricsList = [];
        this.topicInfo.induceList = [];
        this.topicInfo.classifyinduceList = [];
      }

      // 分别处理归因指标请求
      if (isLangGraphMode) {
        // LangGraphMode 下全量指标和取数一致，复用第一次请求结果
        this.topicInfo.analyseInduceList = this.topicInfo.allMetricsList;
        this.topicInfo.classifyAnalyseInduceList = this.groupMetricsBySubject(this.topicInfo.allMetricsList);
      } else {
        try {
          const analyseRes = await analysePromise!;
          const analyseList = (analyseRes.data?.list || []) as Item[];
          this.topicInfo.analyseInduceList = analyseList;
          this.topicInfo.classifyAnalyseInduceList = this.groupMetricsBySubject(analyseList);
        } catch (error) {
          console.error('getAgentMetrics (attribution) failed:', error);
          this.topicInfo.analyseInduceList = [];
          this.topicInfo.classifyAnalyseInduceList = [];
        }
      }
    },
    /** 公共图表指标本地口径优先，缺失时单项补查，不缓存补查结果 */
    async getMetricBusinessCaliber(name: string): Promise<string> {
      if (typeof name !== 'string' || !name.trim()) {
        return '';
      }
      const localCaliber = findBusinessCaliber(this.topicInfo.allMetricsList, name);
      if (localCaliber) {
        return localCaliber;
      }
      const response = await batchDetailByName({ names: [name] });
      return findBusinessCaliber(response?.data?.list, name);
    },
    getAgentDerivedMetricsFun() {
      const data = {
        isSupportChat: true,
        pageNum: 1,
        pageSize: 1000,
        status: 'ENABLE',
      };
      getAgentDerivedMetrics(data).then((res: any) => {
        this.topicInfo.deInduceList = res.data?.list || [];
      });
    },
    async getAgentDimensionsFun() {
      const params = {
        agentId: this.usedAgent.id,
      };
      const res = await getAgentDimensions(params);
      this.topicInfo.dimensionList = res.data?.list || [];
      const data = {
        dimensionCodes: this.topicInfo.dimensionList.map((item) => item.dimensionCode),
      };
      // 获取维度全集的枚举值
      const dimensionEnums = await this.getAgentDimensionsEnumsFun(data);
      // 处理维度全集的枚举值，与recommendDimensions处理方式一致
      this.topicInfo.dimensionAndEnumList = {
        dimensions: this.topicInfo.dimensionList.map((item) => ({
          dimensionCode: item.dimensionCode,
          dimensionName: item.displayName,
          type: item.originDataType,
        })),
        dimensionEnums: dimensionEnums,
        options: this.processRecommendDimensionsOptions(
          this.topicInfo.dimensionList.map((item) => ({
            dimensionCode: item.dimensionCode,
            dimensionName: item.displayName,
            originDataType: item.originDataType, //"VARCHAR"
            dimensionType: item.dimensionType, //组合维度类型 COMBO 不补充"各..."选项
            // name: item.name,
          })),
          this.topicInfo.recommendDimensions.dimensions,
          dimensionEnums,
          true,
        ),
      };
      console.log('this.topicInfo.dimensionList', this.topicInfo.dimensionList);
      console.log('this.topicInfo.dimensionAndEnumList', this.topicInfo.dimensionAndEnumList);
    },

    getRecommendQuestionsFun() {
      const params = {
        pageSize: 1000,
        agentId: this.usedAgent.id,
        isDefault: 1,
      };
      getRecommendQuestions(params).then((res: any) => {
        const records = res.data?.records || [];
        // 按 purpose 字段分组存储
        const grouped: Record<string, any[]> = {};
        records.forEach((item: any) => {
          const key = item.purpose || 'default';
          if (!grouped[key]) grouped[key] = [];
          grouped[key].push(item);
        });
        // 每组内部反转（保持原有逻辑：最老在前面）
        Object.keys(grouped).forEach((key) => {
          grouped[key].reverse();
        });
        this.topicInfo.recommendQuestions = grouped;
      });
    },
    getAnalyseListFun() {
      const data = {
        pageSize: 1000,
        pageNum: 1,
        status: 'publish',
      };
      getAnalyseList(data).then((res) => {
        this.analyseList = res.data || [];
        this.analyseList.metricList = processMetricsList(this.analyseList.list);
        console.log('getAnalyseList', res.data);
        console.log('this.analyseList.metricList', this.analyseList.metricList);
      });
    },
    //快捷取数推荐指标维度和推荐指标
    async getRecommendFun() {
      const params = {
        agentId: this.usedAgent.id,
      };
      const res = await getRecommend(params);
      this.topicInfo.recommendMetrics =
        res.data?.metrics?.map((item) => ({
          value: item.metricCode,
          label: item.metricName,
        })) || []; //快捷取数推荐指标
      this.topicInfo.recommendDimensions.dimensions = res.data?.dimensions || []; //快捷取数推荐指标维度
      let data = {
        dimensionCodes: this.topicInfo.recommendDimensions.dimensions.map((item) => item.dimensionCode),
      };
      this.topicInfo.recommendDimensions.dimensionEnums = await this.getAgentDimensionsEnumsFun(data);
      this.topicInfo.recommendDimensions.options = this.processRecommendDimensionsOptions(
        this.topicInfo.recommendDimensions.dimensions,
        [],
        this.topicInfo.recommendDimensions.dimensionEnums,
      );
      console.log('this.topicInfo.recommendDimensions', this.topicInfo.recommendDimensions);
    },
    //根据维度code获取关联指标
    async getAgentMetricsByDimensionCodes(dimensionCodes: string[]) {
      if (!dimensionCodes.length) return [];
      const params = {
        agentId: this.usedAgent.id,
        isFilter: true,
        dimensionCodes: dimensionCodes.join(','),
      };
      const res = await getAgentMetrics(params);
      const associationInduces = res.data?.list || [];
      return associationInduces;
    },
    //根据指标codes获取关联维度
    async getAgentDimensionsByMetricCodes(metricCodes: string[]) {
      if (!metricCodes.length) return [];
      const params = {
        agentId: this.usedAgent.id,
        isFilter: true,
        metricCodes: metricCodes.join(','),
        intersection: true,
      };
      const res = await getAgentDimensions(params);
      const associationDimensions = res.data?.list || [];
      return associationDimensions;
    },
    //根据维度codes获取维度枚举值
    async getAgentDimensionsEnumsFun(data: Object) {
      const res = await getAgentDimensionsEnums(data);
      return res.data || {};
    },
    /**
     * 按单条维度补查维值（兜底逻辑）：
     * 接口 /chat-bi/es/dimension/search 批量查询时累计上限 10000 条，
     * 超出维度的维值会缺失。用户点击某个具体维度时，按单条 code 重新查询，
     * 用更完整的维值覆盖式刷新所有持有该维度维值的对象。
     *
     * 不阻塞调用方：失败 / 返回空时保留旧数据，仅做 toast 提示。
     * 同一维度在本次智能体会话内只补查一次（命中 refetchedDimensionCodes 跳过）。
     */
    async refetchDimensionEnumsByCode(dimensionCode: string) {
      if (!dimensionCode) return;
      if (this.refetchedDimensionCodes.includes(dimensionCode)) return;
      let rawEnumList: any[] | null = null;
      let requestFailed = false;
      try {
        const enumMap = await this.getAgentDimensionsEnumsFun({ dimensionCodes: [dimensionCode] });
        rawEnumList = enumMap?.[dimensionCode] || null;
      } catch {
        requestFailed = true;
      }
      if (requestFailed) {
        (window as any)?.$message?.warning('维值加载失败，请稍后重试');
        return;
      }
      if (!rawEnumList || !rawEnumList.length) {
        // 接口成功但无维值：info 提示，保留旧数据，不写入缓存以便下次重试
        (window as any)?.$message?.info('该维度暂无维值');
        return;
      }
      this.applyDimensionEnumsToTopicInfo(dimensionCode, rawEnumList);
      this.refetchedDimensionCodes = [...this.refetchedDimensionCodes, dimensionCode];
    },
    /**
     * 把单条维度的维值列表同步写入 topicInfo 中所有持有该维度维值的对象，
     * 并按 dimensionCode 重算对应 options[].enum（消费方读的是 options[].enum，
     * 不重算则补查结果不会反映到 UI）。
     */
    applyDimensionEnumsToTopicInfo(dimensionCode: string, rawEnumList: any[]) {
      const holders = [
        { target: this.topicInfo.recommendDimensions, isPredict: false },
        { target: this.topicInfo.dimensionAndEnumList, isPredict: false },
        { target: this.topicInfo.recommendPredictionDimensions, isPredict: true },
        { target: this.topicInfo.predictDimensionAndEnumList, isPredict: true },
      ];
      holders.forEach(({ target, isPredict }) => {
        if (!target || typeof target !== 'object') return;
        // 同步 dimensionEnums map
        if (target.dimensionEnums && typeof target.dimensionEnums === 'object') {
          target.dimensionEnums[dimensionCode] = rawEnumList;
        }
        // 重算 options[i].enum
        if (Array.isArray(target.options)) {
          const option = target.options.find((o: any) => o?.value === dimensionCode);
          if (option) {
            const dimItem = {
              dimensionName: option.label,
              dimensionType: option.dimensionType,
            };
            option.enum = buildDimensionEnumList(dimItem, rawEnumList, isPredict);
          }
        }
      });
    },
    //快捷分析，推荐归因指标查询
    async getRecommendAnalyseFun() {
      const params = {
        agentId: this.usedAgent.id,
      };
      //LangGraphMode下推荐指标和取数一致
      const res = isLangGraphMode ? await getRecommend(params) : await getRecommendAnalyse(params);
      console.log('快捷分析，推荐归因指标查询', res.data?.metrics);
      this.topicInfo.recommendAnalyseMetrics =
        res.data?.metrics?.map((item) => ({
          value: item.metricCode,
          label: item.metricName,
        })) || []; //快捷分析取数推荐指标
    },
    //快捷预测，获取全量预测指标（快捷预测入口不展示时跳过）
    getPredictInduceListFun() {
      if (!isQuickPredictVisible()) return;
      const params = {
        agentId: this.usedAgent.id,
      };
      getPredictionMetrics(params).then((res: any) => {
        this.topicInfo.classifyPredictInduceList = this.groupMetricsBySubject(res.data?.list); //快捷预测归因指标全集
        console.log('this.topicInfo.classifyPredictInduceList', this.topicInfo.classifyPredictInduceList);
      });
    },
    //快捷预测，根据维度code获取关联指标
    async getPredictInduceListByCodeFun(dimensionCodes: string[]) {
      const params = {
        dimensionCodes: dimensionCodes.join(','),
        agentId: this.usedAgent.id,
      };
      const res = await getPredictionMetrics(params);
      console.log('快捷预测，根据维度code获取关联指标', res);
      return res.data?.list || [];
    },
    //快捷预测，根据指标code获取关联维度
    async getPredictDimensionListByCodeFun(metricCodes: string[]) {
      const params = {
        metricCode: metricCodes.join(','),
        agentId: this.usedAgent.id,
      };
      const res = await getPredictionDimensions(params);
      console.log('快捷预测，根据指标code获取关联维度', res);
      return res.data?.list || [];
    },
    //快捷预测，获取全量预测维度（快捷预测入口不展示时跳过）
    async getPredictDimensionListFun() {
      if (!isQuickPredictVisible()) return;
      const params = {
        agentId: this.usedAgent.id,
      };
      const res = await getPredictionDimensions(params);
      const predictDimensionList = res.data?.list || [];
      const data = {
        dimensionCodes: predictDimensionList.map((item) => item.dimensionCode),
      };
      // 获取维度全集的枚举值
      const dimensionEnums = await this.getAgentDimensionsEnumsFun(data);
      this.topicInfo.predictDimensionAndEnumList = {
        dimensions: predictDimensionList.map((item) => ({
          dimensionCode: item.dimensionCode,
          dimensionName: item.displayName,
          type: item.originDataType,
        })),
        dimensionEnums: dimensionEnums,
        options: this.processRecommendDimensionsOptions(
          predictDimensionList.map((item) => ({
            dimensionCode: item.dimensionCode,
            dimensionName: item.displayName,
            originDataType: item.originDataType, //"VARCHAR"
            name: item.name,
          })),
          this.topicInfo.recommendPredictionDimensions.dimensions, //这里要改成推荐的预测维度
          dimensionEnums,
          true,
          true,
        ),
      };
      console.log('this.topicInfo.predictDimensionAndEnumList', this.topicInfo.predictDimensionAndEnumList);
    },
    //快捷预测推荐指标维度和推荐指标（快捷预测入口不展示时跳过）
    async getRecommendPredictionFun() {
      if (!isQuickPredictVisible()) return;
      const params = {
        agentId: this.usedAgent.id,
      };
      const res = await getRecommendPredictionMetrics(params);
      this.topicInfo.recommendPredictionMetrics =
        res.data?.metrics?.map((item) => ({
          value: item.metricCode,
          label: item.metricName,
        })) || []; //快捷预测推荐指标
      this.topicInfo.recommendPredictionDimensions.dimensions = res.data?.dimensions || []; //快捷预测推荐指标维度
      let data = {
        dimensionCodes: this.topicInfo.recommendPredictionDimensions.dimensions.map((item) => item.dimensionCode),
      };
      this.topicInfo.recommendPredictionDimensions.dimensionEnums = await this.getAgentDimensionsEnumsFun(data);
      this.topicInfo.recommendPredictionDimensions.options = this.processRecommendDimensionsOptions(
        this.topicInfo.recommendPredictionDimensions.dimensions,
        [],
        this.topicInfo.recommendPredictionDimensions.dimensionEnums,
        false,
        true,
      );
      console.log('this.topicInfo.recommendPredictionMetrics', this.topicInfo.recommendPredictionMetrics);
      console.log('this.topicInfo.recommendPredictionDimensions', this.topicInfo.recommendPredictionDimensions);
    },
    //快捷预测，获取一级影响因素（快捷预测入口不展示时跳过）
    getPredictFirInfluenceFactorListFun() {
      if (!isQuickPredictVisible()) return;
      getPredictFirInfluenceFactorList().then((res: any) => {
        console.log('getPredictFirInfluenceFactorList', res.data?.list);
        this.topicInfo.predictFactorList =
          res.data?.list.map((item) => ({
            label: item.name,
            value: item.id,
          })) || [];
        console.log('this.topicInfo.predictFactorList', this.topicInfo.predictFactorList);
      });
    },
    //快捷预测，获取一级影响因素的枚举值
    async getPredictInfluenceFactorEnumsFun(id: string) {
      const res = await getPredictInfluenceFactorEnums(id);
      return res;
    },
    // 处理推荐维度选项
    processRecommendDimensionsOptions(
      dimensions: Object[],
      recommendDimensions: Object[],
      dimensionEnums: Record<string, any[]>,
      isFullSet = false,
      isPredict = false,
    ) {
      const result = dimensions.map((item) => {
        let isRecommended = false;
        if (isFullSet) {
          // 全集处理中，检查推荐维度中是否包含该维度
          isRecommended = recommendDimensions.some(
            (recommendedItem) => recommendedItem.dimensionCode === item.dimensionCode,
          );
        }
        return {
          label: item.dimensionName,
          value: item.dimensionCode,
          type: item.originDataType,
          dimensionType: item.dimensionType, //保留原始 dimensionType，便于单条补查重算 enum 时与初始化一致
          disabled: isFullSet && isRecommended, // 全集中的维度如果在推荐中存在，则禁用
          enName: item.name || null,
          enum: buildDimensionEnumList(item, dimensionEnums[item.dimensionCode] || [], isPredict),
        };
      });
      return result;
    },
    recordState() {
      // setLocalState(this.$state);
    },
    // 【快捷报告】获取报告技能（依赖 agentId，快捷报告不可见时跳过）
    async getReportSkillsFun() {
      const qiankunStore = useQiankunStore();
      if (!qiankunStore.state.entryList?.quickReport?.visible) return;
      const agentId = this.usedAgent?.id;
      if (!agentId) return;
      const data = { agentId };
      const res = await getReportSkills(data);
      this.topicInfo.reportSkills = res.data || [];
    },
    /**
     * 从 dimensionList 中根据 displayName 查找 dimensionCode 和 originDataType
     * @param dimensionName 维度显示名称（对应 filters 中的 alias）
     * @param dimensionList 维度列表
     * @returns dimensionCode 和 originDataType，或 null（未找到时）
     */
    findDimensionInfo(dimensionName: string): { dimensionCode: string; originDataType: string } | null {
      const found = this.topicInfo.dimensionList.find((dim: any) => dim.displayName === dimensionName);
      if (!found) return null;
      return { dimensionCode: found.dimensionCode, originDataType: found.originDataType };
    },
    /**
     * 从 classifyinduceList 中根据 metricName 查找 metricCode
     * @param metricName 指标名称
     * @param classifyinduceList 分类指标列表
     * @returns metricCode 或 null（未找到时）
     */
    findMetricCode(metricName: string): string | null {
      for (const group of this.topicInfo.classifyinduceList) {
        const found = group.options?.find((opt: any) => opt.label === metricName);
        if (found) return found.value;
      }
      return null;
    },
    /**
     * 输入联想（输入框模糊匹配）：agentId 取当前使用中的智能体
     * @param question 用户输入的关键词
     * @returns 匹配结果列表（接口异常时返回空数组）
     */
    async fetchFuzzyMatchFun(question: string): Promise<FuzzyMatchItem[]> {
      try {
        const res = await questionSuggest({ question, agentId: this.usedAgent?.id ?? 112 });
        return mapSuggestCandidates(res?.data?.candidates || []);
      } catch (error) {
        console.error('[fuzzyMatch] 输入联想请求失败:', error);
        return [];
      }
    },
  },
});
