<template>
  <div :class="$style.dataFrom">
    <table :class="$style.dataTable">
      <tbody>
        <tr v-for="(item, key) in dataFrom" :key="key">
          <td :class="$style.label">{{ key }}</td>
          <td :class="$style.value">{{ item }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import TextDataPromise from '@chatbi/shared/utils/text/index';
const dataFrom = ref<Record<string, string>>({});
onMounted(async () => {
  const TextData = await TextDataPromise;
  dataFrom.value = TextData.dataSources['1'] || TextData.dataSources;
});
</script>

<style lang="less" module>
.dataFrom {
  padding: 0 4px 90px;
}

.dataTable {
  width: 100%;
  border-collapse: collapse;
  background: @content-background;
  border-radius: 8px;
  overflow: hidden;

  tr {
    border-bottom: 1px solid @white;

    &:last-child {
      border-bottom: none;
    }
  }

  td {
    padding: 12px 16px;
    font-size: 14px;
  }

  .label {
    width: 30%;
    font-weight: 400;
    color: #333333;
    background: @content-background;
  }

  .value {
    font-weight: 400;
    color: #333333;
    background: @content-background;
    border-left: 1px solid @white;
  }
}
</style>
