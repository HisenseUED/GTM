<template>
  <div class="dashboard-component" id="step-result">
    <!-- 第一行：标题 + 总销售额 -->
    <div class="first-row">
      <div v-if="dataSource.title" class="title">
        <span>{{ dataSource.title }}</span>
        <SvgImg v-if="showExplainIcon" @click="showTitleExplain" name="ico-ask" :size="16" />
      </div>

      <div class="total">
        <span>{{ dataSource.total }}</span
        ><span class="unit">{{ dataSource.unit ? dataSource.unit : '' }}</span>
      </div>
    </div>
    <!-- 第二行：同比、环比、完成率 -->
    <div class="stats-row" v-if="groupedAdditional.length">
      <div v-for="(group, groupIndex) in groupedAdditional" :key="groupIndex" class="stats-group">
        <div v-for="(item, itemIndex) in group" :key="itemIndex" class="stats-item">
          <div class="stats-label">
            <span>{{ item.label }}</span>
            <SvgImg v-if="showExplainIcon" @click="showItemExplain(item, 1)" name="ico-ask" :size="16" />
          </div>
          <div
            class="stats-value"
            :class="{
              up: item.trend === 'up' || item.trend === 'up-no-arrow',
              down: item.trend === 'down' || item.trend === 'down-no-arrow',
              noArrowColor: item.trend === 'no-arrow-color',
            }"
          >
            <span v-if="item.trend == 'flat'">持平</span>
            <div v-else style="width: 100%">
              <span class="value-wrapper">
                <!-- 带符号数字和箭头包裹在一起 -->
                <span class="value-number">
                  <span style="word-break: break-all">{{ splitNumberPrefix(item)[1] }}</span>
                  <SvgImg v-if="item.trend === 'down'" name="ico-down" :size="12" />
                  <SvgImg v-if="item.trend === 'up'" name="ico-up" :size="12" />
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useCardData } from '@chatbi/shared/composables/useCardData';
import SvgImg from '@/components/common/SvgImg/index.vue';

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
  showExplainIcon: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(['show-explain']);

const { dataSource, groupedAdditional, splitNumberPrefix, showTitleExplain, showItemExplain } = useCardData(
  props.data,
  emit,
);
</script>

<style scoped lang="less">
.dashboard-component {
  width: 100%;
  padding: @space-m @space-10;
}
.first-row {
  .flex-auto(row,center,center,16.5px);
}
.title {
  .text-font(16px,#000000,normal,600);
	.flex-auto(row,center,center,4px);
}
.total {
  .text-font(20px,#000000,normal,600);
}

.stats-row {
  margin-top: 13px;
  display: flex;
  justify-content: flex-start;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 18px;
  overflow-x: auto;
  font-size: 14px;
  color: #8b8d92;
}
.stats-group {
  height: 126px;
  width: calc(33.33% - 12px);
  flex-shrink: 0;
  // padding:16px;
  gap: 12px;
  border-radius: 8px;
  justify-content: center;
  border: 1px solid @common-gray;
  box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.1);
}
.stats-item {
  /* 指标全称展示后 label 变长：stretch + width:100% 让子元素充满可用宽度，
     配合 min-width:0 与 span ellipsis 实现超长截断（与移动端 MobileCard 一致） */
  .flex-auto(column,center,stretch,0);
  width: 100%;
}

.stats-group {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stats-label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  line-height: 17px;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  svg {
    flex-shrink: 0;
  }
}
.stats-value {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  line-height: 20px;
}
.value-wrapper {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  flex-wrap: wrap;
}
.value-number {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
}
.up {
  color: @grow-color;
}
.down {
  color: @down-color;
}
</style>
