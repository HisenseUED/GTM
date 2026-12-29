<template>
  <div :class="[$style.row, active && $style.rowActive, menuOpen && $style.rowMenuOpen]">
    <!-- 会话标题 -->
    <button type="button" :title="session.title" :class="$style.title" @click="emit('open')">
      {{ session.title }}
    </button>
    <!-- 更多操作：置顶 / 重命名 / 删除 -->
    <n-dropdown trigger="click" placement="bottom-start" :options="options" @select="handleSelect" @update:show="menuOpen = $event">
      <button type="button" aria-label="更多操作" :class="$style.more" @click.stop>
        <n-icon :size="16"><overflow-menu-horizontal /></n-icon>
      </button>
    </n-dropdown>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 侧边栏历史对话单项：标题 + 悬浮「更多」菜单（置顶 / 取消置顶、重命名、删除，菜单项不带图标）
 */
import { computed, h, ref, useCssModule } from 'vue';
import { NDropdown, NIcon } from 'naive-ui';
import type { DropdownOption } from 'naive-ui';
import { OverflowMenuHorizontal } from '@vicons/carbon';
import type { IChatSession } from '@chatbi/shared/types/gtm';
interface Props {
  session: IChatSession; // 会话
  active: boolean; // 是否当前会话
  pinned: boolean; // 是否已置顶
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'open'): void;
  (e: 'pin', pinned: boolean): void;
  (e: 'rename'): void;
  (e: 'delete'): void;
}>();
const style = useCssModule();
// 菜单是否展开（展开时保持「更多」按钮可见）
const menuOpen = ref(false);
// 菜单项
const options = computed<DropdownOption[]>(() => [
  { key: 'pin', label: props.pinned ? '取消置顶' : '置顶' },
  { key: 'rename', label: '重命名' },
  { key: 'delete', label: () => h('span', { class: style.danger }, '删除') },
]);
/**
 * 选择菜单项
 * @param {string} key 菜单项
 */
function handleSelect(key: string): void {
  if (key === 'pin') {
    emit('pin', !props.pinned);
  } else if (key === 'rename') {
    emit('rename');
  } else if (key === 'delete') {
    emit('delete');
  }
}
</script>
<style module lang="less">
.row {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  border-radius: @gtm-radius-8;
  &:hover {
    background: @gtm-fill-3;
  }
}
.rowActive {
  background: @gtm-white;
  box-shadow: @gtm-shadow-1;
  &:hover {
    background: @gtm-white;
  }
}
.rowMenuOpen {
  background: @gtm-fill-3;
}
.title {
  flex: 1;
  min-width: 0;
  padding: 8px;
  .text-ellipsis();
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
}
.rowActive .title {
  color: @gtm-text-1;
}
.more {
  display: none;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  margin-right: 4px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;
  cursor: pointer;
  &:hover {
    background: @gtm-fill-2;
  }
}
.row:hover .more,
.rowMenuOpen .more {
  display: inline-flex;
}
.danger {
  color: @gtm-danger;
}
</style>
