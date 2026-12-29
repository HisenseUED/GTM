<template>
  <vxe-pager
    :current-page="currentPage"
    :page-size="pageSize"
    :total="total"
    :layouts="mergedLayouts"
    :page-sizes="mergedPageSizes"
    :class="$style.customPager"
    @update:current-page="handlePageChange"
    @update:page-size="handlePageSizeChange"
  >
    <template #total>
      <slot name="total">
        <span :class="$style.pagerTotal">总数：{{ total }}</span>
      </slot>
    </template>
  </vxe-pager>
</template>

<script lang="ts" setup>
/**
 * CustomPager - vxe-pager 分页器封装组件
 * 统一分页器样式与交互规范，内置 "总数：N" 展示及 MasterGo 设计风格
 */

interface Props {
  /** 当前页码 */
  currentPage: number;
  /** 每页条数 */
  pageSize: number;
  /** 数据总条数 */
  total: number;
  /** 布局组件排列，默认 Total 在前 */
  layouts?: string[];
  /** 可选每页条数列表 */
  pageSizes?: number[];
}

const props = withDefaults(defineProps<Props>(), {
  layouts: () => ['Total', 'PrevPage', 'Number', 'NextPage', 'Sizes'],
  pageSizes: () => [10, 20, 30],
});

const emit = defineEmits<{
  (e: 'update:currentPage', page: number): void;
  (e: 'update:pageSize', size: number): void;
}>();

const mergedLayouts = props.layouts;
const mergedPageSizes = props.pageSizes;

function handlePageChange(page: number) {
  emit('update:currentPage', page);
}

function handlePageSizeChange(size: number) {
  emit('update:pageSize', size);
}
</script>

<style module lang="less">
/**
 * 作用域提升：.customPager 是 CSS Module 哈希类（如 .customPager_abc123），
 * 与 .vxe-pager 加在同一个根元素上。用复合选择器「.customPager_xxx.vxe-pager」
 * （无空格连接）作为前缀，所有子选择器编译后比 vxe-pc-ui 的
 * 「.vxe-pager .vxe-xxx」多一环 class，优先级稳定 (0,3,0) > (0,2,0)，
 * 确保生产环境 CSS 提取后无论加载顺序如何都能覆盖默认样式。
 */
.customPager:global(.vxe-pager) {
  height: 52px;
  padding: 0 24px;
  background: @white;
  border: none;

  :global(.vxe-pager--wrapper) {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  :global(.vxe-pager--custom-total) {
    font-size: 14px;
    font-weight: 400;
    color: @black;
    white-space: nowrap;
    margin-right: 16px;
  }

  :global(.vxe-pager--total) {
    font-size: 14px;
    font-weight: 400;
    color: @black;
    white-space: nowrap;
    margin-right: 16px;
  }

  :global(.vxe-pager--btn-wrapper) {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 0;
  }

  :global(.vxe-pager--num-btn):not(:global(.is--disabled)) {
    width: 30px;
    height: 30px;
    min-width: 30px;
    line-height: 30px;
    text-align: center;
    border-radius: 4px;
    border: none;
    margin: 0;
    font-size: 14px;
    font-weight: 400;

    &:focus {
      box-shadow: none;
    }

    &:hover {
      background: @hisense-green;
      color: @white;
      box-shadow: none;
    }

    &:active {
      background: @hisense-green;
      color: @white;
      box-shadow: none;
    }

    &:global(.is--active) {
      background: @hisense-green;
      color: @white;
      font-weight: 400;
      box-shadow: none;
    }
  }

  /* :not() 提升优先级至 (0,5,0)，覆盖 vxe-pc-ui focus 状态 (0,4,0) 的圆形光晕 */
  :global(.vxe-pager--prev-btn):not(:global(.is--disabled)),
  :global(.vxe-pager--next-btn):not(:global(.is--disabled)) {
    width: 30px;
    height: 30px;
    min-width: 30px;
    border-radius: 50%;
    border: none;
    margin: 0 4px;

    &:focus {
      box-shadow: none;
    }
  }

  /* Sizes 布局渲染的是 vxe-select，根元素带 .vxe-pager--sizes 类，
   * vxe-pc-ui 默认 width: 9em，宽度须在此覆盖而非 .vxe-input（其内部 width:100% 跟随父级） */
  :global(.vxe-pager--sizes) {
    width: 106px;
  }

  :global(.vxe-input) {
    height: 30px;
    border-radius: 4px;
  }
}

.pagerTotal {
  font-size: 14px;
  font-weight: 400;
  color: @black;
  white-space: nowrap;
}
</style>
