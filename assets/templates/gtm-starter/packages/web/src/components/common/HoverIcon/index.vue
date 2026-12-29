<template>
  <div
    :class="['icon-wrapper', { 'icon-wrapper--with-title': title }]"
    :style="{ height: wrapperSize + 'px' }"
    :title="tooltip || undefined"
    @click="handleClick"
  >
    <div class="icon-inner" :style="{ width: wrapperSize + 'px', height: wrapperSize + 'px' }">
      <SvgImg :name="name" :size="iconSize" />
    </div>
    <span v-if="title" class="icon-title">{{ title }}</span>
  </div>
</template>

<script lang="ts" setup>
defineProps({
  name: {
    type: String,
    required: true,
  },
  iconSize: {
    type: Number,
    default: 16,
  },
  wrapperSize: {
    type: Number,
    default: 24,
  },
  title: {
    type: String,
    default: '',
  },
  tooltip: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['click']);

const handleClick = () => {
  emit('click');
};
</script>

<style lang="less" scoped>
.icon-wrapper {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  &:hover {
    background-color: white;
  }
}

.icon-wrapper--with-title {
  gap: 2px;
  padding: 0 4px;

  &:hover {
    background-color: white;
  }
  .icon-inner {
    justify-content: flex-start;
  }
}

.icon-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 4px;
}

.icon-title {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  line-height: 1;
  margin-left: -6px;
}
</style>
