/**
 * <data-ref> 标签解析器
 *
 * 将 markdown 字符串解析为 RawSegment[]，识别 <data-ref id="..." title="..."/> 自闭合标签。
 * 用于 LangGraph 模式下内联图表渲染。
 *
 * 解析规则：
 * 1. 正则匹配 <data-ref ... />，限制属性区长度避免 ReDoS
 * 2. 属性提取：id（必填）+ title（必填）+ chart（可选）
 * 3. 标签前后文本作为 text 段
 * 4. <data-ref 但无 /> → isIncomplete=true（流式截断）
 * 5. id 缺失时整段作为 text 保留
 * 6. 相同 id 去重（仅首次出现），避免重复渲染
 */

import type { DataRefMatch, RawSegment } from '@chatbi/shared/types/dataRef';

/** <data-ref /> 自闭合标签匹配模式（不含 g 标志，由各解析器创建局部实例） */
export const DATA_REF_COMPLETE_SOURCE = '<data-ref\\s+([^>]{0,500})\\/>';
/** 检测未闭合的 <data-ref（流式截断场景） */
const DATA_REF_INCOMPLETE_RE = /<data-ref(?![^>]*\/>)[^>]*$/;

/**
 * 从属性字符串中提取属性值
 * 支持: attr="value" / attr='value' / attr=value
 */
export function extractAttr(attrs: string, name: string): string | undefined {
  // 双引号
  const doubleQuoteRe = new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i');
  const doubleMatch = doubleQuoteRe.exec(attrs);
  if (doubleMatch) return doubleMatch[1];

  // 单引号
  const singleQuoteRe = new RegExp(`${name}\\s*=\\s*'([^']*)'`, 'i');
  const singleMatch = singleQuoteRe.exec(attrs);
  if (singleMatch) return singleMatch[1];

  // 无引号（值不含空格）
  const noQuoteRe = new RegExp(`${name}\\s*=\\s*(\\S+)`, 'i');
  const noMatch = noQuoteRe.exec(attrs);
  if (noMatch) return noMatch[1];

  return undefined;
}

/**
 * 解析 markdown 字符串为 RawSegment 数组
 *
 * @param input - markdown 文本（可能包含 <data-ref /> 标签）
 * @returns 解析后的分段数组
 */
export function parseDataRefSegments(input: string): RawSegment[] {
  if (!input) return [];

  const segments: RawSegment[] = [];
  const seenIds = new Set<string>();
  let lastIndex = 0;

  // 局部正则实例，消除跨函数共享 lastIndex 的可变状态耦合
  const re = new RegExp(DATA_REF_COMPLETE_SOURCE, 'g');

  let match: RegExpExecArray | null;
  while ((match = re.exec(input)) !== null) {
    const tagStart = match.index;
    const tagEnd = tagStart + match[0].length;
    const attrs = match[1];

    // 标签前的文本
    if (tagStart > lastIndex) {
      const textContent = input.slice(lastIndex, tagStart);
      if (textContent) {
        segments.push({ type: 'text', content: textContent });
      }
    }

    // 提取属性
    const id = extractAttr(attrs, 'id');
    const title = extractAttr(attrs, 'title');

    if (!id || !title) {
      // id 或 title 缺失，作为普通文本保留
      segments.push({ type: 'text', content: match[0] });
    } else if (seenIds.has(id)) {
      // 相同 id 已出现过，跳过避免重复渲染
      // 但仍需保留为 text 段以维持文本完整性
      // 不推入任何段，相当于"吞掉"重复标签
    } else {
      seenIds.add(id);

      const dataRefMatch: DataRefMatch = { id, title };
      const chart = extractAttr(attrs, 'chart');
      if (chart) {
        dataRefMatch.chart = chart;
      }

      segments.push({
        type: 'data-ref',
        content: match[0],
        match: dataRefMatch,
      });
    }

    lastIndex = tagEnd;
  }

  // 处理标签后的剩余文本
  if (lastIndex < input.length) {
    const remaining = input.slice(lastIndex);
    if (remaining) {
      segments.push({ type: 'text', content: remaining });
    }
  }

  // 检查最后一个 text 段是否有未闭合的 <data-ref（流式截断）
  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1];
    if (lastSegment.type === 'text' && DATA_REF_INCOMPLETE_RE.test(lastSegment.content)) {
      lastSegment.isIncomplete = true;
    }
  }

  return segments;
}
