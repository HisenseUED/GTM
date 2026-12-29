<template>
  <div
    id="step-mark-dwon"
    :class="[$style.markdownContent, { [$style.thinking]: type === 'thinking' }, { [$style.backcolor]: backcolor }, { [$style.upgradedTable]: upgradedTable }]"
    v-html="renderedContent"
  />
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch, onBeforeUnmount } from 'vue';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import throttle from 'lodash/throttle';
import { highlightNumbers } from '@chatbi/shared/composables/useDataResolve';

/**
 * marked 全局配置：模块级执行一次。
 *
 * 历史会话一次可渲染几十个 MarkdownContent 实例，配置放在 setup 里会被重复执行，
 * 且 setOptions 本身是全局副作用，重复调用没有意义。
 */
marked.setOptions({
  breaks: true,
  gfm: true,
});

// 流式输出时渲染节流间隔（ms）：chunk 到达频率高于屏幕刷新率，避免每个 chunk 都全量解析 + 净化
const RENDER_THROTTLE_MS = 80;
// style 仅允许 highlightNumbers 注入的 color 声明，防止通过 style 做覆盖层钓鱼
const SAFE_STYLE_REG = /^\s*color\s*:\s*(#[0-9a-f]{3,8}|[a-z]+)\s*;?\s*$/i;
// XSS 净化配置：在 html 默认白名单基础上额外禁用高风险标签与事件属性，URI 沿用默认规则（拦截 javascript: 等危险协议）
const SANITIZE_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'input', 'iframe', 'object', 'embed'],
  FORBID_ATTR: ['onerror', 'onload', 'onclick'],
  ADD_ATTR: ['target'],
};

/**
 * DOMPurify 钩子：模块级只注册一次，避免在 setup 中重复注册导致钩子叠加
 */
DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
  // 非 highlightNumbers 生成的 style 一律移除
  if (data.attrName === 'style' && !SAFE_STYLE_REG.test(data.attrValue)) {
    data.keepAttr = false;
  }
});
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  // 外链统一补 rel，防止 target=_blank 反向劫持 window.opener
  if (node.tagName === 'A' && node.hasAttribute('target')) {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

// 数值单元格：¥ / 正负号 / 千分位 / 小数 / 百分比 / K M B 万 亿 台 元 pct 等后缀
const NUMERIC_CELL_REG = /^[¥$€+\-−]?\s*[\d,]+(\.\d+)?\s*(%|pct|K|M|B|万|亿|台|元|天|h)?$/i;
/**
 * 为表格中「整列都是数值」的列的表头与单元格追加 gtm-num 类，使数值列右对齐
 * @param {string} html 已净化的 HTML
 * @returns {string} 处理后的 HTML
 */
function markNumericColumns(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  doc.querySelectorAll('table').forEach((table) => {
    const rows = Array.from(table.querySelectorAll('tbody tr'));
    const headCells = Array.from(table.querySelectorAll('thead th'));
    headCells.forEach((_, col) => {
      const cells = rows.map((row) => row.children[col]).filter((cell): cell is Element => !!cell);
      const isNumeric = cells.length > 0 && cells.every((cell) => NUMERIC_CELL_REG.test((cell.textContent || '').trim()));
      if (isNumeric) {
        headCells[col].classList.add('gtm-num');
        cells.forEach((cell) => cell.classList.add('gtm-num'));
      }
    });
  });
  return doc.body.innerHTML;
}
export default defineComponent({
  name: 'MarkdownContent',
  props: {
    content: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: false,
    },
    backcolor: {
      type: Boolean,
      required: false,
    },
    uuid: {
      type: String,
      required: false,
    },
    chatRequestId: {
      type: String,
      required: false,
    },
    upgradedTable: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  setup(props) {
    // 节流后的渲染内容：首次立即同步，流式更新按间隔合并，trailing 保证最终内容一定渲染
    const displayContent = ref(props.content ?? '');
    const syncContent = throttle(
      (value: string) => {
        displayContent.value = value;
      },
      RENDER_THROTTLE_MS,
      { leading: true, trailing: true },
    );
    watch(
      () => props.content,
      (value) => syncContent(value ?? ''),
    );
    onBeforeUnmount(() => syncContent.cancel());

    const renderedContent = computed(() => {
      const raw = displayContent.value;
      const content = raw
        .replace(/```markdown/g, '')
        .replace(/```/g, '')
        .replace(/\*\*-/g, '**\\-')
        .replace(/\*\*。/g, '** 。')
        .replace(/([%")\]])\*\*/g, '$1\u200B**')
        .replace(/\*\*([%"([])/g, '**\u200B$1')
        .replace(/<(?![a-zA-Z/])/g, '&lt;');
      const hiLightContent = props.type === 'report' ? highlightNumbers(content, '#CC2A1C', '#246FE7') : content;
      const html = DOMPurify.sanitize(marked(hiLightContent), SANITIZE_CONFIG) as string;
      return html.includes('<table') ? markNumericColumns(html) : html;
    });

    return {
      renderedContent,
    };
  },
});
</script>

<style module lang="less">
.markdownContent {
  padding: 0 !important;
  line-height: 1.6;
  :global(ol) {
    list-style-type: decimal;
    padding-left: 32px;
  }
  :global(ul) {
    margin-left: 22px;
    list-style-type: disc !important;
  }

  :global(ul li::marker) {
    font-size: 16px;
  }
  // 代码块样式
  :global(pre) {
    margin: 8px 0;
    padding: 12px;
    color: #4b5563;
    border-radius: 8px;
    overflow-x: auto;
    max-height: 400px;
    overflow-y: auto;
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

    code {
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 12px;
      background: transparent;
      padding: 0;
    }
  }

  // 行内代码样式
  :global(code:not(pre code)) {
    background: #f1f5f9;
    color: #e11d48;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.9em;
    font-family: 'Monaco', 'Menlo', monospace;
  }
  // 表格样式（统一表格规范，同对话数据结果表）：外框 1px 圆角 4、表头 fill-1 加粗、行高 40、仅横向分割线、悬停 fill-1；支持横向滚动
  :global(table) {
    display: block;
    width: max-content;
    max-width: 100%;
    margin: 12px 0;
    overflow-x: auto;
    font-size: 14px;
    line-height: 22px;
    color: var(--ads-text-1, #1d2129);
    border: 1px solid var(--ads-border-2, #e5e6eb);
    border-collapse: collapse;
    border-radius: 4px;
    scrollbar-width: thin;
    scrollbar-color: #c1c1c1 transparent;
    &::-webkit-scrollbar {
      height: 4px;
    }
    &::-webkit-scrollbar-thumb {
      background: #c1c1c1;
      border-radius: 2px;
    }
    &::-webkit-scrollbar-track {
      background: transparent;
    }
    th,
    td {
      height: 40px;
      padding: 0 12px;
      text-align: left;
      white-space: nowrap;
      border: none;
      border-bottom: 1px solid var(--ads-border-1, #f2f3f5);
    }
    th {
      font-weight: 600;
      background: var(--ads-fill-1, #f7f8fa);
    }
    tbody tr:last-child td {
      border-bottom: none;
    }
    tbody tr:hover td {
      background: var(--ads-fill-1, #f7f8fa);
    }
    // 数值列右对齐、等宽数字（由渲染后处理标记 gtm-num）
    :global(.gtm-num) {
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  }
}
.markdownContent {
  border-radius: 8px;
  white-space: wrap;
  color: var(--md-text-color, @text-color-light);
}
.thinking {
  color: #999da2;
  box-shadow: none;
  h2 {
    color: #999da2;
  }
}
// 正文字号 / 段落行高可由外层通过 CSS 变量覆盖（默认 14px / 24px）
.markdownContent,
.thinking {
  font-size: var(--md-font-size, 14px);
  h1 {
    font-size: 20px;
    color: #000000;
    font-weight: 600;
  }
  h2 {
    font-size: 16px;
    color: #000000;
  }
  p {
    line-height: var(--md-line-height, 24px);
    word-wrap: break-word;
    overflow-wrap: break-word;
    word-break: break-word;
    white-space: pre-wrap;
    margin-bottom: 0;
  }
}
.backcolor {
  background: #ffffff;
  padding: 16px !important;
}

</style>
