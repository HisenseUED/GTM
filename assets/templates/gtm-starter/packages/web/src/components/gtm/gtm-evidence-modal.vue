<template>
  <gtm-modal :show="show" :title="detail?.title || (isCompetitor ? '证据链' : '价格详情')" @update:show="emit('update:show', $event)">
    <gtm-state :loading="loading" :error="error" :error-text="GTM_TIPS.evidenceFailed" @retry="load">
      <!-- 我品：价格详情（PRD V1.1 5.3.3）/ 竞品：证据链（PRD V1.1 5.4.3） -->
      <gtm-price-evidence-detail v-if="detail" :detail="detail" :is-competitor="isCompetitor" />
    </gtm-state>

    <template #footer>
      <n-button type="primary" :disabled="!detail" @click="handleAsk"> AI追问 </n-button>
      <n-button @click="emit('update:show', false)">关闭</n-button>
    </template>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 证据链弹窗（我品巡检 / 竞品监控共用）：先打开弹窗再加载数据
 */
import { computed, ref, watch } from 'vue';
import { NButton } from 'naive-ui';
import { getEvidenceApi } from '@chatbi/shared/api/gtm';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import type { IEvidenceDetail, IEvidenceQuery } from '@chatbi/shared/types/gtm';
import GtmModal from './gtm-modal.vue';
import GtmPriceEvidenceDetail from './gtm-price-evidence-detail.vue';
import GtmState from './gtm-state.vue';

interface Props {
  show: boolean; // 是否显示
  query: IEvidenceQuery | null; // 查询参数（scene 区分我品 / 竞品）
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'ask', question: string): void;
}>();

// 证据链详情
const detail = ref<IEvidenceDetail | null>(null);
// 加载中
const loading = ref(false);
// 加载错误
const error = ref('');
// 是否竞品场景
const isCompetitor = computed(() => props.query?.scene === 'competitor');
watch(
  () => props.show,
  (show) => {
    if (show) {
      load();
    }
  },
);

/**
 * 加载证据链
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  if (!props.query) {
    return;
  }
  detail.value = null;
  error.value = '';
  loading.value = true;
  try {
    detail.value = await getEvidenceApi(props.query);
  } catch (err) {
    error.value = GTM_TIPS.evidenceFailed;
  } finally {
    loading.value = false;
  }
}

/**
 * AI 追问：带着型号跳转对话
 */
function handleAsk(): void {
  if (!detail.value) {
    return;
  }
  emit('ask', `${detail.value.model} 在${detail.value.channelShop}的价格是否异常？请分析原因并给出处理建议`);
  emit('update:show', false);
}
</script>
