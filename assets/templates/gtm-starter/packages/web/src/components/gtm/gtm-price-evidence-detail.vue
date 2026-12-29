<template>
  <!--
    价格证据详情内容（证据链弹窗）
    我品（PRD V1.1 5.3.3）：型号与渠道店铺 / 指标卡 / 页面与数据证据 / 七日底价趋势 / 价格构成 / 数据信息
    竞品（PRD V1.1 5.4.3）：指标卡（当前到手价 / T-1到手价 / 最新调价时间）/ 页面与数据证据 / 七日底价趋势 / 证据链完整性；型号渠道店铺在弹窗标题
  -->
  <div :class="$style.content">
    <div v-if="!isCompetitor" :class="$style.head">
      <span :class="$style.model">{{ detail.model }}</span>
      <span :class="$style.sub">{{ detail.channelShop }}</span>
    </div>
    <!-- 指标卡：我品价差为负标红；竞品末位为最新调价时间（无调价记录显示 --） -->
    <div :class="$style.metrics">
      <div
        v-for="metric in detail.metrics"
        :key="metric.label"
        :class="[$style.metric, metric.highlight && $style.highlight]"
      >
        <span :class="$style.metricLabel">{{ metric.label }}</span>
        <span :class="$style.metricValue">{{ metric.value }}</span>
      </div>
      <div v-if="isCompetitor" :class="$style.metric">
        <span :class="$style.metricLabel">最新调价时间</span>
        <span :class="[$style.metricValue, $style.metricTime]">{{ detail.latestAdjustTime || '--' }}</span>
      </div>
    </div>
    <!-- 页面与数据证据 -->
    <section :class="$style.card">
      <div :class="$style.cardHead">
        <span :class="$style.cardTitle">页面与数据证据</span>
        <span :class="$style.cardSub">SKU链接已存档 · 抓取时间 {{ captureText }}</span>
      </div>
      <div :class="$style.evidence">
        <img v-if="detail.screenshotUrl" :src="detail.screenshotUrl" alt="电商页面截图" :class="$style.screenshot" />
        <span v-else>电商截图存证区域</span>
      </div>
      <!-- 竞品：页面价 / 限时直降 / 叠加平台券 -->
      <div v-if="isCompetitor && detail.compositions.length" :class="$style.compositions">
        <p v-for="item in detail.compositions" :key="item.label" :class="$style.line">
          {{ item.label }}<b>{{ item.value }}</b>
        </p>
      </div>
      <gtm-shop-link :shop-name="detail.shopName" :shop-url="detail.shopUrl" />
    </section>
    <!-- 七日底价趋势 -->
    <section :class="[$style.card, $style.plain]">
      <gtm-evidence-trend
        :points="detail.trend"
        title="七日底价趋势"
        :subtitle="trendSubtitle"
        :series-label="isCompetitor ? '到手价' : '月度底价'"
        stacked
      />
    </section>
    <template v-if="isCompetitor">
      <!-- 证据链完整性 -->
      <section :class="[$style.card, $style.checkCard]">
        <span :class="$style.cardTitle">证据链完整性</span>
        <div :class="$style.checks">
          <span
            v-for="check in detail.checks"
            :key="check.label"
            :class="[$style.check, !check.passed && $style.checkFail]"
          >
            <n-icon :size="12">
              <checkmark-filled v-if="check.passed" />
              <warning-alt-filled v-else />
            </n-icon>
            {{ check.label }}
          </span>
        </div>
      </section>
    </template>
    <template v-else>
      <!-- 价格构成：页面价格 − 优惠 / 券 / 补贴 = 到手价 -->
      <section :class="$style.card">
        <span :class="$style.cardTitle">价格构成</span>
        <!-- 公式：连续文本，项间仅保留一个空格，空间不足时自然换行 -->
        <p :class="$style.formula">
          页面价格 <b>{{ formatPrice(breakdown.pagePrice) }}</b> − 优惠 / 券 / 补贴 <b>{{ formatPrice(breakdown.discount) }}</b> = 到手价 <b>{{ formatPrice(breakdown.finalPrice) }}</b>
        </p>
      </section>
      <!-- 数据信息 -->
      <section :class="$style.card">
        <span :class="$style.cardTitle">数据信息</span>
        <div :class="$style.lines">
          <p :class="$style.line">
            SKU {{ detail.skuId || '--' }} · 处理状态 {{ detail.processStatusText || '--' }} · 数据快照（打开时）
          </p>
          <p :class="$style.line">
            商品链接：<a v-if="productUrl" :href="productUrl" target="_blank" rel="noopener noreferrer" :class="$style.plainLink">{{
              productUrl
            }}</a
            ><template v-else>--</template>
          </p>
        </div>
      </section>
    </template>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 价格证据详情内容（证据链弹窗：我品价格详情 / 竞品证据链共用）
 */
import { computed } from 'vue';
import { NIcon } from 'naive-ui';
import { CheckmarkFilled, WarningAltFilled } from '@vicons/carbon';
import { formatPrice, formatTime } from '@chatbi/shared/utils/gtm-format';
import { toSafeUrl } from '@chatbi/shared/utils/gtm-url';
import type { IEvidenceDetail, IPriceBreakdown } from '@chatbi/shared/types/gtm';
import GtmEvidenceTrend from './gtm-evidence-trend.vue';
import GtmShopLink from './gtm-shop-link.vue';
interface Props {
  detail: IEvidenceDetail; // 证据详情
  isCompetitor?: boolean; // 是否竞品场景
}
const props = withDefaults(defineProps<Props>(), { isCompetitor: false });
// 抓取时间：竞品到小时，我品到秒
const captureText = computed(() =>
  formatTime(props.detail.captureTime, props.isCompetitor ? 'YYYY-MM-DD HH:00' : 'YYYY-MM-DD HH:mm:ss'),
);
// 七日底价趋势副标题：型号 · 渠道 · 近7日每日最新底价
const trendSubtitle = computed(() =>
  [props.detail.model, props.detail.channel, '近7日每日最新底价'].filter(Boolean).join(' · '),
);
// 价格构成（缺失时各项显示 --）
const breakdown = computed<IPriceBreakdown>(
  () => props.detail.priceBreakdown || { pagePrice: null, discount: null, finalPrice: null },
);
// 商品链接（只放行 http / https）
const productUrl = computed(() => toSafeUrl(props.detail.productUrl));
</script>
<style module lang="less">
.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.head {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.model {
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}

.sub {
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

// 指标卡：白底 + 浅边框；价差为负时红色浅底
.metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.metric {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}

.metricLabel {
  font-size: @gtm-font-14;
  color: @gtm-text-2;
}

.metricValue {
  font-size: @gtm-font-24;
  font-weight: 600;
  line-height: 32px;
  color: @gtm-text-1;
}

.highlight {
  background: @gtm-danger-bg-5;
  border-color: rgba(245, 63, 63, 0.2);

  .metricValue {
    color: @gtm-danger;
  }
}

// 分区卡片：浅灰底；趋势卡为白底 + 边框
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: @gtm-fill-1;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}

.plain {
  background: @gtm-white;
}

.cardHead {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cardTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.cardSub {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 截图存证区：青色虚线框 / 浅青底
.evidence {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  overflow: hidden;
  font-size: @gtm-font-14;
  color: @gtm-primary;
  background: @gtm-primary-bg-10;
  border: 1px dashed @gtm-primary;
  border-radius: @gtm-radius-12;
}

.screenshot {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.formula {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  b {
    color: @gtm-text-1;
  }
}
.lines {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.line {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;

  b {
    color: @gtm-text-1;
  }
}

.metricTime {
  font-size: @gtm-font-16;
  line-height: 32px;
}
.compositions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.checkCard {
  flex-direction: row;
  align-items: center;
  gap: 16px;
}
.checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
// 完整性标签：绿色浅底；未通过为橙色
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
.plainLink {
  color: @gtm-primary;
  word-break: break-all;
  text-decoration: none;

  &:hover {
    color: @gtm-primary;
    text-decoration: underline;
  }
}
</style>
