<template>
  <div :class="$style.page">
    <van-pull-refresh v-model="refreshing" :class="$style.refresh" @refresh="handleRefresh">
      <van-list
        v-model:loading="loading"
        v-model:error="hasError"
        :finished="finished"
        finished-text="没有更多了"
        error-text="加载失败，点击重试"
        @load="loadMore"
      >
        <button v-for="item in list" :key="item.id" type="button" :class="$style.item" @click="openSession(item.id)">
          <van-icon name="chat-o" size="18" :class="$style.icon" />
          <span :class="$style.title">{{ item.title }}</span>
          <span :class="$style.time">{{ formatTime(item.updatedAt, 'MM/DD HH:mm') }}</span>
        </button>
      </van-list>
      <!-- 空状态：覆盖整个列表区并垂直居中 -->
      <div v-if="finished && !list.length" :class="$style.empty">
        <gtm-empty />
      </div>
    </van-pull-refresh>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端历史对话：下拉刷新 + 上滑加载更多，点击条目恢复会话上下文
 */
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { getSessionPageApi } from '@chatbi/shared/api/gtm';
import { DEFAULT_PAGE_SIZE, GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';

defineOptions({ name: 'GtmHistory' });

const router = useRouter();

// 会话列表
const list = ref<IChatSession[]>([]);
// 已加载页码
const pageNum = ref(0);
// 加载中（van-list 控制）
const loading = ref(false);
// 是否加载失败
const hasError = ref(false);
// 是否已全部加载
const finished = ref(false);
// 下拉刷新中
const refreshing = ref(false);

/**
 * 加载下一页
 * @returns {Promise<void>} 完成
 */
async function loadMore(): Promise<void> {
  try {
    const res = await getSessionPageApi(pageNum.value + 1, DEFAULT_PAGE_SIZE);
    pageNum.value += 1;
    list.value = [...list.value, ...res.list];
    finished.value = list.value.length >= res.total || !res.list.length;
  } catch (error) {
    hasError.value = true;
  } finally {
    loading.value = false;
  }
}

/**
 * 下拉刷新：从第一页重新加载
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  list.value = [];
  pageNum.value = 0;
  finished.value = false;
  hasError.value = false;
  loading.value = true;
  await loadMore();
  refreshing.value = false;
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
.page {
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.refresh {
  position: relative;
  min-height: 100%;
}

// 空状态浮层：占满列表区，不拦截下拉刷新手势
.empty {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 14px 16px;
  text-align: left;
  background: @gtm-white;
  border: none;
  border-bottom: 1px solid @gtm-border-2;

  &:active {
    background: @gtm-fill-2;
  }
}

.icon {
  flex-shrink: 0;
  color: @gtm-primary;
}

.title {
  flex: 1;
  min-width: 0;
  .text-ellipsis();
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}

.time {
  flex-shrink: 0;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
</style>
