<template>
  <!-- 竞品百科页（与 PC 竞品百科弹窗一致）：型号与定位 / 近一周销量·销售额·均价 / 产品信息（含店铺链接）/ 对我品的影响判断 / 底部 AI 追问 -->
  <div :class="$style.page">
    <div :class="$style.body">
      <gtm-state :loading="loading" :error="error" :error-text="LOAD_FAILED" @retry="load">
        <div v-if="row" :class="$style.content">
          <!-- 头部：型号、副标题、新品首发 -->
          <header :class="$style.head">
            <div :class="$style.info">
              <div :class="$style.name">{{ row.brand }} {{ row.model }}</div>
              <div :class="$style.sub">{{ row.sub }}</div>
            </div>
            <span :class="$style.tag">新品首发</span>
          </header>
          <!-- 指标卡：近一周 -->
          <div :class="$style.metrics">
            <div :class="$style.metric">
              <span :class="$style.metricLabel">近一周销量</span>
              <span :class="$style.metricValue">{{ formatNumber(week.units) }} 台</span>
            </div>
            <div :class="$style.metric">
              <span :class="$style.metricLabel">近一周销售额</span>
              <span :class="$style.metricValue">¥{{ week.amount.toFixed(1) }} 万</span>
            </div>
            <div :class="$style.metric">
              <span :class="$style.metricLabel">近一周均价</span>
              <span :class="$style.metricValue">{{ formatPrice(week.avgPrice) }}</span>
            </div>
          </div>
          <!-- 产品信息 -->
          <section :class="$style.card">
            <h3 :class="$style.blockTitle">产品信息</h3>
            <dl :class="$style.specs">
              <dt>品牌</dt>
              <dd>{{ row.brand }}</dd>
              <dt>产品型号</dt>
              <dd>{{ row.model }}</dd>
              <dt>品类</dt>
              <dd>{{ row.category }}</dd>
              <dt>市场定位</dt>
              <dd>{{ row.position }}</dd>
            </dl>
            <!-- 来源店铺跳转链接（链接文字为来源渠道） -->
            <gtm-shop-link :shop-name="row.channel" :shop-url="row.shopUrl" />
          </section>
          <!-- 对我品的影响判断 -->
          <section :class="$style.card">
            <h3 :class="$style.blockTitle">对我品的影响判断</h3>
            <div :class="$style.impact">{{ row.impact }}</div>
          </section>
        </div>
      </gtm-state>
    </div>
    <!-- 底部 AI 追问 -->
    <footer :class="$style.footer">
      <van-button block round type="primary" :disabled="!row" @click="handleAsk"> AI追问 </van-button>
    </footer>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品百科页（路由页）：由竞品上新提醒 / 每日重点工作通过路由 query.id 进入后加载；底部 AI 追问
 */
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getLaunchDetailApi, getLaunchWeekMetrics } from '@chatbi/shared/api/gtm';
import { formatNumber, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmShopLink from '@/components/gtm/gtm-shop-link.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';

// 加载失败提示
const LOAD_FAILED = '加载失败，请刷新后重试';

const route = useRoute();
const { askAi } = useGtmAsk();
// 当前竞品
const row = ref<ILaunchRow | null>(null);
// 加载中
const loading = ref(false);
// 错误
const error = ref('');
// 近一周指标
const week = computed(() => (row.value ? getLaunchWeekMetrics(row.value) : { units: 0, amount: 0, avgPrice: null }));
// 进入或 id 变化时加载
watch(() => route.query.id, load, { immediate: true });
/**
 * 按 query.id 加载竞品；缺少 id 时提示失败
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  const id = typeof route.query.id === 'string' ? route.query.id : '';
  row.value = null;
  error.value = '';
  if (!id) {
    error.value = LOAD_FAILED;
    return;
  }
  loading.value = true;
  try {
    row.value = await getLaunchDetailApi(id);
  } catch (err) {
    error.value = LOAD_FAILED;
  } finally {
    loading.value = false;
  }
}
/**
 * AI 追问：带着竞品型号跳转对话
 */
function handleAsk(): void {
  if (!row.value) {
    return;
  }
  askAi(`请分析 ${row.value.brand} ${row.value.model} 这款竞品新品对我品的影响，包括销量冲击、价格带竞争和差异化建议`);
}
</script>
<style module lang="less">
// 无顶栏：顶部避让安全区
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-top: env(safe-area-inset-top);
}
.body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
// 底部按钮：避让安全区
.footer {
  flex-shrink: 0;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
}
.content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}
.head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 0 4px;
}
.info {
  flex: 1;
  min-width: 0;
}
.name {
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
}
.sub {
  margin-top: 2px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
// 新品首发：品牌浅底胶囊
.tag {
  flex-shrink: 0;
  padding: 2px 10px;
  font-size: @gtm-font-12;
  font-weight: 600;
  line-height: 20px;
  color: @gtm-primary;
  background: @gtm-primary-bg-10;
  border-radius: 999px;
}
// 指标卡：白底圆角 12 / 三列
.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.metric {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.metricLabel {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}
.metricValue {
  .text-ellipsis();
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
}
// 区块卡：白底圆角 12
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.blockTitle {
  margin: 0;
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}
.specs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 16px;
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  dt {
    color: @gtm-text-2;
  }
  dd {
    margin: 0;
    font-weight: 600;
    color: @gtm-text-1;
  }
}
// 对我品的影响判断：灰底
.impact {
  padding: 12px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}
</style>
