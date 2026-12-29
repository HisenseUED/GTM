<template>
  <!-- 证据链页：我品为「价格详情」（PRD V1.1 5.3.3：指标 / 页面与数据证据 / 七日底价趋势 / 价格构成 / 数据信息）；竞品为证据链（含证据链完整性）；底部 AI 追问 -->
  <div :class="$style.page">
    <div :class="$style.body">
      <gtm-state :loading="loading" :error="error" :error-text="GTM_TIPS.evidenceFailed" @retry="load">
        <div v-if="detail" :class="$style.content">
          <!-- 型号 + 渠道店铺 -->
          <div :class="$style.head">
            <span :class="$style.model">{{ detail.model }}</span>
            <span :class="$style.shop">{{ detail.channelShop }}</span>
          </div>
          <!-- 指标卡 -->
          <div :class="[$style.metrics, !isCompetitor && $style.metricsGrid2]">
            <div
              v-for="metric in detail.metrics"
              :key="metric.label"
              :class="[$style.metric, metric.highlight && $style.highlight]"
            >
              <span :class="$style.metricLabel">{{ metric.label }}</span>
              <span :class="$style.metricValue">{{ metric.value }}</span>
            </div>
            <!-- 竞品：最新调价时间（无调价记录显示 --） -->
            <div v-if="isCompetitor" :class="$style.metric">
              <span :class="$style.metricLabel">最新调价时间</span>
              <span :class="[$style.metricValue, $style.metricTime]">{{ detail.latestAdjustTime || '--' }}</span>
            </div>
          </div>
          <!-- 页面与数据证据 -->
          <section :class="$style.section">
            <h3 :class="$style.blockTitle">页面与数据证据</h3>
            <span :class="$style.captureTime">
              SKU链接已存档 · 抓取时间 {{ formatTime(detail.captureTime, isCompetitor ? 'YYYY-MM-DD HH:00' : 'YYYY-MM-DD HH:mm:ss') }}
            </span>
            <div :class="$style.evidence">
              <img v-if="detail.screenshotUrl" :src="detail.screenshotUrl" alt="电商页面截图" :class="$style.screenshot" />
              <span v-else>电商截图存证区域</span>
            </div>
            <!-- PRD V1.1：证据截图下方新增店铺跳转链接 -->
            <gtm-shop-link :shop-name="detail.shopName" :shop-url="detail.shopUrl" />
            <dl v-if="isCompetitor && detail.compositions.length" :class="$style.compositions">
              <template v-for="item in detail.compositions" :key="item.label">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </template>
            </dl>
          </section>
          <!-- 七日底价趋势 -->
          <gtm-evidence-trend
            :points="detail.trend"
            title="七日底价趋势"
            :subtitle="trendSubtitle"
            :series-label="isCompetitor ? '到手价' : '月度底价'"
          />
          <!-- 我品：价格构成 / 数据信息 -->
          <template v-if="!isCompetitor">
            <section :class="$style.section">
              <h3 :class="$style.blockTitle">价格构成</h3>
              <!-- 公式：连续文本，项间仅保留一个空格，空间不足时自然换行 -->
              <p :class="$style.formula">
          页面价格 <b>{{ formatPrice(breakdown.pagePrice) }}</b> − 优惠 / 券 / 补贴 <b>{{ formatPrice(breakdown.discount) }}</b> = 到手价 <b>{{ formatPrice(breakdown.finalPrice) }}</b>
        </p>
            </section>
            <section :class="$style.section">
              <h3 :class="$style.blockTitle">数据信息</h3>
              <div :class="$style.infoCard">
                <p>SKU {{ detail.skuId || '--' }} · 处理状态 {{ detail.processStatusText || '--' }} · 数据快照（打开时）</p>
                <p :class="$style.urlLine">
                  商品链接：<a v-if="productUrl" :href="productUrl" target="_blank" rel="noopener noreferrer">{{
                    productUrl
                  }}</a
                  ><template v-else>--</template>
                </p>
              </div>
            </section>
          </template>
          <!-- 竞品：证据链完整性 -->
          <section v-if="isCompetitor" :class="$style.section">
            <h3 :class="$style.blockTitle">证据链完整性</h3>
            <div :class="$style.checks">
              <span
                v-for="check in detail.checks"
                :key="check.label"
                :class="[$style.check, !check.passed && $style.checkFail]"
              >
                <van-icon :name="check.passed ? 'checked' : 'warning'" size="12" />
                {{ check.label }}
              </span>
            </div>
          </section>
        </div>
      </gtm-state>
    </div>
    <!-- 底部 AI 追问 -->
    <footer :class="$style.footer">
      <van-button block round type="primary" :disabled="!detail" @click="handleAsk"> AI追问 </van-button>
    </footer>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 证据链页（路由页）：由列表页通过路由 query 传入场景 / 记录 ID / 周期，进入后加载；底部 AI 追问
 */
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getEvidenceApi } from '@chatbi/shared/api/gtm';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { formatPrice, formatTime } from '@chatbi/shared/utils/gtm-format';
import { toSafeUrl } from '@chatbi/shared/utils/gtm-url';
import type { IEvidenceDetail, IPriceBreakdown } from '@chatbi/shared/types/gtm';
import GtmEvidenceTrend from '@/components/gtm/gtm-evidence-trend.vue';
import GtmShopLink from '@/components/gtm/gtm-shop-link.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { parseEvidenceQuery } from '@/composables/use-gtm-evidence';

const route = useRoute();
const { askAi } = useGtmAsk();

// 详情
const detail = ref<IEvidenceDetail | null>(null);
// 加载中
const loading = ref(false);
// 错误
const error = ref('');

// 是否竞品场景
const isCompetitor = computed(() => parseEvidenceQuery(route.query)?.scene === 'competitor');
// 七日底价趋势副标题：型号 · 渠道 · 近7日每日最新底价
const trendSubtitle = computed(() =>
  detail.value ? [detail.value.model, detail.value.channel, '近7日每日最新底价'].filter(Boolean).join(' · ') : '',
);
// 我品价格构成（缺失时各项显示 --）
const breakdown = computed<IPriceBreakdown>(
  () => detail.value?.priceBreakdown || { pagePrice: null, discount: null, finalPrice: null },
);
// 我品商品链接（只放行 http / https）
const productUrl = computed(() => toSafeUrl(detail.value?.productUrl));
// 进入或 query 变化时加载
watch(() => route.query, load, { immediate: true });

/**
 * 加载证据链；query 缺失必要参数时提示失败
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  const query = parseEvidenceQuery(route.query);
  detail.value = null;
  error.value = '';
  if (!query) {
    error.value = GTM_TIPS.evidenceFailed;
    return;
  }
  loading.value = true;
  try {
    detail.value = await getEvidenceApi(query);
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
  askAi(`${detail.value.model} 在${detail.value.channelShop}的价格是否异常？请分析原因并给出处理建议`);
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

// 型号 + 渠道店铺
.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 0 4px;
}

// 型号：16px 中粗 / #1D2129
.model {
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 24px;
  color: @gtm-text-1;
}

// 渠道·店铺：14px / #86909C，右对齐
.shop {
  .text-ellipsis();
  min-width: 0;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
  text-align: right;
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
}

// 我品四项指标：两列
.metricsGrid2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: 12px;
}
// 指标名：12px / #4E5969
.metricLabel {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}

// 指标值：20px / #1D2129；异常幅度高亮为红色
.metricValue {
  font-size: 20px;
  line-height: 28px;
  color: @gtm-text-1;
}

.metricTime {
  font-size: @gtm-font-14;
  line-height: 20px;
  word-break: break-all;
}
.highlight .metricValue {
  color: @gtm-danger;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

// 区块标题：16px 中粗
.blockTitle {
  margin: 0;
  padding: 0 4px;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 24px;
  color: @gtm-text-1;
}

.captureTime {
  padding: 0 4px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 截图存证区：青色虚线框 / 浅青底 / 高 260
.evidence {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 260px;
  overflow: hidden;
  font-size: @gtm-font-14;
  color: @gtm-primary-6;
  background: #e0f2f4;
  border: 1px dashed @gtm-primary-5;
  border-radius: @gtm-radius-12;
}

.screenshot {
  max-width: 100%;
  max-height: 100%;
}

// 证据构成：白底圆角 12
.compositions {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 16px;
  margin: 0;
  padding: 12px 16px;
  font-size: @gtm-font-12;
  background: @gtm-white;
  border-radius: @gtm-radius-12;

  dt {
    color: @gtm-text-2;
  }

  dd {
    margin: 0;
    color: @gtm-text-1;
  }
}

// 我品数据信息：白底圆角 12 / 12px
.formula {
  margin: 0;
  padding: 12px 16px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
  b {
    font-weight: 600;
    color: @gtm-text-1;
  }
}
.infoCard {
  padding: 12px 16px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
  p {
    margin: 0;
  }
  a {
    color: @gtm-primary;
    word-break: break-all;
  }
}
.urlLine {
  margin-top: 4px;
}
.checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

// 完整性标签：绿色浅底 / 12px / 圆角 4
.check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-success;
  background: @gtm-success-bg;
  border-radius: @gtm-radius-4;
}

.checkFail {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}
</style>
