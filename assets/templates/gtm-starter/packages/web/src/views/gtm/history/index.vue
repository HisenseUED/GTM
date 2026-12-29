<template>
  <gtm-page title="历史对话" desc="查看并恢复历史分析任务与结论，点击可继续对话">
    <gtm-state
      :loading="loading"
      :error="error"
      error-text="加载失败，请重试"
      :empty="!list.length"
      empty-text="暂无历史对话"
      @retry="load"
    >
      <ul :class="$style.list">
        <li v-for="item in list" :key="item.id" :class="$style.item">
          <button type="button" :class="$style.main" @click="openSession(item.id)">
            <n-icon :size="18" :class="$style.icon">
              <chat />
            </n-icon>
            <span :class="$style.title">{{ item.title }}</span>
            <span :class="$style.time">{{ formatTime(item.updatedAt) }}</span>
          </button>
          <n-button size="small" @click="openSession(item.id)"> 继续对话 </n-button>
        </li>
      </ul>
    </gtm-state>
    <div v-if="total" :class="$style.pager">
      <n-pagination
        :page="pageNum"
        :page-size="pageSize"
        :item-count="total"
        :page-sizes="PAGE_SIZES"
        show-size-picker
        @update:page="changePage"
        @update:page-size="changePageSize"
      >
        <template #prefix>共 {{ total }} 条</template>
      </n-pagination>
    </div>
  </gtm-page>
</template>

<script setup lang="ts">
/*
 * @Description: 历史对话记录：全量浏览与翻页，点击条目或「继续对话」恢复会话上下文
 */
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { NButton, NIcon, NPagination } from 'naive-ui';
import { Chat } from '@vicons/carbon';
import { getSessionPageApi } from '@chatbi/shared/api/gtm';
import { DEFAULT_PAGE_SIZE, GTM_ROUTES, PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmState from '@/components/gtm/gtm-state.vue';

defineOptions({ name: 'GtmHistory' });

const router = useRouter();
// 会话列表
const list = ref<IChatSession[]>([]);
// 总数
const total = ref(0);
// 页码
const pageNum = ref(1);
// 每页条数
const pageSize = ref(DEFAULT_PAGE_SIZE);
// 加载中
const loading = ref(false);
// 错误
const error = ref('');

onMounted(() => {
  load();
});

/**
 * 加载会话分页
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const res = await getSessionPageApi(pageNum.value, pageSize.value);
    list.value = res.list;
    total.value = res.total;
  } catch (err) {
    error.value = '加载失败，请重试';
  } finally {
    loading.value = false;
  }
}

/**
 * 切换页码
 * @param {number} page 页码
 */
function changePage(page: number): void {
  pageNum.value = page;
  load();
}

/**
 * 切换每页条数
 * @param {number} size 条数
 */
function changePageSize(size: number): void {
  pageSize.value = size;
  pageNum.value = 1;
  load();
}

/**
 * 打开会话
 * @param {string} id 会话 ID
 */
function openSession(id: string): void {
  router.push({ name: GTM_ROUTES.chat, params: { id } });
}
</script>

<style module lang="less">
.list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}

.item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;

  & + & {
    border-top: 1px solid @gtm-border-2;
  }

  &:hover {
    background: @gtm-fill-1;
  }
}

.main {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 0;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
}

.icon {
  flex-shrink: 0;
  color: @gtm-primary;
}

.title {
  flex: 1;
  .text-ellipsis();
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}

.time {
  flex-shrink: 0;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

.pager {
  display: flex;
  justify-content: flex-end;
}
</style>
