/*
 * @Description: Markdown 转 Word 正文节点：基于 marked 词法分析，支持标题、段落、列表、表格、代码块、引用、分割线与行内样式
 */
// @ts-expect-error marked@4 未提供类型声明（项目内 MarkdownContent 同样直接引用）
import { marked } from 'marked';
import { buildPara, buildRun } from './xml';
import type { IParaOptions, IRunStyle } from './xml';

/** 表格单元格 */
interface IMdCell {
  text: string; // 文本
  tokens?: IMdToken[]; // 行内 token
}

/** marked 词法单元（仅声明用到的字段） */
interface IMdToken {
  type: string; // 类型
  raw?: string; // 原文
  text?: string; // 文本
  depth?: number; // 标题级别
  ordered?: boolean; // 是否有序列表
  start?: number | ''; // 有序列表起始序号
  tokens?: IMdToken[]; // 子 token
  items?: IMdToken[]; // 列表项
  header?: IMdCell[]; // 表头
  rows?: IMdCell[][]; // 表体
}

/** 块级上下文 */
interface IBlockCtx {
  indent: number; // 缩进层级
  quote: boolean; // 是否处于引用中
}

// 表格总宽度（twips，A4 页宽 11906 - 左右页边距 2880）
const TABLE_WIDTH = 9000;
// 表格边框
const TABLE_BORDERS = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
  .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`)
  .join('');

/**
 * 还原 marked 行内文本中的 HTML 转义
 * @param {string} text 文本
 * @returns {string} 还原后文本
 */
function decodeHtml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * 去除 HTML 标签
 * @param {string} html 原文
 * @returns {string} 纯文本
 */
function stripHtml(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, ''));
}

/**
 * 行内 token 转文字片段
 * @param {IMdToken[] | undefined} tokens 行内 token
 * @param {IRunStyle} style 继承样式
 * @returns {string} w:r 节点串
 */
function buildInline(tokens: IMdToken[] | undefined, style: IRunStyle = {}): string {
  return (tokens || [])
    .map((token) => {
      switch (token.type) {
        case 'strong':
          return buildInline(token.tokens, { ...style, bold: true });
        case 'em':
          return buildInline(token.tokens, { ...style, italic: true });
        case 'del':
          return buildInline(token.tokens, { ...style, strike: true });
        case 'link':
          return buildInline(token.tokens, { ...style, link: true });
        case 'codespan':
          return buildRun(decodeHtml(token.text || ''), { ...style, code: true });
        case 'br':
          return '<w:r><w:br/></w:r>';
        case 'html':
          return buildRun(stripHtml(token.raw || ''), style);
        default:
          // 带子 token 的继续展开，否则按文本输出
          return token.tokens?.length
            ? buildInline(token.tokens, style)
            : buildRun(decodeHtml(token.text ?? token.raw ?? ''), style);
      }
    })
    .join('');
}

/**
 * 块 token 的行内内容
 * @param {IMdToken} token 块 token
 * @param {IRunStyle} style 样式
 * @returns {string} w:r 节点串
 */
function inlineOf(token: IMdToken, style: IRunStyle = {}): string {
  return token.tokens?.length ? buildInline(token.tokens, style) : buildRun(decodeHtml(token.text || ''), style);
}

/**
 * 上下文转段落选项
 * @param {IBlockCtx} ctx 块级上下文
 * @returns {IParaOptions} 段落选项
 */
function toParaOptions(ctx: IBlockCtx): IParaOptions {
  return { indent: ctx.indent, quote: ctx.quote };
}

/**
 * 列表转段落（序号 / 圆点作为文字输出，嵌套列表递增缩进）
 * @param {IMdToken} token 列表 token
 * @param {IBlockCtx} ctx 块级上下文
 * @returns {string} 节点串
 */
function buildList(token: IMdToken, ctx: IBlockCtx): string {
  const start = typeof token.start === 'number' ? token.start : 1;
  const itemCtx = { ...ctx, indent: ctx.indent + 1 };
  return (token.items || [])
    .map((item, index) => {
      const marker = token.ordered ? `${start + index}. ` : '• ';
      const [first, ...rest] = item.tokens || [];
      const hasText = !!first && (first.type === 'text' || first.type === 'paragraph');
      const head = buildPara(buildRun(marker) + (hasText ? inlineOf(first) : ''), {
        ...toParaOptions(itemCtx),
        hanging: 300,
      });
      // 首段文字已并入标记行，其余块（嵌套列表 / 段落）依次输出
      return head + buildBlocks(hasText ? rest : item.tokens || [], itemCtx);
    })
    .join('');
}

/**
 * 表格转 w:tbl
 * @param {IMdToken} token 表格 token
 * @returns {string} w:tbl 节点
 */
function buildTable(token: IMdToken): string {
  const header = token.header || [];
  const cols = Math.max(header.length, 1);
  const width = Math.floor(TABLE_WIDTH / cols);
  const buildCell = (cell: IMdCell, isHeader: boolean): string => {
    const fill = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F3F5"/>' : '';
    const runs = cell.tokens?.length
      ? buildInline(cell.tokens, { bold: isHeader })
      : buildRun(decodeHtml(cell.text || ''), { bold: isHeader });
    return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${fill}</w:tcPr>${buildPara(runs, { compact: true })}</w:tc>`;
  };
  const buildRow = (cells: IMdCell[], isHeader: boolean): string =>
    `<w:tr>${isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells.map((cell) => buildCell(cell, isHeader)).join('')}</w:tr>`;
  const grid = Array.from({ length: cols }, () => `<w:gridCol w:w="${width}"/>`).join('');
  const rows = [buildRow(header, true), ...(token.rows || []).map((row) => buildRow(row, false))].join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${TABLE_WIDTH}" w:type="dxa"/><w:tblBorders>${TABLE_BORDERS}</w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows}</w:tbl>`;
}

/**
 * 块 token 转节点
 * @param {IMdToken[]} tokens 块 token
 * @param {IBlockCtx} ctx 块级上下文
 * @returns {string} 节点串
 */
function buildBlocks(tokens: IMdToken[], ctx: IBlockCtx): string {
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'heading':
          return buildPara(inlineOf(token), { ...toParaOptions(ctx), style: `Heading${Math.min(token.depth || 1, 4)}` });
        case 'paragraph':
        case 'text':
          return buildPara(inlineOf(token), toParaOptions(ctx));
        case 'list':
          return buildList(token, ctx);
        case 'code':
          // 代码块每行一个段落，保持灰底连续
          return (token.text || '')
            .split('\n')
            .map((line) => buildPara(buildRun(line, { code: true }), { ...toParaOptions(ctx), code: true, compact: true }))
            .join('');
        case 'blockquote':
          return buildBlocks(token.tokens || [], { ...ctx, quote: true });
        case 'hr':
          return buildPara('', { rule: true });
        case 'table':
          return buildTable(token) + buildPara('');
        case 'html':
          return buildPara(buildRun(stripHtml(token.raw || '')), toParaOptions(ctx));
        default:
          // space 等无内容节点
          return '';
      }
    })
    .join('');
}

/**
 * Markdown 转 Word 正文节点
 * @param {string} markdown Markdown 文本
 * @returns {string} document.xml 的 body 内容
 */
export function markdownToWordBody(markdown: string): string {
  const tokens = marked.lexer(markdown) as IMdToken[];
  // 正文以段落结尾（Word 要求表格后必须有段落）
  return buildBlocks(tokens, { indent: 0, quote: false }) + buildPara('');
}
