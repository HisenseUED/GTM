<template>
  <div :class="[$style.sectionTitle, { [$style.required]: required }]">
    <div>{{ title }}</div>
    <div v-if="required" :class="$style.requiredMark">*</div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  title: {
    type: String,
    required: true,
  },
  required: {
    type: Boolean,
    default: false,
  },
});
</script>

<style lang="less" module>
.sectionTitle {
  font-weight: 500;
  font-size: 14px;
  color: @text-color-light;
  display: flex;
  gap: 1px;
  align-items: center;
  .requiredMark {
    color: @delete-color;
  }
}
</style>
