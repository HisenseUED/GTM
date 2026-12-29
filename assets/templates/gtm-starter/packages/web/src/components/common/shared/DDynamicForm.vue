<!--
═════════════════════════════════════════════════
MIGRATION RECORD
═════════════════════════════════════════════════

[MIGRATION - 2026-03-11]
Source: datagovernance / integration-management / dataplan
Reason: 同步子包中的 J→D 前缀更新

Changes:
- j-drag-btn → d-drag-btn (DTableExtend)
- CSS 类名保持 j- 前缀（j-steps, j-df），与子包保持一致

[HISTORY]
2026-03-11: 从子包同步 J→D 前缀更新

═════════════════════════════════════════════════
-->
<template>
  <a-steps v-if="!hideSteps" v-model:current="currentSteps" class="j-steps">
    <a-step
      v-for="group in formGroup"
      :key="group.groupKey"
      :title="group.groupName"
      @click="handleClickStep(group.groupKey)"
    />
  </a-steps>
  <div class="j-df" @scroll="handleScroll" :style="{ maxHeight: hideSteps ? '100%' : 'calc(100% - 48px)' }">
    <a-form
      ref="dynamicFormRef"
      :layout="layout"
      :model="dForm"
      :class="['d-form', readonly ? 'readonlyFormClass' : '']"
    >
      <template v-for="group in formGroup" :key="group.groupKey">
        <component
          :is="group.hideSection ? 'div' : 'd-section'"
          v-if="
            typeof group.visible === 'function'
              ? group.visible({ formModel: dForm })
              : group.visible === false
              ? false
              : true
          "
          :id="group.groupKey"
          v-bind="
            group.hideSection
              ? group?.groupDivStyle ?? {}
              : {
                  title: group.groupName,
                  bottom: '16px',
                  contentStyle: { padding: '8px' },
                  showCollapsed: true,
                  helper: group?.helper ?? '',
                  contentClass: contentClass,
                }
          "
        >
          <a-row :style="group.groupStyle" :gutter="16">
            <template v-for="d in group.items" :key="`${d.type}_${d.field}`">
              <a-col
                v-if="
                  typeof d.visible === 'function' ? d.visible({ formModel: dForm }) : d.visible === false ? false : true
                "
                :span="d.span || span"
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
                            <div v-for="line in d.helper.split(lineBreak)" :key="line">{{ line }}</div>
                          </div>
                          <span v-else-if="isString(d.helper)">{{ d.helper }}</span>
                        </template>
                        <QuestionCircleOutlined />
                      </a-tooltip>
                    </span>
                  </template>
                  <a-tooltip
                    v-if="readonly && (d.formatter || !['slot', 'custom', 'table'].includes(d.type))"
                    :title="showText(d)"
                    placement="topLeft"
                  >
                    <div :class="d.type === 'textarea' ? 'twoLineEllipsis' : 'textEllipsis'">{{ showText(d) }}</div>
                  </a-tooltip>
                  <a-input
                    v-else-if="d.type === 'input'"
                    v-model:value="dForm[d.field]"
                    v-bind="d.componentProps"
                    :allowClear="d.componentProps?.allowClear === false ? false : true"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-input-number
                    v-else-if="d.type === 'inputnumber'"
                    v-model:value="dForm[d.field]"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :allowClear="d.componentProps?.allowClear === false ? false : true"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-textarea
                    v-else-if="d.type === 'textarea'"
                    v-model:value="dForm[d.field]"
                    v-bind="d.componentProps"
                    :allowClear="d.componentProps?.allowClear === false ? false : true"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <j-select
                    v-else-if="d.type === 'select'"
                    v-model:value="dForm[d.field]"
                    :show-search="true"
                    :getPopupContainer="getPopupContainer"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :maxTagCount="d.componentProps?.maxTagCount || 2"
                    :maxTagTextLength="d.componentProps?.maxTagTextLength || 3"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-auto-complete
                    v-else-if="d.type === 'autocomplete'"
                    v-model:value="dForm[d.field]"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-radio-group
                    v-else-if="d.type === 'radio-group'"
                    v-model:value="dForm[d.field]"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  >
                    <template v-for="item in d.componentProps?.options" :key="item.value">
                      <a-radio :value="item.value">
                        <span>{{ item.label }}</span>
                        <d-helper v-if="item.helper" :title="item.label">
                          <template v-for="(text, index) in item.helper.split(lineBreak)" :key="index">
                            <div>{{ text }}</div>
                          </template>
                        </d-helper>
                      </a-radio>
                    </template>
                  </a-radio-group>
                  <a-date-picker
                    v-else-if="d.type === 'date'"
                    v-model:value="dForm[d.field]"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-range-picker
                    v-else-if="d.type === 'daterange'"
                    v-model:value="dForm[d.field]"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-tree-select
                    v-else-if="d.type === 'treeselect'"
                    v-model:value="dForm[d.field]"
                    show-search
                    :dropdown-style="{ maxHeight: '400px', overflow: 'auto' }"
                    allow-clear
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :tree-data="
                      d.componentProps?.showAllPath
                        ? processCatalogTree(d.componentProps?.treeData)
                        : d.componentProps?.treeData
                    "
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-checkbox-group
                    v-else-if="d.type === 'checkboxGroup'"
                    v-model:value="dForm[d.field]"
                    style="width: 100%"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <a-switch
                    v-else-if="d.type === 'switch'"
                    v-model:checked="dForm[d.field]"
                    v-bind="d.componentProps"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <JEditableTable
                    v-else-if="d.type === 'table'"
                    :ref="(el) => setFormRef(el, d.field)"
                    v-model:value="dForm[d.field]"
                    v-bind="d.componentProps"
                    :operationsConfig="
                      assign({ insertConfig: { insertIndex: -1 } }, d.componentProps?.operationsConfig)
                    "
                  >
                    <template v-for="slotName in getTableSlots(d.field)" :key="slotName" #[slotName]="scoped">
                      <slot :name="`${d.field}-${slotName}`" v-bind="scoped || {}"></slot>
                    </template>
                  </JEditableTable>
                  <component
                    :is="d.component"
                    v-else-if="d.type === 'custom'"
                    v-model:[getModelArg(d.modelArg)]="dForm[d.field]"
                    :formData="dForm"
                    v-bind="d.componentProps"
                    :readonly="readonly"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <slot
                    v-else-if="d.type === 'slot'"
                    :name="`${d.field}`"
                    v-bind="d.componentProps"
                    :readonly="readonly"
                    :disabled="
                      disabled ||
                      (typeof d.componentProps?.disabled === 'function'
                        ? d.componentProps?.disabled({ formModel: dForm })
                        : d.componentProps?.disabled)
                    "
                  />
                  <CopyOutlined v-if="d.copy" class="copy-icon" @click.stop="handleCopy(d)" />
                </a-form-item>
                <template v-else>
                  <slot :name="d.custom" />
                </template>
              </a-col>
            </template>
          </a-row>
          <template v-if="group.extra" #extra>
            <slot :name="group.extra" />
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
 */
import { ref, computed, useSlots } from 'vue';
import useFormChange from './composable/useFormChange';
import useRefs from './composable/useRefs';
import { copyTextToClipboard } from './utils/clipboard';
import { flattenData, getLabelByValue } from './utils/util';
import { BOOLEAN_MAP } from './constants/enum';
import { isString, isFunction, assign, cloneDeep } from 'lodash';
import { QuestionCircleOutlined, CopyOutlined } from '@ant-design/icons-vue';
import { useI18n } from 'vue-i18n';
import DHelper from './elements/DHelper.vue';
/**
 * 获取枚举文本（简化版，仅支持共享包中的枚举）
 */
const getEnumText = (value, map) => {
  return getLabelByValue(value, map);
};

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
    default: false,
  },
  value: {
    type: Object,
    default: () => ({}),
  },
  layout: {
    type: String,
    default: 'horizontal',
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

const getPopupContainer = (triggerNode) => {
  if (triggerNode) {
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
const { changeFormItemAfterStopDepend } = useFormChange(dForm.value, { dependencyMap: props.dependencyMap });

const dynamicFormRef = ref();

const reset = () => {
  dynamicFormRef.value.resetFields();
  emits('reset');
};

const submit = () => {
  emits('submit', dForm.value);
};

const processCatalogTree = (treeData, parentPath) => {
  if (!treeData) {
    return [];
  }
  const data = cloneDeep(treeData).map((node) => {
    const currentPath = parentPath ? `${parentPath}/${node.name}` : node.name;
    node.title = currentPath;
    if (node.children?.length) {
      const children = processCatalogTree(node.children, currentPath);
      node.children = children;
    }
    return node;
  });
  return data;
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
    if (typeof item.visible === 'function' ? item.visible({ formModel: dForm.value }) : item.visible !== false) {
      const el = document.getElementById(item.groupKey);
      const isView = isElementInViewport(el);
      if (isView) {
        currentSteps.value = index;
      }
      return isView;
    }
    //继续遍历
    return false;
  });
};

// 处理表单项属性，支持函数类型的required
const getFormItemProps = (item, formModel) => {
  const propsData = { ...item };
  // 如果required是函数，则执行函数获取结果
  if (propsData.required instanceof Function) {
    propsData.required = propsData.required({ formModel });
  } else if (propsData.required) {
    const required = { required: true, message: t('common.message.required', { param: propsData.label }) };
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
    return item.formatter({ value: dForm.value[item.field], formModel: dForm.value });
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
    if (item.componentProps?.multiple) {
      const treeArray = flatten.filter((option) =>
        dForm.value[item.field].includes(option?.[item.componentProps?.fieldNames?.value || 'value']),
      );
      return treeArray
        .map(
          (treeInfo) =>
            treeInfo?.[item.componentProps?.treeNodeLabelProp || item.componentProps?.fieldNames?.label || 'label'],
        )
        .join(',');
    }
    return (
      flatten.find((option) => option.id === dForm.value[item.field])?.[
        item.componentProps?.treeNodeLabelProp || item?.componentProps?.fieldNames?.label || 'label'
      ] || dForm.value[item.field]
    );
  }
  if (['inputnumber'].includes(item.type)) {
    return dForm.value[item.field] + (item.componentProps?.addonAfter || '');
  }
  if (['switch'].includes(item.type)) {
    return getEnumText(Number(!!dForm.value[item.field]), BOOLEAN_MAP);
  }
  //custom，自定义组件需要自己处理readonly展示
  return dForm.value[item.field];
};

const { validate, setFormRef } = useRefs({
  validatePath: 'fullValidEvent',
  validateParams: [true],
});

const handleCopy = (item) => {
  copyTextToClipboard(showText(item));
};

const tableValidate = async () => {
  // await nextTick();
  const errMap = await validate();
  if (errMap?.some((item) => !item.valid)) {
    // message.error(t('messages.tableValidateFailed'));
    return Promise.reject();
  }
  return Promise.resolve();
};

// 对外暴露可主动调用API
defineExpose({
  validate: (nameList) => {
    return Promise.all([dynamicFormRef.value.validate(nameList), tableValidate()]);
  },
  changeFormItemAfterStopDepend,
});
</script>

<style lang="less" scoped>
@import '@/styles/variable.less';
.j-steps {
  padding: 0 48px 16px;
  justify-content: center;
}
.j-df {
  max-height: calc(100% - 48px);
  // overflow: hidden;
  // overflow-y: auto; // 禁用内部滚动条

  .form-btn {
    justify-content: flex-end;
  }

  .copy-icon {
    position: absolute;
    right: -16px;
    top: calc(50% - 7px);
  }
}

.ellipsisText {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.readonlyFormClass {
  /deep/ .@{ant-prefix}-form-item {
    margin-bottom: 16px;
  }
}
</style>

<style lang="less">
@import '@/styles/variable.less';

.d-form {
  .@{ant-prefix}-form-item-label {
    height: 24px;
  }
  .@{ant-prefix}-checkbox-group {
    line-height: 20px;
  }
  .@{ant-prefix}-form-item {
    margin-bottom: 14px;
  }
  .@{ant-prefix}-form-item-required {
    display: inline-flex;

    &::before {
      order: 2;
      margin-left: 2px;
      margin-right: 0;
    }

    &::after {
      order: 3;
    }
  }
}
</style>
