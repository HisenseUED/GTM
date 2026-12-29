/*
 * @Description: docx（WordprocessingML）基础构件：转义、文字片段、段落与固定模板
 */

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const DOC_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/** 文字样式 */
export interface IRunStyle {
  bold?: boolean; // 加粗
  italic?: boolean; // 斜体
  strike?: boolean; // 删除线
  code?: boolean; // 行内代码
  link?: boolean; // 链接（蓝色下划线）
}

/** 段落选项 */
export interface IParaOptions {
  style?: string; // 段落样式 ID（如 Heading1）
  indent?: number; // 缩进层级（每级 420 twips）
  hanging?: number; // 悬挂缩进（twips，列表项使用）
  quote?: boolean; // 引用（左侧竖线）
  code?: boolean; // 代码块（灰底）
  rule?: boolean; // 分割线（下边框）
  compact?: boolean; // 紧凑行距（表格单元格）
}

/**
 * XML 转义，并移除 XML 不允许的控制字符
 * @param {string} text 原文
 * @returns {string} 转义后文本
 */
export function escapeXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 生成文字片段（换行转为 w:br）
 * @param {string} text 文本
 * @param {IRunStyle} style 样式
 * @returns {string} w:r 节点
 */
export function buildRun(text: string, style: IRunStyle = {}): string {
  const props = [
    style.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:eastAsia="Consolas"/>' : '',
    style.bold ? '<w:b/>' : '',
    style.italic ? '<w:i/>' : '',
    style.strike ? '<w:strike/>' : '',
    style.link ? '<w:color w:val="1677FF"/><w:u w:val="single"/>' : '',
    style.code ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F3F5"/>' : '',
  ].join('');
  const content = text
    .split('\n')
    .map((line) => `<w:t xml:space="preserve">${escapeXml(line)}</w:t>`)
    .join('<w:br/>');
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${content}</w:r>`;
}

/**
 * 生成段落
 * @param {string} runs 段落内文字片段
 * @param {IParaOptions} options 段落选项
 * @returns {string} w:p 节点
 */
export function buildPara(runs: string, options: IParaOptions = {}): string {
  const border = (side: string): string => `<w:${side} w:val="single" w:sz="6" w:space="4" w:color="D9D9D9"/>`;
  const pBdr = options.quote ? `<w:pBdr>${border('left')}</w:pBdr>` : options.rule ? `<w:pBdr>${border('bottom')}</w:pBdr>` : '';
  const spacing = options.compact ? '<w:spacing w:before="40" w:after="40" w:line="300" w:lineRule="auto"/>' : '';
  const left = (options.indent || 0) * 420;
  const hanging = options.hanging ? ` w:hanging="${options.hanging}"` : '';
  const ind = left || hanging ? `<w:ind w:left="${left}"${hanging}/>` : '';
  const pPr = [
    options.style ? `<w:pStyle w:val="${options.style}"/>` : '',
    pBdr,
    options.code ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F3F5"/>' : '',
    spacing,
    ind,
  ].join('');
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs}</w:p>`;
}

/**
 * 生成 document.xml
 * @param {string} body 正文节点（段落 / 表格）
 * @returns {string} document.xml 内容
 */
export function buildDocumentXml(body: string): string {
  const sect =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="851" w:footer="992" w:gutter="0"/></w:sectPr>';
  return `${XML_HEAD}<w:document xmlns:w="${W_NS}"><w:body>${body}${sect}</w:body></w:document>`;
}

/**
 * 生成 styles.xml（正文 + 1~4 级标题）
 * @returns {string} styles.xml 内容
 */
export function buildStylesXml(): string {
  const sizes = [36, 32, 28, 24];
  const headings = sizes
    .map(
      (size, index) =>
        `<w:style w:type="paragraph" w:styleId="Heading${index + 1}"><w:name w:val="heading ${index + 1}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${index}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`,
    )
    .join('');
  const defaults =
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="微软雅黑" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>';
  const normal = '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>';
  return `${XML_HEAD}<w:styles xmlns:w="${W_NS}">${defaults}${normal}${headings}</w:styles>`;
}

// [Content_Types].xml
export const CONTENT_TYPES_XML = `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;

// _rels/.rels
export const ROOT_RELS_XML = `${XML_HEAD}<Relationships xmlns="${REL_NS}"><Relationship Id="rId1" Type="${DOC_REL}/officeDocument" Target="word/document.xml"/></Relationships>`;

// word/_rels/document.xml.rels
export const DOCUMENT_RELS_XML = `${XML_HEAD}<Relationships xmlns="${REL_NS}"><Relationship Id="rId1" Type="${DOC_REL}/styles" Target="styles.xml"/></Relationships>`;
