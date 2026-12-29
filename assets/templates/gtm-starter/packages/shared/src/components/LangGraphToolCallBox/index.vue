<script lang="ts" setup>
/**
 * LangGraphToolCallBox 组件（共享版）
 *
 * 显示工具调用信息：
 * - 状态图标
 * - 可展开的参数和结果
 * - 审批组件已移除（Non-Goal，移动端不实现）
 */
import { computed, ref, watch } from 'vue';
import type { ToolCall } from '@chatbi/shared/types/langgraph';
import pendingIcon from '../../icons/chatIcons/ico-pending.png';

/**
 * 格式化工具结果为纯文本。
 * 工具结果是给模型看的原始日志/系统指令（含 `## `、`====` 分隔线、`[下一步操作]` 等），
 * 属纯文本，绝不能当 Markdown 渲染（否则 `## ` 会变成 h1/h2、`====` 变成 setext 标题）。
 * 注意：MarkdownContent 会强行剥离所有 ``` 代码块围栏，故这里不再包裹代码块，
 * 改由模板用 <pre> 原样输出，彻底绕开 Markdown 解析。
 * 可 JSON.parse 的结果做美化，其余原样返回。
 */
const formatResultToText = (result: unknown): string => {
  if (typeof result === 'string') {
    try {
      return JSON.stringify(JSON.parse(result), null, 2);
    } catch {
      return result;
    }
  }
  return JSON.stringify(result, null, 2);
};

// Props
const props = defineProps<{
  toolCall: ToolCall;
  isLoading?: boolean;
}>();

// 状态
const isExpanded = ref(false);
const expandedArgs = ref<Record<string, boolean>>({});

// 自动展开逻辑：completed 时折叠
watch(
  () => props.toolCall.status,
  (status) => {
    if (status === 'completed') {
      isExpanded.value = false;
    }
  },
  { immediate: true },
);

// 计算属性
const displayName = computed(() => props.toolCall.display_name || props.toolCall.name);
const args = computed(() => props.toolCall.args || {});
const result = computed(() => props.toolCall.result);
const status = computed(() => props.toolCall.status || 'completed');

// 渲染后的 markdown 结果
/** 结果纯文本：用于 <pre> 原样展示，不走 Markdown 渲染 */
const resultText = computed(() => {
  if (!result.value) return '';
  return formatResultToText(result.value);
});

const hasContent = computed(() => result.value || Object.keys(args.value).length > 0);

// 状态图标
const statusIcon = computed(() => {
  switch (status.value) {
    case 'completed':
      return { icon: 'ico-success', class: 'lg-status-success', isPng: false };
    case 'error':
      return { icon: 'ico-error', class: 'lg-status-error', isPng: false };
    case 'pending':
      return { icon: 'ico-pending', class: 'lg-status-pending', isPng: true };
    case 'interrupted':
      return { icon: 'ico-pause', class: 'lg-status-interrupted', isPng: false };
    default:
      return { icon: 'ico-default', class: 'lg-status-default', isPng: false };
  }
});

// 方法
const toggleExpanded = () => {
  if (hasContent.value) {
    isExpanded.value = !isExpanded.value;
  }
};

const toggleArgExpanded = (key: string) => {
  expandedArgs.value[key] = !expandedArgs.value[key];
};
</script>

<template>
  <div>
    <!-- canceled 状态或名称的工具调用不渲染 -->
    <div v-if="status !== 'canceled' && displayName !== 'canceled'" class="lg-tool-box" :class="[statusIcon.class, { 'lg-expanded': isExpanded && hasContent }]">
      <!-- Header -->
      <div class="lg-tool-header" @click="toggleExpanded" :disabled="!hasContent">
        <div v-if="displayName" class="lg-tool-info">
           <SvgImg :name="statusIcon.icon" :class="['icon', 'indicator-icon', 'lg-status-icon']" :size="16" />
          <span class="lg-tool-name">{{ displayName }}</span>
          <!-- <span class="lg-tool-name">{{ status === 'completed' ? '已执行' : '执行中' }}</span> -->
        </div>
        <span v-if="hasContent" class="lg-expand-icon">
          <SvgImg
            name="ico-thinking-up"
            :class="['indicator-icon', { rotated: !isExpanded }]"
            class="icon indicator-icon"
            :size="14"
          />
        </span>
      </div>
      <!-- Content -->
      <div v-if="isExpanded && hasContent" class="lg-tool-content">
        <!-- 参数和结果 -->
        <!-- Arguments -->
        <div v-if="Object.keys(args).length > 0" class="lg-args-section">
          <h3 class="lg-section-label">参数</h3>
          <div class="lg-args-list">
            <div v-for="(value, key) in args" :key="key" class="lg-arg-item">
              <div class="lg-arg-header" @click="toggleArgExpanded(String(key))" type="button">
                <span class="lg-arg-key">{{ key }}</span>
                <span class="lg-arg-expand">
                  <SvgImg
                    name="ico-thinking-up"
                    :class="['indicator-icon', { rotated: !expandedArgs[String(key)] }]"
                    class="icon indicator-icon"
                    :size="14"
                  />
                </span>
              </div>
              <div v-if="expandedArgs[String(key)]" class="lg-arg-value">
                <pre>{{ typeof value === 'string' ? value : JSON.stringify(value, null, 2) }}</pre>
              </div>
            </div>
          </div>
        </div>

        <!-- Result -->
        <div v-if="result" class="lg-result-section">
          <h4 class="lg-section-label">结果</h4>
          <!-- 工具结果是原始日志/系统指令，用 pre 纯文本展示，不走 Markdown（避免 ## / ==== 被渲染成标题） -->
          <pre class="lg-result-text">{{ resultText }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.lg-tool-box {
  border-radius: 10px;
  overflow: hidden;
  font-size: 13px;

  &.lg-expanded {
    background: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  }
}
.lg-tool-header {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 10px 4px;
  border: none;
  cursor: pointer;
  text-align: left;

  &:disabled {
    cursor: default;
  }

  &:hover:not(:disabled) {
    background: #ffffff;
  }
}
.indicator-icon {
  display: inline-block;
  margin-top: 2px;
  animation: iconRotateCollapse 0.3s ease forwards;
}
.indicator-icon.rotated {
  animation: iconRotateExpand 0.3s ease forwards;
}

@keyframes iconRotateCollapse {
  from {
    transform: rotate(180deg);
  }
  to {
    transform: rotate(0deg);
  }
}

@keyframes iconRotateExpand {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(180deg);
  }
}
.lg-tool-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  line-height: 16px;
  min-width: 0;
  overflow: hidden;
  // 与右侧展开图标之间的固定间距，长标题省略号不会贴着箭头
  padding-right: 12px;
}

.lg-status-icon {
  font-size: 12px;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}

.lg-tool-name {
  font-family: 'PingFang SC', sans-serif;
  font-size: 14px;
  font-weight: normal;
  line-height: normal;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.lg-expand-icon {
  color: #9ca3af;
  font-size: 10px;
  flex-shrink: 0;
  // 用 auto margin 钉在最右侧：不依赖 justify-content，
  // displayName 为空、.lg-tool-info 不渲染时箭头也不会跑到左边
  margin-left: auto;
}

.lg-tool-content {
  padding: 14px;
  border-top: 1px solid #e5e7eb;
  word-break: break-word;
  overflow-wrap: break-word;
}

.lg-args-section,
.lg-result-section {
  &:not(:first-child) {
    margin-top: 14px;
  }
}

// 工具结果纯文本：保留换行、自动换行、超长可滚动，等宽字体贴合日志阅读
.lg-result-text {
  margin: 0;
  padding: 12px;
  background: #f9fafb;
  border-radius: 6px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  line-height: 1.6;
  color: #4b5563;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 400px;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: #c1c1c1 transparent;

  &::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
}

.lg-args-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lg-arg-item {
  background: #f9fafb;
  border-radius: 6px;
  overflow: hidden;
}

.lg-arg-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  border: none;
  cursor: pointer;
  text-align: left;
  font-size: 12px;
  appearance: none;
  background-color: #ffffff;
  &:hover {
    background: #f3f4f6;
  }
}

.lg-arg-key {
  font-weight: 500;
  color: #6b7280;
}

.lg-arg-expand {
  color: #9ca3af;
  font-size: 10px;
}

.lg-arg-value {
  padding: 0 10px 10px;

  pre {
    margin: 0;
    font-size: 11px;
    white-space: pre-wrap;
    word-break: break-all;
    color: #374151;
    font-family: 'Monaco', 'Menlo', monospace;
  }
}
.lg-section-label {
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 8px 0;
}

// Status colors
.lg-status-success {
  .lg-status-icon {
    color: #00aaa6;
  }
}

.lg-status-error {
  .lg-status-icon {
    color: #ef4444;
  }
}

.lg-status-pending {
  .lg-status-icon {
    color: #f59e0b;
    animation: spin 1s linear infinite;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.lg-status-interrupted {
  .lg-status-icon {
    color: #8b5cf6;
  }
  .lg-tool-header {
    border-left: 3px solid #8b5cf6;
  }
}
</style>
