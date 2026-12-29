<template>
  <gtm-modal :show="show" :title="`${row?.brand || ''} ${row?.model || ''} · 竞品百科`" size="md" @update:show="emit('update:show', $event)">
    <gtm-launch-encyclopedia v-if="row" :row="row" />
    <template #footer>
      <n-button type="primary" @click="row && emit('ask', row)">
        <template #icon>
          <icon-message :size="14" />
        </template>
        AI追问
      </n-button>
      <n-button @click="emit('update:show', false)">关闭</n-button>
    </template>
  </gtm-modal>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品百科弹窗（竞品上新提醒）：内容见 gtm-launch-encyclopedia；底部「AI追问」带着竞品型号跳转对话框、「关闭」
 */
import { NButton } from 'naive-ui';
import { IconMessage } from '@arco-design/web-vue/es/icon';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmLaunchEncyclopedia from '@/components/gtm/gtm-launch-encyclopedia.vue';
import GtmModal from '@/components/gtm/gtm-modal.vue';
interface Props {
  show: boolean; // 是否显示
  row: ILaunchRow | null; // 当前竞品
}
defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'ask', row: ILaunchRow): void;
}>();
</script>
