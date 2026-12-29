<template>
  <div :class="$style.sqlEditorContainer">
    <!-- CodeMirror 编辑器/展示区 -->
    <codemirror
      v-model="sqlContent"
      :extensions="extensions"
      :autofocus="false"
      :editable="false"
      :class="$style.sqlCodeMirror"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { Codemirror } from 'vue-codemirror';
import { sql } from '@codemirror/lang-sql';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { format } from 'sql-formatter';

// 接收父组件传入的原始SQL字符串
const props = defineProps({
  originalSql: {
    type: String,
    required: true,
    default: '',
  },
});

// 绑定CodeMirror的内容
const sqlContent = ref('');

// CodeMirror 配置：SQL语法高亮 + Tab缩进
const extensions = computed(() => [
  sql(), // SQL语法高亮
  keymap.of([indentWithTab]), // 支持Tab缩进（编辑模式下生效）
  // 可选：自定义主题（如需亮色/暗色主题可扩展）
]);

// 初始化：将传入的原始SQL赋值给编辑器
onMounted(() => {
  // sqlContent.value = props.originalSql || ''
  sqlContent.value = formatSql(props.originalSql || '');
});

// 格式化SQL核心方法
const formatSql = (sql) => {
  if (!sql || typeof sql !== 'string') {
    return '';
  }
  let formattedSql = sql;
  // 常用SQL语言列表，按优先级排序
  const sqlLanguages = ['mysql', 'sqlite', 'oracle', 'mariadb', 'postgresql', 'sql'];
  let formattingSuccess = false;

  // 尝试使用每种SQL语言进行格式化
  for (const language of sqlLanguages) {
    try {
      formattedSql = format(sql, {
        language: language, // 尝试当前语言
        indent: '  ', // 缩进符（2个空格）
        uppercase: true, // 关键字大写（增强可读性）
        linesBetweenQueries: 2, // 查询之间空2行
      });
      formattingSuccess = true;
      break; // 格式化成功，退出循环
    } catch (error) {
      console.debug(`尝试使用${language}格式化失败，继续尝试下一种语言：`, error);
      // 继续尝试下一种语言
    }
  }

  if (!formattingSuccess) {
    console.error('所有SQL语言格式化均失败');
  }
  return formattedSql;
};
</script>

<style module>
.sqlEditorContainer {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}
.sqlCodeMirror {
  max-height: 500px; /* 最高500px，内容少则自适应高度 */
  min-height: 100px; /* 可选：设置最小高度，避免内容为空时太矮 */
  font-size: 14px;
  line-height: 1.5;
  padding: 10px;
  overflow: auto; /* 超出自动滚动 */
}

/* 覆盖CodeMirror默认样式，确保滚动正常 */
:global(.cm-editor) {
  height: 458px;
  overflow: auto;
  border-top: 1px solid #e5e7eb;
}

:global(.ͼ1 .cm-scroller) {
  overflow: visible !important; /* 禁用CodeMirror自身滚动，交给父容器控制 */
  font-family: PingFangSC-Regular, sans-serif;
  line-height: 1.6;
}
</style>
