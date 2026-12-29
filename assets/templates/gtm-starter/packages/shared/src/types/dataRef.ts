/**
 * <data-ref> 内联图表渲染相关类型定义
 *
 * 用于 LangGraph 模式下解析 markdown 中的 <data-ref id="..." title="..."/> 标签，
 * 并通过 API 获取图表数据内联渲染。
 */

/** data-ref 标签匹配结果 */
export interface DataRefMatch {
  /** 图表数据 ID，用于调用 /chat-bi/ai/dataToChart/:id */
  id: string;
  /** 图表标题（必填），API 失败时用于兜底展示 */
  title: string;
  /** 图表类型标识（可选） */
  chart?: string;
}

/** 解析原始段（parseDataRefSegments 输出） */
export interface RawSegment {
  type: 'text' | 'data-ref';
  /** text: 文本内容; data-ref: 原始标签字符串 */
  content: string;
  /** 仅 data-ref 段有，包含解析后的属性 */
  match?: DataRefMatch;
  /** 标签未闭合（流式截断，供 pendingBuffer 缓冲） */
  isIncomplete?: boolean;
}

/** 图表数据加载状态 */
export type DataRefState =
  | { status: 'loading' }
  | { status: 'success'; data: string } // JSON 字符串，直接传 CosmicBiData :data prop
  | { status: 'error'; message: string };

/** 渲染用分段（useDataRefLoader 输出） */
export type ContentSegment =
  | { type: 'text'; key: string; content: string }
  | { type: 'chart'; key: string; id: string; title?: string; state: DataRefState };

/** 编辑用分段（parseForEdit / useEditSegments 输出） */
export type EditSegment =
  | { type: 'text'; content: string }
  | { type: 'chart'; raw: string; id: string; title?: string };
