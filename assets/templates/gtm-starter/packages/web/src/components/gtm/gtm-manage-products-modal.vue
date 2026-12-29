<template>
  <gtm-modal divided :show="show" title="管理重点产品" size="md" @update:show="emit('update:show', $event)">
    <!-- 筛选：品类 / 品类细分 / 品牌 -->
    <div :class="$style.form">
      <div :class="$style.field">
        <span :class="$style.label">品类</span>
        <n-select
          v-model:value="category"
          :options="categoryOptions"
          placeholder="请选择"
          aria-label="品类"
          @update:value="handleCategoryChange"
        />
      </div>
      <div :class="$style.field">
        <span :class="$style.label">品类细分</span>
        <n-select
          v-model:value="subCategories"
          :options="subCategoryOptions"
          multiple
          clearable
          max-tag-count="responsive"
          placeholder="全部"
          aria-label="品类细分"
        />
      </div>
      <div :class="$style.field">
        <span :class="$style.label">品牌</span>
        <n-select
          v-model:value="brands"
          :options="brandOptions"
          multiple
          clearable
          max-tag-count="responsive"
          placeholder="全部"
          aria-label="品牌"
        />
      </div>
      <!-- 型号搜索：输入后联想，点击「添加」加入已选 -->
      <div :class="[$style.field, $style.wide]">
        <span :class="$style.label">型号搜索</span>
        <n-auto-complete
          v-model:value="keyword"
          :options="searchOptions"
          :render-label="renderOption"
          :menu-props="{ class: $style.menu }"
          :get-show="() => !!keyword.trim()"
          @select="handleSelect"
        >
          <template #default="{ handleInput, handleBlur, handleFocus, value }">
            <n-input
              :value="value"
              placeholder="请输入"
              @input="handleInput"
              @focus="handleFocus"
              @blur="handleBlur"
            >
              <template #suffix>
                <n-icon><search /></n-icon>
              </template>
            </n-input>
          </template>
        </n-auto-complete>
      </div>
    </div>
    <!-- 已选型号 -->
    <div :class="$style.selected">
      <span :class="$style.label">已选型号（{{ picked.length }}/{{ max }}）</span>
      <div v-if="picked.length" :class="$style.tags">
        <n-tag
          v-for="name in picked"
          :key="name"
          closable
          :bordered="false"
          :color="TAG_COLOR"
          :theme-overrides="TAG_THEME"
          @close="handleRemove(name)"
        >
          {{ name }}
        </n-tag>
      </div>
      <gtm-empty v-else :class="$style.empty" />
    </div>
    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button type="primary" @click="handleConfirm">确认</n-button>
    </template>
  </gtm-modal>
</template>
<script setup lang="ts">
/*
 * @Description: 管理重点产品弹窗（重点产品表现 / 每日重点工作共用，Figma 117:74019 / 119:74373；PRD 5.5.3）：
 *   品类 / 品类细分 / 品牌筛选 + 型号搜索联想添加 + 已选型号（紫色标签可移除）；上限由 max 控制（重点产品表现 100、每日重点工作 3），确认时至少保留 1 个
 */
import { computed, h, nextTick, ref, useCssModule, watch } from 'vue';
import type { VNodeChild } from 'vue';
import { NAutoComplete, NButton, NIcon, NInput, NSelect, NTag, useMessage } from 'naive-ui';
import type { AutoCompleteOption, TagProps } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { Search } from '@vicons/carbon';
import { KEY_MODEL_MAX } from '@chatbi/shared/api/gtm';
import { CATEGORY_TREE } from '@chatbi/shared/constants/gtm';
import type { IKeyModelOption } from '@chatbi/shared/types/gtm-pages';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmModal from '@/components/gtm/gtm-modal.vue';
interface Props {
  show: boolean; // 是否显示
  options: IKeyModelOption[]; // 可选型号字典
  selected: string[]; // 当前已选型号
  max?: number; // 可选上限
}
// 已选型号标签配色（浅紫底 / 紫字）
const TAG_COLOR = { color: C.purpleBg, textColor: C.purple, borderColor: 'transparent' };
// 已选型号标签删除图标：与文字同色（color 属性不控制关闭图标，需主题覆盖）
const TAG_THEME: TagProps['themeOverrides'] = {
  closeIconColor: TAG_COLOR.textColor,
  closeIconColorHover: TAG_COLOR.textColor,
  closeIconColorPressed: TAG_COLOR.textColor,
};
const props = withDefaults(defineProps<Props>(), { max: KEY_MODEL_MAX });
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', models: string[]): void;
}>();
const style = useCssModule();
const message = useMessage();
const category = ref('电视');
const subCategories = ref<string[]>([]);
const brands = ref<string[]>([]);
// 搜索关键字
const keyword = ref('');
// 弹窗内临时已选（确认后才生效）
const picked = ref<string[]>([]);
const categoryOptions = CATEGORY_TREE.map((item) => ({ label: item.label, value: item.value }));
// 品类细分：随品类联动
const subCategoryOptions = computed(() => {
  const node = CATEGORY_TREE.find((item) => item.value === category.value);
  return (node?.children || []).map((name) => ({ label: name, value: name }));
});
// 当前品类（及细分）下的型号
const scoped = computed(() =>
  props.options.filter(
    (item) =>
      item.category === category.value && (!subCategories.value.length || subCategories.value.includes(item.subCategory)),
  ),
);
// 品牌：随品类 / 细分联动
const brandOptions = computed(() =>
  Array.from(new Set(scoped.value.map((item) => item.brand))).map((name) => ({ label: name, value: name })),
);
// 联想项：按品牌与关键字筛选，已选的不再出现
const searchOptions = computed<AutoCompleteOption[]>(() => {
  const text = keyword.value.trim().toLowerCase();
  if (!text) {
    return [];
  }
  return scoped.value
    .filter(
      (item) =>
        (!brands.value.length || brands.value.includes(item.brand)) &&
        item.name.toLowerCase().includes(text) &&
        !picked.value.includes(item.name),
    )
    .map((item) => ({ label: item.name, value: item.name }));
});
// 每次打开：带入已选型号并重置筛选
watch(
  () => props.show,
  (show) => {
    if (show) {
      picked.value = [...props.selected];
      subCategories.value = [];
      brands.value = [];
      keyword.value = '';
    }
  },
);
/**
 * 联想项渲染：型号 + 右侧「添加」
 * @param {AutoCompleteOption} option 联想项
 * @returns {VNodeChild} 渲染结果
 */
function renderOption(option: AutoCompleteOption): VNodeChild {
  return h('div', { class: style.option }, [
    h('span', String(option.label ?? '')),
    h('span', { class: style.optionAdd }, '添加'),
  ]);
}
/**
 * 切换品类：清空不兼容的细分、品牌与关键字
 */
function handleCategoryChange(): void {
  subCategories.value = [];
  brands.value = [];
  keyword.value = '';
}
/**
 * 选中联想项：加入已选型号（超出上限提示）
 * @param {string | number} value 型号
 */
function handleSelect(value: string | number): void {
  const name = String(value);
  if (!picked.value.includes(name)) {
    if (picked.value.length >= props.max) {
      message.warning(`最多可添加 ${props.max} 个重点产品`);
    } else {
      picked.value = [...picked.value, name];
      message.success(`已添加${name}型号`);
    }
  }
  // 选中后 n-auto-complete 会把值回填到输入框，等其完成后清空
  nextTick(() => {
    keyword.value = '';
  });
}
/**
 * 删除型号
 * @param {string} name 型号
 */
function handleRemove(name: string): void {
  picked.value = picked.value.filter((item) => item !== name);
}
/**
 * 确认：至少保留 1 个重点产品
 */
function handleConfirm(): void {
  if (!picked.value.length) {
    message.warning('请至少选择 1 个重点产品');
    return;
  }
  emit('confirm', picked.value);
  emit('update:show', false);
}
</script>
<style module lang="less">
.form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.wide {
  grid-column: 1 / -1;
}
.label {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
}
.selected {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.empty {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 140px;
}
// 联想下拉：选项内容默认按文字宽度收缩，撑满整行后「添加」才能居右
.menu :global(.n-base-select-option__content) {
  flex: 1;
  min-width: 0;
}
// 联想项：型号 + 右侧「添加」
.option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}
.optionAdd {
  font-size: @gtm-font-14;
  color: @gtm-primary;
}
</style>
