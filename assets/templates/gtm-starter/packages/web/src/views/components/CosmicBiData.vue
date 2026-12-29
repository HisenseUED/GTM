<script lang="ts" setup>
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue';
import { NSkeleton } from 'naive-ui';
import type { ExplainPayload } from '@chatbi/shared/composables/useDataResolve';
import { useTableExport } from './composables/useTableExport';
import Table from './charts/Table.vue';
import BaseModal from '@/components/common/modals/BaseModal.vue';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.css'; // 可以选择其他样式
import sql from 'highlight.js/lib/languages/sql';
import Card from './charts/Card.vue';
import Chart from './charts/ChartNew.vue';
import DataFrom from './dataFrom/DataFrom.vue';
import FilterDisplay from './FilterDisplay.vue';
import MetricSelector from './MetricSelector.vue';
import CosmicBiTabs from './chartTab/CosmicBiTabs.vue';
import { isLangGraphMode } from '@chatbi/shared/constants/config';

import { formatNumberString, str2Json, getAttributionType } from '@chatbi/shared/utils/dataResolve/dataUtil';
import { formatdataTofixed, isChart, chartShowCheck, pieShowCheck } from '@chatbi/shared/utils/dataResolve/chartUtil';
import { useChat } from '@/views/chat/hooks/useChat';
import { useTopicStore, useQiankunStore, useChatStore } from '@chatbi/shared/store';
import SqlCodeEditor from '@/components/common/SqlCodeEditor/SqlCodeEditor.vue';
import { CHART_TYPE, QUICK_TYPE_TO_PURPOSE, QUICK_OPTION_TYPES } from '@chatbi/shared/constants/enum';
import { t } from '@chatbi/shared/locales';
import EditChartModal from './EditChartModal.vue';

// 角色标识常量
const ROLE_DIMENSION = 'dimension';
const ROLE_MEASURE = 'measure';

// 筛选器名称常量

const props = defineProps({
  data: {
    type: String,
    required: true,
  },
  uuid: {
    type: String,
    required: true,
  },
  chatIndex: {
    type: Number,
    required: true,
  },
  contentType: {
    type: String,
    required: false,
  },

  analyseDisabled: {
    type: Boolean,
    required: false,
  },
  analyseDisableds: {
    type: Array,
    required: false,
  },
  cosmicIndex: {
    type: Number,
    required: false,
  },
  chatRequestId: {
    type: String,
    required: false,
  },
  lastRequestId: {
    type: String,
    required: false,
  },
  displayType: {
    type: String,
    required: false,
  },
  operateOptions: {
    type: Array,
    required: false,
  },
  draggable: {
    type: Boolean,
    default: false,
  },
  dragIndex: {
    type: Number,
    default: 0,
  },
  moreOptionsDisabled: {
    type: Boolean,
    default: false,
  },
  showSql: {
    type: Boolean,
    default: true,
  },
  showAnalyse: {
    type: Boolean,
    default: true,
  },
  showExplainIcon: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits([
  'update-analyse',
  'showMore',
  'showFeedBack',
  'drag-start',
  'drag-end',
  'drag-over',
  'drop',
  'copy',
  'delete',
  'update-answer',
  'edit',
]);
const codeElement = ref<HTMLElement>();
const { getReplying, updateReplying } = useChat();

// 拖拽状态
const isDragging = ref(false);
const cosmicBiDataRef = ref<HTMLElement | null>(null);

// 拖拽相关处理函数
const handleDragStart = (e: DragEvent) => {
  if (!props.draggable) return;
  isDragging.value = true;
  e.dataTransfer!.effectAllowed = 'move';
  e.dataTransfer!.setData('text/plain', String(props.dragIndex));
  // 设置整个组件作为拖拽图像，并计算鼠标相对于组件的偏移量
  if (cosmicBiDataRef.value) {
    const rect = cosmicBiDataRef.value.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    e.dataTransfer!.setDragImage(cosmicBiDataRef.value, offsetX, offsetY);
  }
  emit('drag-start', props.dragIndex);
};

const handleDragEnd = () => {
  isDragging.value = false;
  emit('drag-end');
};

const handleDragOver = (e: DragEvent) => {
  if (!props.draggable) return;
  e.preventDefault();
  e.dataTransfer!.dropEffect = 'move';
  emit('drag-over', props.dragIndex);
};

const handleDrop = (e: DragEvent) => {
  if (!props.draggable) return;
  e.preventDefault();
  const fromIndex = Number(e.dataTransfer!.getData('text/plain'));
  emit('drop', { fromIndex, toIndex: props.dragIndex });
};

onMounted(() => {
  // 注册SQL语言
  hljs.registerLanguage('sql', sql);

  // 高亮代码
  if (codeElement.value) hljs.highlightElement(codeElement.value);
});

const type = ref<string>('');
const chartShowFlag = ref<boolean>(true);
const pieShowFlag = ref<boolean>(true);
const chartData = ref<any>();
const { exportToExcel } = useTableExport(() => chartData.value);
const formattedData = computed(() => {
  return str2Json(props.data);
});
// const formattedData =ref(testData)
console.log('formattedData', formattedData.value);
const dimensions = computed(() => {
  return formattedData.value?.fields?.filter((item: any) => item.role === ROLE_DIMENSION);
});
const measures = computed(() => {
  return formattedData.value?.fields?.filter((item: any) => item.role === ROLE_MEASURE);
});

if (measures.value) {
  if (typeof formattedData.value == 'object') {
    formattedData.value.formatNumRows = JSON.parse(JSON.stringify(formattedData.value.rows));
    formattedData.value.formatRows = JSON.parse(JSON.stringify(formattedData.value.rows));
    formattedData.value.formattedFields = formattedData.value.fields;
    const rowsLen = formattedData.value.rows?.length;
    formattedData.value.fields.forEach((field, fieldIndex) => {
      if (field.role === ROLE_MEASURE) {
        formattedData.value.rows.forEach((row, rowIndex) => {
          let prefix: string = field.format?.prefix || ''; //先初始化为原始前后缀,如果原始没有前后缀，则为空
          let suffix: string = field.format?.suffix || '';
          let prefix_list = field.format?.prefix_list;
          let suffix_list = field.format?.suffix_list;
          if (prefix_list && prefix_list.length === rowsLen) {
            //再根据prefix_list进行修改
            prefix = prefix_list[rowIndex];
          }
          if (suffix_list && suffix_list.length === rowsLen) {
            suffix = suffix_list[rowIndex];
          }
          const [numStr] = formatNumberString(`${row[fieldIndex]}`, field.format, prefix, suffix);
          formattedData.value.formatRows[rowIndex][fieldIndex] = numStr || '--'; // 表格都展示
        });
      }
    });
    const { formattedData: formattedDataTofixed, formattedFields: formattedFieldsTofixed } = formatdataTofixed(
      formattedData.value.fields,
      formattedData.value.rows,
    );
    formattedData.value.formatNumRows = formattedDataTofixed;
    formattedData.value.formattedFields = formattedFieldsTofixed;
    formattedData.value.formatRows = formattedData.value.formatRows.filter((row) => {
      // 统计当前行中 null 和'' 的数量
      const nullAndEmptyCount = row.filter((item) => item === '--' || item === '').length;
      // 如果 null 和'' 的数量不等于当前行的长度，则保留该项
      return nullAndEmptyCount !== row.length;
    });
    formattedData.value.formatNumRows = formattedData.value.formatNumRows.filter((row) => {
      const nullAndEmptyCount = row.filter((item) => item === null || item === '').length;
      return nullAndEmptyCount !== row.length;
    });
    chartData.value = formattedData.value;
    if (formattedData.value?.chartType === CHART_TYPE.TOP) {
      type.value = CHART_TYPE.H_BAR; //类型是top,展示横向柱图
    } else {
      if (formattedData.value?.chartType === CHART_TYPE.TOP) {
        type.value = CHART_TYPE.TABLE; //类型是top1的,都展示表格
      } else {
        type.value = formattedData.value?.chartType;
      }
    }
  }
  const flag = chartShowCheck(formattedData.value, dimensions.value, measures.value); //判断数据能否展示/切换为图表
  console.log('chartShowCheck', flag, type.value);
  chartShowFlag.value = flag as boolean;
  pieShowFlag.value = pieShowCheck(formattedData.value.fields, formattedData.value.rows);
  //如果是图表类型，但是数据不能展示/切换为图表，则展示表格
  if (isChart(type.value) && !chartShowFlag.value) {
    type.value = CHART_TYPE.TABLE;
  }
  //如果是饼图，但是数据不能展示/切换为饼图，则展示表格
  if (type.value == CHART_TYPE.PIE && !pieShowFlag.value) {
    type.value = CHART_TYPE.TABLE;
  }
}
function changeType(ty: string) {
  console.log('changeType', ty);
  type.value = ty;
}
const showPopup = ref(false);
function hadleSQlClick() {
  console.log('showPopup');
  showPopup.value = true;
}
const hadleAnalyseClick = () => {
  if (!getReplying(props.uuid)) {
    console.log('data====', formattedData.value);
    const params = {
      formattedData: formattedData,
      lastRequestId: props.lastRequestId,
    };
    emit('update-analyse', 'analyse', params);
  }
};

function getFilters(filters: any) {
  // 从 filters 中仅提取维度筛选（排除指标）
  if (!filters || !Array.isArray(filters)) {
    return [];
  }
  return filters.filter(
    (filter: any) => filter.role === ROLE_DIMENSION && filter.values && Array.isArray(filter.values) && filter.values.length > 0,
  );
}

const showSourcePopup = ref(false);
const showEditModal = ref(false);
const topicStore = useTopicStore();
const qiankunStore = useQiankunStore();
const chatStore = useChatStore();

/** 单指标口径弹窗阶段 */
const EXPLAIN_PHASE = {
  CLOSED: 'closed',
  LOADING: 'loading',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const;
type ExplainPhase = (typeof EXPLAIN_PHASE)[keyof typeof EXPLAIN_PHASE];
const explainVisible = ref(false);
const explainTitle = ref('');
const explainText = ref('');
const explainPhase = ref<ExplainPhase>(EXPLAIN_PHASE.CLOSED);
let explainRequestSequence = 0;
let explainDisposed = false;
let pendingExplainContext: readonly unknown[] | undefined;

const getExplainContext = (): readonly unknown[] => [
  topicStore.usedAgent?.id,
  qiankunStore.state.workspaceId,
  qiankunStore.state.wsProjectId,
  chatStore.active,
  props.uuid,
  props.chatIndex,
  props.chatRequestId,
  props.lastRequestId,
];
const matchesExplainContext = (snapshot: readonly unknown[]): boolean => {
  const current = getExplainContext();
  return snapshot.length === current.length && snapshot.every((value, index) => Object.is(value, current[index]));
};
const invalidateExplain = () => {
  explainRequestSequence += 1;
  pendingExplainContext = undefined;
};
const closeExplain = () => {
  invalidateExplain();
  explainVisible.value = false;
};
// 离场期间保留正文，快速重开后不清理新口径。
const clearExplain = () => {
  if (explainVisible.value) {
    return;
  }
  explainTitle.value = '';
  explainText.value = '';
  explainPhase.value = EXPLAIN_PHASE.CLOSED;
};
const showExplainModal = computed({
  get: () => explainVisible.value,
  set: (value: boolean) => {
    if (!value) {
      closeExplain();
    }
  },
});

const handleShowExplain = async ({ title, content }: ExplainPayload): Promise<void> => {
  if (explainDisposed) {
    return;
  }
  // 必须先去重再执行加载函数，避免同项点击已经发出多余请求。
  if (
    typeof content === 'function' &&
    explainPhase.value === EXPLAIN_PHASE.LOADING &&
    explainTitle.value === title &&
    pendingExplainContext &&
    matchesExplainContext(pendingExplainContext)
  ) {
    return;
  }
  invalidateExplain();
  explainTitle.value = title;
  explainText.value = '';
  explainVisible.value = true;
  if (typeof content === 'string') {
    explainText.value = content;
    explainPhase.value = EXPLAIN_PHASE.SUCCESS;
    return;
  }
  const sequence = explainRequestSequence;
  const snapshot = getExplainContext();
  pendingExplainContext = snapshot;
  explainPhase.value = EXPLAIN_PHASE.LOADING;
  const isCurrent = () => !explainDisposed && sequence === explainRequestSequence && matchesExplainContext(snapshot);
  try {
    const caliber = await content();
    if (isCurrent()) {
      explainText.value = caliber;
      explainPhase.value = EXPLAIN_PHASE.SUCCESS;
    }
  } catch {
    if (isCurrent()) {
      explainPhase.value = EXPLAIN_PHASE.FAILED;
    }
  } finally {
    if (isCurrent()) {
      pendingExplainContext = undefined;
    }
  }
};

watch(getExplainContext, () => {
  if (explainVisible.value) {
    closeExplain();
  }
}, { flush: 'sync' });
onScopeDispose(() => {
  explainDisposed = true;
  closeExplain();
  clearExplain();
});

const handleDownloadClick = () => {
  const title = formattedData.value?.raw?.title || '数据导出';
  exportToExcel(title);
};
const handleOptionClick = (item: string) => {
  if (item == 'explain') {
    emit('showMore', 1);
  }
  if (item == 'source') {
    showSourcePopup.value = true;
  }
  if (item == 'feedback') {
    emit('showFeedBack');
  }
  if (item == 'edit') {
    emit('edit');
  }
  if (item == 'copy') {
    emit('copy');
  }
  if (item == 'delete') {
    emit('delete', props.chatIndex);
  }
};

// 处理编辑确认
const handleEditConfirm = (data: { indicators: any[]; dimensions: any[] }) => {
  console.log('编辑确认数据:', data);
};

// 处理派生指标选择器变化（选择后逻辑待实施）
const onMetricSelect = (metrics: { id: string; templateName: string; cnSuffix: string; deriveMethod: string }[]) => {
  console.log('MetricSelector changed:', metrics);
};
// 派生指标下拉关闭+有选中值时触发重新查询
const onUpdateAnswer = (metrics: string[]) => {
  console.log('cosmic update-answer', props.chatRequestId);
  emit('update-answer', props.uuid, props.chatRequestId, { selectedExtendedMetrics: metrics });
};
//归因入口展示判断
const analyseMetrics = topicStore.analyseList?.list || [];
const getAnlyseShow = () => {
  //LangGraph模式下不展示归因入口
  if (isLangGraphMode) {
    return false;
  } else {
    if(!props.showAnalyse){
      return false;
    }
    //获取指标的归因类型，获取不到不展示
    const resonType = getAttributionType(formattedData.value.metricCode, analyseMetrics);
    return resonType !== null;
  }
};
const getMoreOptions = (displayType: string) => {
  return props.operateOptions ||  [
    { label: t('data.explain'), key: 'explain' },
    { label: t('data.dataSource'), key: 'source' },
    { label: t('data.feedback'), key: 'feedback' },
  ];
};
</script>

<template>
  <div
    ref="cosmicBiDataRef"
    class="cosmic-bi-data"
    :class="{ 'cosmic-bi-draggable': draggable, 'cosmic-bi-dragging': isDragging }"
    @dragover="handleDragOver"
    @drop="handleDrop"
  >
    <div
      class="cosmic-header"
      :class="{ 'cosmic-header-draggable': draggable }"
      :draggable="draggable"
      @dragstart="handleDragStart"
      @dragend="handleDragEnd"
    >
      <!-- 改写后的问题 -->
      <div class="question">
        {{ formattedData.raw?.title }}
      </div>
      <CosmicBiTabs
        :type="type"
        :has-rows="formattedData.rows.length > 0"
        :has-sql="showSql && !!chartData.sql"
        :show-analyse="getAnlyseShow()"
        :show-sql="showSql"
        :show-download="true"
        :more-options="getMoreOptions(displayType)"
        :more-options-disabled="moreOptionsDisabled"
        :chart-show-flag="chartShowFlag"
        :pie-show-flag="pieShowFlag"
        :dimensions-length="dimensions.length"
        :rows-length="formattedData.rows.length"
        @type-change="changeType"
        @sql-click="hadleSQlClick"
        @analyse-click="hadleAnalyseClick"
        @option-click="handleOptionClick"
        @download-click="handleDownloadClick"
      />
    </div>
    <!-- 筛选条件选择器 + 派生指标选择器（仅快捷取数时展示） -->
    <div v-if="formattedData.filters?.length" class="choices-show">
      <FilterDisplay :filters="getFilters(formattedData.filters)" />
      <MetricSelector v-if="contentType === QUICK_TYPE_TO_PURPOSE[QUICK_OPTION_TYPES.QUICK_ASK]" @metric-change="onMetricSelect" @update-answer="onUpdateAnswer" />
    </div>
    <!-- 无筛选条件时仅快捷取数展示派生指标选择器 -->
    <div v-else-if="contentType === QUICK_TYPE_TO_PURPOSE[QUICK_OPTION_TYPES.QUICK_ASK]" class="choices-show">
      <MetricSelector @metric-change="onMetricSelect" @update-answer="onUpdateAnswer" />
    </div>
    <div v-if="formattedData.rows.length">
      <Card v-if="type === CHART_TYPE.CARD" :data="chartData" :show-explain-icon="showExplainIcon" @show-explain="handleShowExplain" />
      <Table v-if="type === CHART_TYPE.TABLE" :data="chartData" :show-explain-icon="showExplainIcon" @explain="handleShowExplain" />
      <Chart
        v-if="[CHART_TYPE.BAR, CHART_TYPE.LINE, CHART_TYPE.H_BAR, CHART_TYPE.PIE].includes(type)"
        :data="chartData"
        :chart-type="type"
      />
    </div>
    <div v-if="displayType !== 'operate'" class="modal-container">
      <BaseModal
        v-model:visible="showPopup"
        title="SQL详情"
        width="960px"
        :show-cancel="false"
        confirm-text="确定"
        @confirm="showPopup = false"
      >
        <div>
          <SqlCodeEditor :original-sql="chartData.sql[0].content" />
        </div>
      </BaseModal>
      <BaseModal
        v-model:visible="showSourcePopup"
        :title="t('data.dataSource')"
        width="600px"
        :show-cancel="false"
        :confirm-text="t('data.gotIt')"
        @confirm="showSourcePopup = false"
      >
        <div>
          <DataFrom />
        </div>
      </BaseModal>
    </div>
    <!-- 数据解释弹窗 - 支持所有模式 -->
    <BaseModal
      v-model:visible="showExplainModal"
      :title="explainTitle"
      width="600px"
      :show-cancel="false"
      :confirm-text="t('data.gotIt')"
      @confirm="closeExplain"
      @cancel="closeExplain"
      @after-leave="clearExplain"
    >
      <NSkeleton v-if="explainPhase === EXPLAIN_PHASE.LOADING" :repeat="2" text style="border-radius: 4px;" />
      <div v-else class="explain-content">
        {{ explainPhase === EXPLAIN_PHASE.FAILED ? t('chat.metricCaliber.failed') : (explainText || t('chat.metricCaliber.empty')) }}
      </div>
    </BaseModal>
    <!-- 修改图表设置模态框 -->
    <EditChartModal v-model:visible="showEditModal" :chart-data="chartData" @confirm="handleEditConfirm" />
  </div>
</template>
<style scoped lang="less">
.cosmic-bi-data {
  border-radius: @space-s;
  width: 100%;
  background-color: @white;
  padding: @space-m;
  display: flex;
  flex-direction: column;
  gap: 16px;
  // box-shadow: @box-shadow;

  &.cosmic-bi-draggable {
    cursor: default;
  }

  &.cosmic-bi-dragging {
    opacity: 0.5;
    border: 2px solid @hisense-green;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
}
.cosmic-header-draggable {
  cursor: grab;
  &:active {
    cursor: grabbing;
  }
}
.cosmic-header {
  .flex-auto(row,space-between,center);
  height: 25px;
}
.question {
  .text-font(18px,#000000,normal,500,left);
  max-width: 600px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.choices-show {
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
