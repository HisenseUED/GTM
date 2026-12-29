<template>
  <a-steps v-if="!hideSteps" v-model:current="currentSteps" class="j-steps">
    <template v-for="group in formGroup" :key="group.groupKey">
      <a-step
        v-if="
          typeof group.visible === 'function'
            ? group.visible({ formModel: dForm })
            : group.visible === false
            ? false
            : true
        "
        :title="group.groupName"
        @click="handleClickStep(group.groupKey)"
      />
    </template>
  </a-steps>
  <div class="j-df" @scroll="handleScroll" :style="{ maxHeight: hideSteps ? '100%' : 'calc(100% - 48px)' }">
    <a-form ref="dynamicFormRef" :model="dForm" :labelCol="labelCol" class="j-form" layout="inline">
      <template v-for="group in formGroup" :key="group.groupKey">
        <component
          v-if="
            typeof group.visible === 'function'
              ? group.visible({ formModel: dForm })
              : group.visible === false
              ? false
              : true
          "
          :is="group.hideSection ? 'div' : 'd-section'"
          :id="group.groupKey"
          v-bind="
            group.hideSection
              ? {}
              : {
                  title: group.groupName,
                  bottom: '16px',
                  contentStyle: { padding: '8px' },
                  showCollapsed: true,
                  contentClass: contentClass,
                }
          "
          class="formItemBox"
        >
          <template v-for="d in group.items" :key="`${d.type}_${d.field}`">
            <template
              v-if="
                typeof d.visible === 'function' ? d.visible({ formModel: dForm }) : d.visible === false ? false : true
              "
            >
              <a-form-item
                v-if="d.type"
                v-bind="getFormItemProps(d, dForm)"
                :label="d.helper ? undefined : d.label"
                :name="d.field"
              >
                <template v-if="d.helper" #label>
                  <span>
                    {{ d.label }}
                    <a-tooltip>
                      <template #title>
                        <component :is="d.helper" v-if="isFunction(d.helper)" />
                        <div v-else-if="isString(d.helper) && d.helper.includes(lineBreak)">
                          <div v-for="line in d.helper.split(lineBreak)" :key="line">
                            {{ line }}
                          </div>
                        </div>
                        <span v-else-if="isString(d.helper)">{{ d.helper }}</span>
                      </template>
                      <QuestionCircleOutlined />
                    </a-tooltip>
                  </span>
                </template>

                <a-tooltip v-if="(readonly || d.readonly) && !['slot', 'table'].includes(d.type)" :title="showText(d)">
                  <div class="textEllipsis">{{ showText(d) }}</div>
                </a-tooltip>
                <a-input
                  v-else-if="d.type === 'input'"
                  v-model:value="dForm[d.field]"
                  :allowClear="d.componentProps?.allowClear === false ? false : true"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                />

                <a-input-number
                  v-else-if="d.type === 'inputnumber'"
                  v-model:value="dForm[d.field]"
                  :allowClear="d.componentProps?.allowClear === false ? false : true"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />

                <a-textarea
                  v-else-if="d.type === 'textarea'"
                  v-model:value="dForm[d.field]"
                  :allowClear="d.componentProps?.allowClear === false ? false : true"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                />

                <j-select
                  v-else-if="d.type === 'select'"
                  v-model:value="dForm[d.field]"
                  :showSearch="true"
                  :getPopupContainer="getPopupContainer"
                  :maxTagCount="d.componentProps?.maxTagCount || 2"
                  :maxTagTextLength="d.componentProps?.maxTagTextLength || 3"
                  v-bind="d.componentProps"
                  :options="
                    isFunction(d.componentProps?.options ?? 0)
                      ? d.componentProps.options(dForm)
                      : d.componentProps.options
                  "
                  @change="d.componentProps?.change"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />

                <a-auto-complete
                  v-else-if="d.type === 'autocomplete'"
                  v-model:value="dForm[d.field]"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />

                <a-radio-group
                  v-else-if="d.type === 'radio-group'"
                  v-model:value="dForm[d.field]"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                >
                  <template v-for="item in d.componentProps?.options" :key="item.value">
                    <a-radio :value="item.value">
                      <span>{{ item.label }}</span>
                      <j-helper v-if="item.helper" :title="item.label">
                        <template v-for="(text, index) in item.helper.split(lineBreak)" :key="index">
                          <div>{{ text }}</div>
                        </template>
                      </j-helper>
                    </a-radio>
                  </template>
                </a-radio-group>

                <a-date-picker
                  v-else-if="d.type === 'date'"
                  v-model:value="dForm[d.field]"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />
                <a-range-picker
                  v-else-if="d.type === 'daterange'"
                  v-model:value="dForm[d.field]"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />
                <a-tree-select
                  v-else-if="d.type === 'treeselect'"
                  v-model:value="dForm[d.field]"
                  show-search
                  :dropdown-style="{ maxHeight: '400px', overflow: 'auto' }"
                  allow-clear
                  :tree-data="d.componentProps?.treeData"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                  style="width: 100%"
                />
                <JEditableTable
                  v-else-if="d.type === 'table'"
                  ref="tableRef"
                  v-model:value="dForm[d.field]"
                  v-bind="d.componentProps"
                  :operationsConfig="assign({ insertConfig: { insertIndex: -1 } }, d.componentProps?.operationsConfig)"
                >
                  <template v-for="slotName in getTableSlots(d.field)" :key="slotName" #[slotName]="scoped">
                    <slot :name="`${d.field}-${slotName}`" v-bind="scoped || {}"></slot>
                  </template>
                </JEditableTable>
                <component
                  :is="d.component"
                  v-else-if="d.type === 'custom'"
                  v-model:[getModelArg(d.modelArg)]="dForm[d.field]"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                />
                <slot
                  v-else-if="d.type === 'slot'"
                  :name="`${d.field}`"
                  v-bind="d.componentProps"
                  :disabled="disabled || d.componentProps?.disabled"
                />
                <CopyOutlined v-if="d.copy" class="copy-icon" @click.stop="copyTextToClipboard(dForm[d.field])" />
              </a-form-item>
              <template v-else>
                <slot :name="d.custom"></slot>
              </template>
            </template>
          </template>
        </component>
      </template>
      <a-row v-if="showBtns" justify="end">
        <a-col>
          <a-form-item>
            <a-space class="form-btn">
              <slot name="action">
                <a-button @click="reset">重置</a-button>
                <a-button type="primary" html-type="submit" @click="submit">提交</a-button>
              </slot>
            </a-space>
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </div>
</template>

<script setup>
/**
 * 封装的动态表单组件，支持编辑、查看两种模式
 * 封装了表单的布局、校验、提交等逻辑
 *
 * 合并来源：dataplan + datagovernance
 * 合并日期：2026-03-24
 */
import { ref, computed, useSlots } from 'vue';
import { useFormChange } from './composable/useFormChange';
import { copyTextToClipboard } from './utils/clipboard';
import { flattenData } from './utils/util';
import { isString, isFunction, assign } from 'lodash';
import { QuestionCircleOutlined, CopyOutlined } from '@ant-design/icons-vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  showBtns: {
    type: Boolean,
    default: false,
  },
  hideSteps: {
    type: Boolean,
    default: true,
  },
  value: {
    type: Object,
    default: () => ({}),
  },
  labelCol: {
    type: Object,
    default: () => ({}),
  },
  formGroup: {
    type: Array,
    default: () => [],
  },
  span: {
    type: Number,
    default: 12,
  },
  dependencyMap: {
    type: Object,
    default: () => ({}),
  },
  // 换行分隔符
  lineBreak: {
    type: String,
    default: '\n',
  },
  contentClass: {
    type: String,
    default: '',
  },
});

// 定义回调事件
const emits = defineEmits(['submit', 'update:value', 'reset', 'scroll']);

const tableRef = ref();

const getTableSlots = (field) => {
  const slots = useSlots();
  const tableSlots = Object.keys(slots).filter((slot) => slot.startsWith(`${field}-`));
  return tableSlots.map((slot) => slot.replace(`${field}-`, ''));
};

const currentSteps = ref(0);

const dForm = computed({
  get: () => props.value,
  set: (val) => emits('update:value', val),
});

// 绑定级联关系
const { changeFormItemAfterStopDepend } = useFormChange(dForm.value, {
  dependencyMap: props.dependencyMap,
});

const dynamicFormRef = ref();

const reset = () => {
  dynamicFormRef.value.resetFields();
  emits('reset');
};

const submit = () => {
  emits('submit', dForm.value);
};

const handleClickStep = (key) => {
  const el = document.getElementById(key);
  el.scrollIntoView({ behavior: 'smooth' });
};

const isElementInViewport = (el) => {
  const rect = el.getBoundingClientRect();
  const container = el.parentNode.parentNode; // 假设滚动容器是元素的直接父容器
  const containerRect = container.getBoundingClientRect();
  const containerTop = container.scrollTop;
  const containerBottom = containerTop + container.clientHeight;
  const elTop = containerTop + rect.top - containerRect.top;
  const elBottom = elTop + rect.height;

  // 判断元素是否完全或部分在可视区域内
  return elTop < containerBottom && elBottom > containerTop;
};

const handleScroll = (e) => {
  emits('scroll', e);
  props.formGroup.some((item, index) => {
    if (
      typeof item.visible === 'function'
        ? item.visible({ formModel: dForm.value })
        : item.visible === false
        ? false
        : true
    ) {
      const el = document.getElementById(item.groupKey);
      const isView = isElementInViewport(el);
      if (isView) {
        currentSteps.value = index;
      }
      return isView;
    }
  });
};

// 处理表单项属性，支持函数类型的required
const getFormItemProps = (item, formModel) => {
  const propsData = { ...item };
  // 如果required是函数，则执行函数获取结果
  if (propsData.required instanceof Function) {
    propsData.required = propsData.required({ formModel });
  } else if (propsData.required) {
    const required = {
      required: true,
      message: t('common.placeholder.inputContent', {
        content: propsData.label,
      }),
    };
    propsData.rules = Array.isArray(propsData.rules) ? [...propsData.rules, required] : [required];
  }

  return propsData;
};

// 设置动态组件双向绑定值属性
const getModelArg = (arg) => {
  return arg || 'value';
};

const showText = (item) => {
  if (isFunction(item.formatter)) {
    return item.formatter({
      value: dForm.value[item.field],
      formModel: dForm.value,
    });
  }
  if (['radio-group', 'autocomplete', 'select'].includes(item.type)) {
    if (Array.isArray(dForm.value[item.field])) {
      const labels = [];
      dForm.value[item.field].forEach((value) => {
        const target = item.componentProps?.options?.find((option) => option.value === value);
        if (target) {
          labels.push(target.label);
        } else {
          labels.push(value);
        }
      });
      return labels.join(',');
    }
    return (
      item.componentProps?.options?.find((option) => option.value === dForm.value[item.field])?.label ||
      dForm.value[item.field]
    );
  }
  if (['daterange'].includes(item.type)) {
    return dForm.value[item.field]?.join(' ~ ');
  }
  if (['treeselect'].includes(item.type)) {
    const flatten = flattenData(item.componentProps?.treeData);
    return flatten.find((option) => option.id === dForm.value[item.field])?.name || dForm.value[item.field];
  }
  if (['inputnumber'].includes(item.type)) {
    return dForm.value[item.field] + (item.componentProps?.addonAfter || '');
  }
  return dForm.value[item.field];
};

const getPopupContainer = (triggerNode) => {
  if (triggerNode) {
    // 快捷面板场景：挂载到 document.body，利用视口坐标定位，避免中间滚动容器裁切且定位准确
    const quickAskPanel = triggerNode.closest('.quick-ask-panel');
    if (quickAskPanel) return document.body;
    // 查找最近的 overlay 容器（NDrawer/NModal/ant-modal），确保下拉面板在正确层叠上下文内且不被滚动条遮挡
    const drawerRoot = triggerNode.closest('.n-drawer');
    if (drawerRoot) return drawerRoot;
    const modalRoot = triggerNode.closest('.n-modal');
    if (modalRoot) return modalRoot;
    const antModalWrap = triggerNode.closest('.ant-modal-wrap');
    if (antModalWrap) return antModalWrap;
    return triggerNode.parentNode || document.body;
  }
  return document.body;
};

const validate = async (nameList) => {
  const tableValidates = tableRef.value?.map((item) => item?.gridRef?.validate?.(item?.value || [])) || [];
  const res = await Promise.all(tableValidates);
  const error = res.filter(Boolean);
  if (error.length) {
    throw new Error(error);
  }
  return dynamicFormRef.value.validate(nameList);
};

// 对外暴露可主动调用API
defineExpose({
  validate,
  validateFields: (field) => dynamicFormRef.value.validateFields(field),
  changeFormItemAfterStopDepend,
});
</script>

<style lang="less" scoped>
@import '@/styles/variable.less';

.j-steps {
  padding: 0 260px 16px;
  justify-content: center;
}

.j-df {
  max-height: calc(100% - 48px);
  overflow: hidden;
  overflow-y: auto;

  .form-btn {
    justify-content: flex-end;
  }

  .@{ant-prefix}-form-item-label {
    width: 100px;
  }

  .@{ant-prefix}-form-inline {
    padding: 4px 0 0 8px;
  }

  .@{ant-prefix}-form-item-with-help {
    margin-bottom: 0;
  }

  .@{ant-prefix}-form-item {
    margin-right: 8px;
  }

  .copy-icon {
    position: absolute;
    right: -16px;
    top: calc(50% - 7px);
  }
}

.formItemBox {
  display: flex;
  justify-content: space-between;
  width: 100%;

  > div {
    flex: 1;
  }
}
</style>
<style lang="less" module>
@import '@/styles/variable.less';
.jDForm {
  :global(.@{ant-prefix}-form-item-explain) {
    position: absolute;
  }
}
</style>
