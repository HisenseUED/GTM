<template>
  <!-- 选择处理联系人（Figma 选择处理联系人页）：搜索 + 结果列表，关键字命中高亮，无输入/无结果为空状态 -->
  <gtm-page-popup :show="show" title="选择处理联系人" @update:show="emit('update:show', $event)">
    <template #top>
      <gtm-search-bar v-model="keyword" placeholder="请输入" />
    </template>
    <ul v-if="results.length" :class="$style.list">
      <li v-for="item in results" :key="item.value" :class="$style.item" @click="emit('select', item.value)">
        <template v-for="part in splitByKeyword(item.label)" :key="`${part.hit}-${part.text}`">
          <em v-if="part.hit" :class="$style.hit">{{ part.text }}</em>
          <template v-else>{{ part.text }}</template>
        </template>
      </li>
    </ul>
    <gtm-empty v-else />
  </gtm-page-popup>
</template>

<script setup lang="ts">
/*
 * @Description: 处理联系人选择页：按关键字搜索联系人，点击即选中并返回
 */
import { computed, ref, watch } from 'vue';
import type { IOption } from '@chatbi/shared/types/gtm';
import GtmEmpty from './gtm-empty.vue';
import GtmPagePopup from './gtm-page-popup.vue';
import GtmSearchBar from './gtm-search-bar.vue';

interface Props {
  show: boolean; // 是否显示
  contacts: IOption[]; // 联系人候选
}

interface IKeywordPart {
  text: string; // 文本片段
  hit: boolean; // 是否命中关键字
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'select', value: string): void;
}>();

// 搜索关键字
const keyword = ref('');

// 搜索结果：关键字为空不展示
const results = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  return text ? props.contacts.filter((item) => item.label.toLowerCase().includes(text)) : [];
});

// 每次打开重置搜索
watch(
  () => props.show,
  (visible) => {
    if (visible) {
      keyword.value = '';
    }
  },
);

/**
 * 将文本按关键字拆分，用于高亮命中部分
 * @param {string} text 联系人名称
 * @returns {IKeywordPart[]} 片段列表
 */
function splitByKeyword(text: string): IKeywordPart[] {
  const key = keyword.value.trim();
  const index = key ? text.toLowerCase().indexOf(key.toLowerCase()) : -1;
  if (index < 0) {
    return [{ text, hit: false }];
  }
  return [
    { text: text.slice(0, index), hit: false },
    { text: text.slice(index, index + key.length), hit: true },
    { text: text.slice(index + key.length), hit: false },
  ].filter((part) => part.text);
}
</script>

<style module lang="less">
// 结果列表：透明底（页面 #F7F8FA），左右 16 内边距
.list {
  margin: 0;
  padding: 0 16px;
  list-style: none;
}

// 结果项（Figma 160:58273）：高 40 / 14px 行高 20 / 黑色 / 底部 0.5px 分割线 rgba(229,230,235)
.item {
  display: flex;
  align-items: center;
  height: 40px;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: #000;
  .hairline-bottom(@gtm-border-2);
}

// 命中的关键字：青色 / 字重 500
.hit {
  font-style: normal;
  font-weight: 500;
  color: @gtm-primary-5;
}
</style>
