<template>
  <n-input
    ref="inputRef"
    type="textarea"
    :value="modelValue"
    :autosize="{ minRows: 1 }"
    :class="$style.autoResizeTextarea"
    @update:value="handleInput"
  />
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { NInput } from 'naive-ui';

const props = defineProps<{
  modelValue: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

/** NInput 组件实例，通过 textareaElRef 访问底层 textarea */
const inputRef = ref<InstanceType<typeof NInput> | null>(null);

const handleInput = (value: string) => {
  emit('update:modelValue', value);
};

/** 向上查找最近的可滚动祖先（overflow:auto/scroll 且内容溢出）。 */
function findClosestScrollable(el: HTMLElement | null): HTMLElement | null {
  let parent = el?.parentElement ?? null;
  while (parent && parent !== document.body) {
    const style = getComputedStyle(parent);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/**
 * 用 mirror div 精确测量 textarea 中某个字符 offset 的 Y 位置（相对 textarea 左上角）。
 *
 * 必须用 mirror 测量：textarea 默认 wrap="soft"，长行会软换行，
 * `line * lineHeight` 只能算逻辑行起点，不能反映视觉位置。
 * mirror 复制 textarea 所有影响布局的样式后，把内容到光标位置插入，
 * marker span 的 offsetTop 就是真实视觉 Y 位置。
 */
function measureCaretTopInTextarea(textarea: HTMLTextAreaElement, offset: number): number {
  const mirror = document.createElement('div');
  const style = getComputedStyle(textarea);
  const layoutProps = [
    'boxSizing', 'width',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariant',
    'letterSpacing', 'lineHeight', 'tabSize', 'textIndent', 'textTransform',
    'wordSpacing', 'wordBreak', 'wordWrap', 'whiteSpace',
  ];
  for (const p of layoutProps) {
    mirror.style.setProperty(p, style.getPropertyValue(p));
  }
  mirror.style.position = 'absolute';
  mirror.style.top = '0';
  mirror.style.left = '0';
  mirror.style.visibility = 'hidden';
  mirror.style.pointerEvents = 'none';
  // 复制 textarea 的软换行行为
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.wordWrap = 'break-word';

  mirror.textContent = textarea.value.substring(0, offset);

  const marker = document.createElement('span');
  marker.style.display = 'inline-block';
  marker.textContent = '\u200b';
  mirror.appendChild(marker);

  document.body.appendChild(mirror);
  const top = marker.offsetTop;
  document.body.removeChild(mirror);

  return top;
}

/**
 * 跳转到指定行（0-indexed），把光标定位到该行起始并平滑滚入外层可滚动容器的视口。
 *
 * NInput autosize 模式（高度自动适配内容），不会自己滚动；
 * 必须滚动外层滚动容器（如 QaChatPanel 的 scrollArea）让目标行进入视口。
 */
function scrollToLine(line: number): void {
  // NInput 通过 textareaElRef 暴露底层 textarea 元素
  const el = (inputRef.value as unknown as Record<string, unknown>)?.textareaElRef as HTMLTextAreaElement | undefined;
  if (!el) return;
  const lines = props.modelValue.split('\n');
  let offset = 0;
  const upper = Math.min(line, lines.length);
  for (let i = 0; i < upper; i++) {
    offset += lines[i].length + 1;
  }
  el.focus();
  el.setSelectionRange(offset, offset);

  // 用 mirror div 精确测量光标视觉位置（处理软换行）
  const caretTopInTextarea = measureCaretTopInTextarea(el, offset);

  // 找到外层可滚动容器
  const container = findClosestScrollable(el);
  if (!container) return;

  // 把目标行滚动到容器顶部（与预览模式 scrollIntoView({ block: 'start' }) 一致）
  const containerRect = container.getBoundingClientRect();
  const textareaRect = el.getBoundingClientRect();
  const textareaTopInContainer =
    textareaRect.top - containerRect.top + container.scrollTop;
  const targetYInContainer = textareaTopInContainer + caretTopInTextarea;
  const desiredScrollTop = Math.max(0, targetYInContainer);

  container.scrollTo({
    top: desiredScrollTop,
    behavior: 'smooth',
  });
}

defineExpose({ scrollToLine });
</script>

<style module lang="less">
.autoResizeTextarea {
  font-size: 14px;
  line-height: 1.6;
}
</style>
