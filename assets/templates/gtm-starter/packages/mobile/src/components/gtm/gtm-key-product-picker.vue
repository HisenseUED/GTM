<template>
  <!-- 管理重点产品（页面，重点产品表现 / 每日重点工作共用）：搜索 → 品类 Tab → 品类细分 → 型号勾选列表 → 底部「已选 N/上限 ⌃ | 取消 | 确认」 -->
  <van-popup
    :show="show"
    position="right"
    teleport="body"
    :style="{ width: '100%', height: '100%' }"
    :class="$style.popup"
    @update:show="emit('update:show', $event)"
  >
    <van-nav-bar title="管理重点产品" left-arrow :border="false" @click-left="emit('update:show', false)" />
    <!-- 搜索 -->
    <div :class="$style.searchWrap">
      <gtm-search-bar v-model="keyword" plain placeholder="请输入型号关键字搜索" />
    </div>
    <!-- 一级：品类 -->
    <div :class="$style.tabs" role="tablist" aria-label="品类">
      <button
        v-for="item in categories"
        :key="item"
        type="button"
        role="tab"
        :aria-selected="item === category"
        :class="[$style.tab, item === category && $style.tabActive]"
        @click="handleCategory(item)"
      >
        {{ item }}
      </button>
    </div>
    <!-- 二级：品类细分 -->
    <div :class="$style.subs" role="tablist" aria-label="品类细分">
      <button
        v-for="item in subCategoryOptions"
        :key="item.value"
        type="button"
        role="tab"
        :aria-selected="item.value === subCategory"
        :class="[$style.sub, item.value === subCategory && $style.subActive]"
        @click="subCategory = item.value"
      >
        {{ item.label }}
      </button>
    </div>
    <!-- 型号列表（白色卡片，勾选） -->
    <div :class="$style.content">
      <ul v-if="list.length" :class="$style.list">
        <li v-for="item in list" :key="item.name" :class="$style.item" @click="toggle(item.name)">
          <gtm-checkbox :checked="isPicked(item.name)" />
          <span :class="$style.info">
            <span :class="$style.name">{{ item.name }}</span>
          </span>
        </li>
      </ul>
      <gtm-empty v-else />
    </div>
    <!-- 底部栏：已选入口（左）+ 取消 + 确认 -->
    <footer :class="$style.footer">
      <button type="button" :class="$style.selectedBtn" :aria-expanded="selectedVisible" @click="selectedVisible = true">
        已选：{{ picked.length }}/{{ max }}
        <icon-up :size="14" />
      </button>
      <!-- 取消 / 确认：与底部弹窗一致的 GTM 胶囊按钮（取消描边、确认实心） -->
      <div :class="[$style.actions, 'gtm-sheet-footer']">
        <van-button round :class="$style.actionBtn" @click="emit('update:show', false)">取消</van-button>
        <van-button round type="primary" :class="$style.actionBtn" @click="handleConfirm">确认</van-button>
      </div>
    </footer>
    <!-- 已选型号：底部弹窗展示全部，可逐个删除 / 全部删除 -->
    <gtm-sheet v-model:show="selectedVisible" :title="`已选：${picked.length}/${max}`" gray>
      <ul v-if="picked.length" :class="$style.pickedList">
        <li v-for="name in picked" :key="name" :class="$style.pickedItem">
          <span :class="$style.info">
            <span :class="$style.name">{{ name }}</span>
          </span>
          <button type="button" :class="$style.del" :aria-label="`删除${name}`" @click="toggle(name)">
            <icon-delete :size="16" />
          </button>
        </li>
      </ul>
      <gtm-empty v-else />
      <template #footer>
        <van-button block round :disabled="!picked.length" @click="picked = []">全部删除</van-button>
        <van-button block round type="primary" @click="selectedVisible = false">确定</van-button>
      </template>
    </gtm-sheet>
  </van-popup>
</template>
<script setup lang="ts">
/*
 * @Description: 管理重点产品页（重点产品表现 / 每日重点工作共用）：上限由 max 控制（重点产品表现 100、每日重点工作 3），
 *   不同品类的型号不可混选（切换品类需确认并清空已选），确认时至少保留 1 个
 */
import GtmCheckbox from './gtm-checkbox.vue';
import { computed, ref, watch } from 'vue';
import { showConfirmDialog, showToast } from 'vant';
import { IconDelete, IconUp } from '@arco-design/web-vue/es/icon';
import { ALL_VALUE, CATEGORY_TREE } from '@chatbi/shared/constants/gtm';
import type { IKeyModelOption } from '@chatbi/shared/types/gtm-pages';
import GtmEmpty from './gtm-empty.vue';
import GtmSearchBar from './gtm-search-bar.vue';
import GtmSheet from './gtm-sheet.vue';
interface Props {
  show: boolean; // 是否显示
  options: IKeyModelOption[]; // 型号字典
  selected: string[]; // 当前已选型号（字典名称）
  max: number; // 可选上限
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', names: string[]): void;
}>();
// 品类（取自品类树）/ 当前品类 / 品类细分 / 搜索关键字
const categories = CATEGORY_TREE.map((item) => item.label);
const category = ref('电视');
const subCategory = ref(ALL_VALUE);
const keyword = ref('');
// 页面内临时已选（确认后才生效）
const picked = ref<string[]>([]);
// 已选弹窗
const selectedVisible = ref(false);
// 当前品类下的细分（含「全部细分」）
const subCategoryOptions = computed(() => [
  { label: '全部细分', value: ALL_VALUE },
  ...Array.from(new Set(props.options.filter((item) => item.category === category.value).map((item) => item.subCategory))).map(
    (name) => ({ label: name, value: name }),
  ),
]);
// 当前品类 / 细分 / 关键字下的型号
const list = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  return props.options.filter(
    (item) =>
      item.category === category.value &&
      (subCategory.value === ALL_VALUE || item.subCategory === subCategory.value) &&
      (!text || item.name.toLowerCase().includes(text)),
  );
});
// 每次打开：带入已选型号，品类取第一个已选型号所在品类
watch(
  () => props.show,
  (visible) => {
    if (visible) {
      picked.value = [...props.selected];
      keyword.value = '';
      subCategory.value = ALL_VALUE;
      const first = props.options.find((item) => item.name === picked.value[0]);
      category.value = first?.category || '电视';
    }
  },
);
/**
 * 是否已选
 * @param {string} name 型号
 * @returns {boolean} 是否已选
 */
function isPicked(name: string): boolean {
  return picked.value.includes(name);
}
/**
 * 切换品类：已选型号属于其他品类时，需确认并清空
 * @param {string} value 品类
 * @returns {Promise<void>} 完成
 */
async function handleCategory(value: string): Promise<void> {
  if (value === category.value) {
    return;
  }
  if (picked.value.length) {
    try {
      await showConfirmDialog({ title: '切换品类', message: '不同品类的型号不可混选，切换后将清空已选型号，是否继续？' });
    } catch (error) {
      // 用户取消
      return;
    }
    picked.value = [];
  }
  category.value = value;
  subCategory.value = ALL_VALUE;
}
/**
 * 勾选 / 取消勾选型号（超出上限提示）
 * @param {string} name 型号
 */
function toggle(name: string): void {
  if (isPicked(name)) {
    picked.value = picked.value.filter((item) => item !== name);
    return;
  }
  if (picked.value.length >= props.max) {
    showToast(`最多选择 ${props.max} 个重点产品`);
    return;
  }
  picked.value = [...picked.value, name];
}
/**
 * 确认：至少保留 1 个重点产品
 */
function handleConfirm(): void {
  if (!picked.value.length) {
    showToast('请至少选择 1 个重点产品');
    return;
  }
  emit('confirm', picked.value);
  emit('update:show', false);
}
</script>
<style module lang="less">
// 全屏页：整体灰底，顶部导航白底
.popup {
  display: flex;
  flex-direction: column;
  background: @gtm-fill-1;
}
.searchWrap {
  padding: 8px 16px;
}
// 一级：品类 Tab（均分，选中加粗 + 品牌色下划线）
.tabs {
  display: flex;
  flex-shrink: 0;
  justify-content: space-around;
  padding: 0 16px;
}
.tab {
  position: relative;
  height: 40px;
  padding: 0 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  background: transparent;
  border: none;
}
.tabActive {
  font-weight: 600;
  color: @gtm-primary;
  &::after {
    position: absolute;
    right: 25%;
    bottom: 0;
    left: 25%;
    height: 2px;
    background: @gtm-primary;
    border-radius: 1px;
    content: '';
  }
}
// 二级：品类细分（品牌色小字胶囊，横向滚动）
.subs {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  padding: 8px 16px;
  overflow-x: auto;
  &::-webkit-scrollbar {
    display: none;
  }
}
.sub {
  flex-shrink: 0;
  height: 26px;
  padding: 0 12px;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
  background: @gtm-white;
  border: none;
  border-radius: 13px;
}
.subActive {
  font-weight: 600;
  color: @gtm-primary;
  background: @gtm-primary-bg-10;
}
.content {
  flex: 1;
  min-height: 0;
  padding: 0 16px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
// 型号列表：白色圆角卡片，行间分割线
.list {
  margin: 0;
  padding: 0 12px;
  list-style: none;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
}
.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.name {
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}
// 底部栏：左「已选」入口，右取消 / 确认
.footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 16px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
}
.selectedBtn {
  display: inline-flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  padding: 0;
  font-size: @gtm-font-14;
  color: @gtm-primary;
  text-align: left;
  background: none;
  border: none;
}
.actions {
  display: flex;
  gap: 12px;
  // 胶囊按钮规格同 gtm-sheet 底部按钮
  --van-button-default-height: 44px;
  --van-button-default-font-size: @gtm-font-16;
  --van-button-default-color: @gtm-primary;
  --van-button-default-background: @gtm-white;
  --van-button-default-border-color: @gtm-primary;
  --van-button-primary-color: @gtm-white;
  --van-button-primary-background: @gtm-primary;
  --van-button-primary-border-color: @gtm-primary;
  --van-button-border-width: 0.5px;
  --van-button-radius: 22px;
}
.actionBtn {
  min-width: 88px;
}
// 已选弹窗：白色卡片，右侧删除图标
.pickedList {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.pickedItem {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.del {
  display: inline-flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: @gtm-text-3;
  background: none;
  border: none;
}
</style>
