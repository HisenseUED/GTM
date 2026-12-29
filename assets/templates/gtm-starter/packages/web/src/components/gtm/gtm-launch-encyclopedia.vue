<template>
  <!-- 竞品百科内容（PRD V1.1 5.6.3）：型号与核心规格 / 近一周销量·销售额·均价 / 产品信息（含店铺链接）/ 对我品的影响判断 -->
  <div :class="$style.content">
    <header :class="$style.head">
      <div :class="$style.info">
        <div :class="$style.name">{{ row.model }}</div>
        <div :class="$style.sub">{{ row.sub }}</div>
      </div>
      <span :class="$style.tag">新品首发</span>
    </header>
    <div :class="$style.metrics">
      <div :class="$style.metric">
        <span>近一周销量</span>
        <b>{{ formatNumber(week.units) }} 台</b>
      </div>
      <div :class="$style.metric">
        <span>近一周销售额</span>
        <b>¥{{ week.amount.toFixed(1) }} 万</b>
      </div>
      <div :class="$style.metric">
        <span>近一周均价</span>
        <b>{{ formatPrice(week.avgPrice) }}</b>
      </div>
    </div>
    <section :class="$style.section">
      <div :class="$style.sectionTitle">产品信息</div>
      <div :class="$style.specGrid">
        <div><span>品牌</span><b>{{ row.brand }}</b></div>
        <div><span>产品型号</span><b>{{ row.model }}</b></div>
        <div><span>品类</span><b>{{ row.category }}</b></div>
        <div><span>市场定位</span><b>{{ row.position }}</b></div>
      </div>
      <!-- 产品信息下方：来源店铺跳转链接（链接文字为来源渠道） -->
      <gtm-shop-link :shop-name="row.channel" :shop-url="row.shopUrl" />
    </section>
    <section :class="$style.section">
      <div :class="$style.sectionTitle">对我品的影响判断</div>
      <div :class="$style.impact">{{ row.impact }}</div>
    </section>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品百科内容（PC 弹窗用）
 */
import { computed } from 'vue';
import { getLaunchWeekMetrics } from '@chatbi/shared/api/gtm';
import { formatNumber, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmShopLink from './gtm-shop-link.vue';

interface Props {
  row: ILaunchRow; // 当前竞品
}

const props = defineProps<Props>();
// 近一周指标
const week = computed(() => getLaunchWeekMetrics(props.row));
</script>
<style module lang="less">
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: @gtm-font-24;
  font-weight: 600;
  line-height: 32px;
  color: @gtm-text-1;
}

.sub {
  margin-top: 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

// 新品首发：品牌浅底胶囊
.tag {
  flex-shrink: 0;
  padding: 4px 12px;
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-primary;
  background: @gtm-primary-bg-10;
  border-radius: 999px;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.metric {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 20px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;

  span {
    font-size: @gtm-font-14;
    color: @gtm-text-2;
  }

  b {
    font-size: @gtm-font-20;
    font-weight: 600;
    color: @gtm-text-1;
  }
}

.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sectionTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.specGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;

  div {
    display: flex;
    gap: 16px;
    font-size: @gtm-font-14;
  }

  span {
    flex-shrink: 0;
    width: 64px;
    color: @gtm-text-2;
  }

  b {
    font-weight: 600;
    color: @gtm-text-1;
  }
}

// 对我品的影响判断：灰底
.impact {
  padding: 16px 20px;
  font-size: @gtm-font-14;
  line-height: 24px;
  color: @gtm-text-1;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}
</style>
