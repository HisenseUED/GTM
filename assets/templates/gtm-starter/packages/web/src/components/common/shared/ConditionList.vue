<template>
  <div :class="$style.ruleContainer">
    <div :class="$style.orAndSelectContainer">
      <a-button size="small" type="link" :disabled="disabled || readonly" @click="handleSwitchOperator">
        <span :class="$style.operator"> {{ getLogicalLabel(ruleItem.logicType) }} </span>
      </a-button>
    </div>
    <div :class="$style.verticalDivider"></div>
    <a-row :gutter="[0, 16]" style="flex: 1">
      <a-col
        v-for="(subRuleItem, subIdx) in ruleItem.nodes"
        :key="subRuleItem.realId"
        :span="24"
        :class="$style.ruleItemContainer"
      >
        <div v-if="subRuleItem.type === CONDITION_TYPE.RECORD" :class="$style.line">
          <div :class="$style.inputGroup">
            <DDynamicFormInline
              ref="formRef"
              v-model:value="ruleItem.nodes[subIdx]"
              :formGroup="formConfig"
              :rowTypeForm="true"
              :dependencyMap="dependencyMap"
              :disabled="disabled"
              :readonly="readonly"
            >
              <template #threshold="{ disabled: fieldDisabled }">
                <slot
                  name="threshold"
                  :value="ruleItem.nodes[subIdx].threshold"
                  :metric="ruleItem.nodes[subIdx].metric"
                  :operator="ruleItem.nodes[subIdx].operator"
                  :disabled="fieldDisabled"
                  :onUpdate:value="
                    (val) => {
                      ruleItem.nodes[subIdx].threshold = val;
                    }
                  "
                />
              </template>
              <template #thresholdEnd="{ disabled: fieldDisabled }">
                <slot
                  name="thresholdEnd"
                  :value="ruleItem.nodes[subIdx].thresholdEnd"
                  :metric="ruleItem.nodes[subIdx].metric"
                  :disabled="fieldDisabled"
                  :onUpdate:value="
                    (val) => {
                      ruleItem.nodes[subIdx].thresholdEnd = val;
                    }
                  "
                />
              </template>
            </DDynamicFormInline>
          </div>
          <div :class="$style.rowButton">
            <SvgImg name="ico-delete" :size="14"
             v-if="!disabled && !readonly"
              @click.stop="handleDeleteSubRuleItem(subIdx)"
             />
          </div>
        </div>

        <ConditionList
          v-else
          ref="conditionRef"
          :value="subRuleItem"
          :disabled="disabled"
          :readonly="readonly"
          :formConfig="formConfig"
          :maxLevel="maxLevel"
          :dependencyMap="dependencyMap"
          :depth="depth + 1"
          @change="(val) => handleChangeSubRuleItem(val, subIdx)"
          @delete="(deleteCallback) => deleteCallback(ruleItem.nodes, subIdx)"
        >
          <!-- 透传 slot 给嵌套的 ConditionList -->
          <template #threshold="nestedSlotProps">
            <slot name="threshold" v-bind="nestedSlotProps" />
          </template>
          <template #thresholdEnd="nestedSlotProps">
            <slot name="thresholdEnd" v-bind="nestedSlotProps" />
          </template>
        </ConditionList>
      </a-col>
      <a-col v-if="!disabled && !readonly" :span="24" :class="$style.ruleItemContainer">
        <a-space :class="$style.buttonGroup">
          <a-button type="primary" size="small" @click="handleAddRuleItem">
            {{ $t('button.addCondition') }}
          </a-button>
          <a-button type="primary" :disabled="depth >= maxLevel" size="small" @click="handleAddBaseForm">
            {{ $t('button.addRelate') }}
          </a-button>
          <SvgImg name="ico-delete" :size="14"
           v-if="isEmpty(ruleItem.nodes) && !root"
            @click.stop="handleDeleteRuleItem"
           />
        </a-space>
      </a-col>
    </a-row>
  </div>
</template>
<script>
export default {
  name: 'ConditionList',
};
</script>
<script setup>
import { computed, ref, watch } from 'vue';
import { LOGICAL_OPERATORS_OPTIONS, LOGICAL_OPERATORS } from '@chatbi/shared/constants/enum';
import { isEmpty, cloneDeep, set, isEqual, debounce } from 'lodash';
import ConditionList from './ConditionList.vue';
import { nanoid } from 'nanoid';
import { Form } from '@jhkfe/ant-design-vue';
// DDynamicFormInline 已全局注册，无需导入

const DEBOUNCE_TIME = 300;

const CONDITION_TYPE = {
  LOGIC: 'LOGIC',
  RECORD: 'RECORD',
};

const props = defineProps({
  value: {
    type: Object,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  root: {
    type: Boolean,
    default: false,
  },
  formConfig: {
    type: Array,
    default: () => [],
  },
  dependencyMap: {
    type: Object,
    default: () => ({}),
  },
  depth: {
    type: Number,
    default: 1,
  },
  maxLevel: {
    type: Number,
    default: 10,
  },
});

const formConfig = computed(() => props.formConfig);

const emit = defineEmits(['update:value', 'change', 'delete']);

const formRef = ref();
const conditionRef = ref();

const formItemContext = Form.useInjectFormItemContext();

const DEFAULT_RULE_ITEM = {
  logicType: undefined,
  values: undefined,
};

const getDefaultRuleItem = () => {
  return {
    realId: nanoid(),
    type: CONDITION_TYPE.RECORD,
    ...DEFAULT_RULE_ITEM,
  };
};

const getDefaultRuleCondition = () => {
  return {
    realId: nanoid(),
    type: CONDITION_TYPE.LOGIC,
    logicType: 'AND',
    nodes: [
      {
        ...getDefaultRuleItem(),
      },
    ],
  };
};

const ruleItem = ref(isEmpty(props.value) ? getDefaultRuleCondition() : cloneDeep(props.value));

watch(
  () => props.value,
  (newVal) => {
    if (!isEmpty(newVal) && !isEqual(ruleItem.value, newVal)) {
      ruleItem.value = cloneDeep(props.value);
    }
  },
  { deep: true },
);

watch(
  () => ruleItem.value,
  debounce(() => {
    emit('update:value', cloneDeep(ruleItem.value));
    emit('change', cloneDeep(ruleItem.value));

    if (formItemContext && formItemContext.onFieldChange) {
      formItemContext.onFieldChange();
    }
  }, DEBOUNCE_TIME),
  { deep: true },
);

const handleSwitchOperator = () => {
  ruleItem.value.logicType =
    ruleItem.value.logicType === LOGICAL_OPERATORS.OR ? LOGICAL_OPERATORS.AND : LOGICAL_OPERATORS.OR;
};

const getLogicalLabel = (logical) => {
  return LOGICAL_OPERATORS_OPTIONS.find((i) => i.value === logical)?.label;
};

const handleChangeSubRuleItem = (val, idx) => {
  set(ruleItem.value, ['nodes', idx], val);
};

const handleAddRuleItem = debounce(() => {
  ruleItem.value.nodes.push(getDefaultRuleItem());
}, DEBOUNCE_TIME);

const handleAddBaseForm = debounce(() => {
  ruleItem.value.nodes.push(getDefaultRuleCondition());
}, DEBOUNCE_TIME);

const handleDeleteSubRuleItem = (subIdx) => {
  ruleItem.value.nodes.splice(subIdx, 1);
};

const handleDeleteRuleItemCallback = (target, idx) => {
  target.splice(idx, 1);
};

const handleDeleteRuleItem = () => {
  emit('delete', handleDeleteRuleItemCallback);
};

const validate = async () => {
  const validArr = [];
  if (conditionRef.value?.length) {
    validArr.push(...conditionRef.value.map((item) => item.validate()));
  }
  if (formRef.value?.length) {
    validArr.push(...formRef.value.map((item) => item.validate()));
  }
  return await Promise.all(validArr);
};

defineExpose({
  validate,
});
</script>
<style lang="less" module>
@import '@/styles/variable.less';

.ruleContainer {
  display: flex;

  .orAndSelectContainer {
    display: flex;
    align-items: center;

    .orAndSelect {
      width: 60px;
    }
  }

  .ruleItemContainer {
    width: 100%;
    display: flex;
    align-items: center;
    margin-left: 12px;
  }
}

.verticalDivider {
  width: 12px;
  height: auto;
  margin: 14px 0;
  border: 2px solid @border-primary-color-split;
  border-right: none;
  border-radius: 8px;
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.operator {
  display: inline-block;
  width: 24px;
  height: 24px;
  line-height: 24px;
  box-shadow: 0 1px 4px 0 rgba(0, 0, 0, 0.13);
  border-radius: 4px;
  text-align: center;
  font-size: 14px;
  color: @primary-color;
  font-weight: bold;
  padding: 0 3px;
  background-color: #fff;
  z-index: 99;
  position: relative;
}

.line {
  width: 100%;
  display: flex;
  gap: 4px;
  align-items: center;
  padding-right: @layout-padding;

  .inputGroup {
    flex: 1;
  }
}

.rowButton {
  display: flex;
  padding-top: 4px;
}

.buttonGroup {
  padding-left: 8px;
}
</style>
