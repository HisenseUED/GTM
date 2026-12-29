<template>
  <div :class="$style.tableContainer">
    <div :class="$style.tableWrap">
      <vxe-table
        ref="vxeTableRef"
        :data="pagedData"
        show-overflow="tooltip"
        show-header-overflow="tooltip"
        border="none"
        :max-height="400"
        :sort-config="sortConfig"
				:row-config="{ isHover: false }"
      >
        <vxe-column
          v-for="col in vxeColumns"
          :key="col.field"
          :field="col.field"
          :min-width="col.minWidth"
          :resizable="col.resizable"
          :sortable="col.sortable"
          :sort-type="col.sortType"
          :sort-method="col.sortMethod"
          :align="col.role === 'measure' ? 'right' : 'left'"
          header-align="center"
        >
          <template #header>
            <div :class="$style.headerCell">
              <!-- 搜索图标（仅非指标列，在文本前面） -->
              <NPopover
                v-if="col.role !== 'measure' && tableData.length > 0"
                trigger="click"
                placement="bottom-start"
                :show-arrow="false"
                :show="panelVisible[col.field]"
                content-style="padding:0"
                @update:show="(v) => { panelVisible[col.field] = v }"
              >
                <template #trigger>
                  <SvgImg
                    name="ico-search"
                    :size="16"
                    :class="$style.searchIcon"
                    :style="{ color: isFiltered(col.field) ? '#00AAA6' : '#C2C6CD' }"
                    @click.stop
                  />
                </template>
                <ColumnSearchPanel
                  :field="col.field"
                  :candidates="getSearchCandidates(col.field)"
                  :current-filter="filters[col.field] || ''"
                  @apply="(kw) => { setFilter(col.field, kw); panelVisible[col.field] = false }"
                  @clear="() => { clearFilter(col.field); panelVisible[col.field] = false }"
                />
              </NPopover>
              <!-- 表头标题 -->
              <span :class="$style.headerTitle">{{ col.title }}</span>
              <!-- 口径解释图标（所有列，在文本后面） -->
              <img
                v-if="showExplainIcon"
                :src="icoAsk"
                alt="帮助"
                :class="$style.explainIcon"
                @click.stop="iconClick(col)"
              />
            </div>
          </template>
        </vxe-column>
      </vxe-table>
      <CustomPager
        :current-page="pagerConfig.currentPage"
        :page-size="pagerConfig.pageSize"
        :total="filteredTableData.length"
        @update:current-page="handlePageChange"
        @update:page-size="handlePageSizeChange"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, reactive, nextTick, watch } from 'vue';
import { NPopover } from 'naive-ui';
import { getExplain, type ExplainPayload } from '@chatbi/shared/composables/useDataResolve';
import { adjustDatePosition, buildBaseUnitMap, getHeaderMinWidth, parseFormattedNumber, stripBaseUnit } from '@chatbi/shared/utils/dataResolve/dataUtil';
import type { Field } from '@chatbi/shared/utils/dataResolve/chartUtil';
import icoAsk from '@chatbi/shared/icons/chatIcons/ico-ask.svg';
import ColumnSearchPanel from '../ColumnSearchPanel.vue';
import CustomPager from '../CustomPager.vue';
import { useColumnFilter } from '../composables/useColumnFilter';

/** 表头列宽补偿：vxe-cell 左右内边距（global.less 覆盖 --vxe-ui-table-cell-padding-default: 14px 16px） */
const CELL_PADDING_COMPENSATION = 32;
/** 表头单个图标占位（16px 图标 + 4px 间距，搜索/口径解释图标） */
const ICON_COMPENSATION = 20;
/** vxe-table 排序图标区域占位（sortable 列标题后追加） */
const SORT_ICON_COMPENSATION = 24;
/** 列宽安全余量（兑底字体测量偏差，避免表头出现省略号） */
const WIDTH_SAFETY_MARGIN = 12;

interface FormattedData {
  fields: Field[];
  formatRows: string[][];
}

interface RowData {
  [key: string]: string;
}

interface VxeColumnConfig {
  field: string;
  title: string;
  minWidth: number;
  resizable: boolean;
  sortable: boolean;
  sortType: 'number' | 'string' | undefined;
  sortMethod: ((params: { $rowIndex: number; $columnIndex: number; row: RowData }) => string | number) | undefined;
  role: string;
  explainType: number;
}

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
  showExplainIcon: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits<{
  (e: 'explain', payload: ExplainPayload): void;
}>();

const vxeTableRef = ref();
const tableData = ref<RowData[]>([]);
/** 指标列基础单位映射（alias → baseUnit），用于表头追加和单元格去除基础单位 */
const baseUnitMap = ref<Record<string, string>>({});

// 找到主指标
const mainMeasure = ref(props.data?.fields?.find((item: Field) => item.role === 'measure'));
// 找到日期字段
const dateField = ref(props.data?.fields?.find((item: Field) => item.type === 'date' && item.role === 'dimension'));

// ======================== 数据处理 ========================

function processData() {
  if (props.data && typeof props.data === 'object' && !Array.isArray(props.data)) {
    tableDataResolve(props.data as FormattedData);
  } else {
    tableData.value = [];
  }
}

// 初始化处理数据
processData();

// 监听 props.data 变化，重新处理数据
watch(
  () => props.data,
  () => {
    processData();
  },
  { deep: true },
);

/**
 * 将 FormattedData 转换为 RowData[]
 */
function tableDataResolve(formattedData: FormattedData) {
  if (!formattedData || !formattedData.fields || !Array.isArray(formattedData.fields)) {
    tableData.value = [];
    baseUnitMap.value = {};
    return;
  }

  // 构建指标列基础单位映射
  const unitMap = buildBaseUnitMap(formattedData.fields);
  baseUnitMap.value = unitMap;

  tableData.value = [];
  if (!formattedData.formatRows || !Array.isArray(formattedData.formatRows) || !formattedData.formatRows.length) {
    const rowData: RowData = {};
    formattedData.fields.forEach((field: Field) => {
      if (field.role === 'measure') {
        rowData[field.alias] = '--';
      }
    });
    tableData.value.push(rowData);
    nextTick(() => {
      if (vxeTableRef.value && vxeTableRef.value.refreshColumn) {
        vxeTableRef.value.refreshColumn();
      }
    });
    return;
  }

  formattedData.formatRows.forEach((row: Array<string>) => {
    const rowData: RowData = {};

    if (!Array.isArray(row)) {
      return;
    }
    formattedData.fields.forEach((field: Field, index: number) => {
      if (index < row.length) {
        const rawValue = row[index];
        // 指标列去除基础单位（保留数量级前缀如万/亿）
        const baseUnit = field.role === 'measure' ? (unitMap[field.alias] || '') : '';
        const displayValue = rawValue || '--';
        rowData[field.alias] = baseUnit ? stripBaseUnit(displayValue, baseUnit) : displayValue;
      } else {
        rowData[field.alias] = '';
      }
    });
    tableData.value.push(rowData);
  });

  nextTick(() => {
    if (vxeTableRef.value && vxeTableRef.value.refreshColumn) {
      vxeTableRef.value.refreshColumn();
    }
  });
}

// ======================== 列配置 ========================

const vxeColumns = computed<VxeColumnConfig[]>(() => {
  if (!tableData.value || tableData.value.length === 0) return [];

  const fields = (props.data as FormattedData)?.fields || [];
  if (fields.length === 0) return [];

  // 从 fields 显式构建列
  const aliases = fields.map((f: Field) => f.alias);
  const orderedAliases = adjustDatePosition(aliases);
  const fieldMap = new Map(fields.map((f: Field) => [f.alias, f]));

  // 过滤全空列
  const visibleAliases = orderedAliases.filter((alias) =>
    tableData.value.some((row) => {
      const val = row[alias];
      return val !== undefined && val !== null && val !== '';
    }),
  );

  // 预计算列标题，所有列统一使用 alias 全称
  const titleByAlias = new Map<string, string>();
  visibleAliases.forEach((alias) => {
    const field = fieldMap.get(alias)!;
    const baseUnit = baseUnitMap.value[alias] || '';
    titleByAlias.set(alias, (field.role === 'measure' && baseUnit) ? `${alias}(${baseUnit})` : alias);
  });

  return visibleAliases
    .map((alias) => {
      const field = fieldMap.get(alias)!;
      const isMainMeasure = mainMeasure.value?.alias === alias;
      const isDateField = dateField.value?.alias === alias;
      const isSortable = isMainMeasure || isDateField;

      const title = titleByAlias.get(alias) || alias;

      // 主指标和派生指标统一查询口径，按列角色判断，不依赖行数据。
      const explainType = field.role === 'measure' ? 0 : 2;

      // 排序函数
      let sortMethod: VxeColumnConfig['sortMethod'] = undefined;
      if (isMainMeasure) {
        sortMethod = ({ row }: { row: RowData }) => parseFormattedNumber(row[alias]) ?? 0;
      } else if (isDateField) {
        sortMethod = ({ row }: { row: RowData }) => String(row[alias] || '');
      }

      // 列宽仅基于表头文本自适应（不依赖数据长度，超长数据由 tooltip 承接）；
      // 补偿按列图标组合累加：内边距 + 搜索图标（非指标列）+ 口径解释图标 + 排序图标
      const headerExtraWidth =
        CELL_PADDING_COMPENSATION +
        WIDTH_SAFETY_MARGIN +
        (field.role !== 'measure' ? ICON_COMPENSATION : 0) +
        (props.showExplainIcon ? ICON_COMPENSATION : 0) +
        (isSortable ? SORT_ICON_COMPENSATION : 0);

      return {
        field: alias,
        title,
        minWidth: getHeaderMinWidth(title, headerExtraWidth),
        resizable: field.role === 'measure',
        sortable: isSortable,
        sortType: isMainMeasure ? 'number' as const : isDateField ? 'string' as const : undefined,
        sortMethod,
        role: field.role || 'dimension',
        explainType,
      };
    });
});

// ======================== 排序 ========================

const sortConfig = reactive({
  remote: false,
  defaultSort: {
    field: mainMeasure.value?.alias || '',
    order: 'desc' as const,
  },
});

// ======================== 分页 ========================

const pagerConfig = reactive({
  currentPage: 1,
  pageSize: 10,
});

/** 可搜索字段（role !== 'measure'） */
const searchableFields = computed(() => {
  const fields = (props.data as FormattedData)?.fields || [];
  return fields.filter((f: Field) => f.role !== 'measure');
});

/** 列搜索筛选 composable（解构 ref 以支持模板自动解包） */
const {
  filteredData: filteredTableData,
  filters,
  panelVisible,
  setFilter,
  clearFilter,
  getSearchCandidates,
  isFiltered,
} = useColumnFilter(tableData, searchableFields);

/** 当前页数据切片 */
const pagedData = computed(() => {
  const start = (pagerConfig.currentPage - 1) * pagerConfig.pageSize;
  return filteredTableData.value.slice(start, start + pagerConfig.pageSize);
});

// 筛选变化时重置分页
watch(filteredTableData, () => {
  pagerConfig.currentPage = 1;
});

function handlePageChange(currentPage: number) {
  pagerConfig.currentPage = currentPage;
}

function handlePageSizeChange(pageSize: number) {
  pagerConfig.pageSize = pageSize;
  pagerConfig.currentPage = 1;
}


// ======================== 口径解释 ========================

const iconClick = (column: VxeColumnConfig) => {
  const [title, content] = getExplain(column.field, column.explainType);
  emit('explain', { title, content });
};

// ======================== 暴露接口 ========================

defineExpose({
  getTableData: (): RowData[] => tableData.value,
  getColumns: (): VxeColumnConfig[] => vxeColumns.value,
});
</script>

<style module lang="less">
.tableContainer {
  border-radius: 10px 10px 0 0;
  border: none;
}



.headerCell {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: center;
}

.headerTitle {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.explainIcon {
  width: 16px;
  height: 16px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.searchIcon {
  cursor: pointer;
  flex-shrink: 0;
  transition: color 0.2s;
}
</style>
