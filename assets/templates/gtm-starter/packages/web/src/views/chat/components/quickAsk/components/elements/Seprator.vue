<template>
  <div :class="[$style.seprator]" :style="{ color: color }">|</div>
</template>

<script setup lang="ts">
defineProps({
  color: {
    type: String,
    default: '#C2C6CD',
  },
});
</script>

<style lang="less" module>
.seprator {
  margin: 0 8px;
  font-size: 12px;
}
</style>
