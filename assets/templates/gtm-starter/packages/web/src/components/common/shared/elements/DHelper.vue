<template>
  <a-popover :title="title">
    <template #content>
      <div v-if="multilineText">
        <template v-for="(text, index) in multilineText.split('\n')" :key="index">
          <div>{{ text }}</div>
        </template>
      </div>
      <slot v-else />
    </template>
    <span :class="$style.icon">
      <QuestionCircleOutlined />
    </span>
  </a-popover>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: () => '',
  },
  multilineText: {
    type: String,
    default: () => '',
  },
});
</script>
<script>
export default {
  name: 'JHelper',
};
</script>
<style lang="less" module>
@import '@/styles/variable.less';

.icon {
  margin-left: 8px;
  color: @warning-color;
}
</style>
