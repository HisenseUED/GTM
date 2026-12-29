/**
 * 从 packages/shared/src/styles/gtm-tokens.less 生成：
 *   1. TS 常量 packages/shared/src/constants/gtm-tokens.ts
 *   2. token 速查文档 docs/components/tokens.md
 * Less 是唯一来源；TS 常量供 Naive UI 主题覆盖 / ECharts 等无法使用 Less 变量的场景。
 *   node scripts/gen-gtm-tokens.mjs          生成
 *   node scripts/gen-gtm-tokens.mjs --check  仅校验是否与 Less 同步（不一致时退出码 1）
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'packages/shared/src/styles/gtm-tokens.less');
const out = resolve(root, 'packages/shared/src/constants/gtm-tokens.ts');
const docOut = resolve(root, 'docs/components/tokens.md');

const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const rows = [];
for (const line of readFileSync(src, 'utf8').split('\n')) {
  const m = line.match(/^@gtm-([a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s*;/);
  if (m) rows.push([camel(m[1]), m[2].toUpperCase().replace('RGBA', 'rgba')]);
}
// 文档：按 Less 里的注释分组，列出全部 token（含字号、圆角等非颜色项）
const groups = [];
let cur = { name: '未分组', items: [] };
for (const line of readFileSync(src, 'utf8').split('\n')) {
  const c = line.match(/^\/\/\s*(.+)$/);
  const v = line.match(/^(@gtm-[a-z0-9-]+):\s*(.+?);\s*$/);
  if (c && !c[1].startsWith('GTM')) {
    cur = { name: c[1], items: [] };
    groups.push(cur);
  } else if (v) {
    cur.items.push([v[1], v[2]]);
  }
}
// 移动端主题覆盖（packages/mobile/src/styles/gtm-theme.less，后定义者生效）
const themeFile = resolve(root, 'packages/mobile/src/styles/gtm-theme.less');
const mobileOverrides = existsSync(themeFile)
  ? readFileSync(themeFile, 'utf8')
      .split('\n')
      .map((line) => line.match(/^(@gtm-[a-z0-9-]+):\s*(.+?);\s*$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2]])
  : [];
const mobileSection = mobileOverrides.length
  ? `## 移动端差异

移动端在 \`packages/mobile/src/styles/gtm-theme.less\` 里覆盖了下面几个 token（Less 后定义者生效），其余与 PC 一致：

| Less 变量 | 移动端生效值 | PC 值 |
| --- | --- | --- |
${mobileOverrides
  .map(([k, v]) => {
    const pc = groups.flatMap((g) => g.items).find(([name]) => name === k);
    return `| \`${k}\` | \`${v}\` | \`${pc ? pc[1] : '-'}\` |`;
  })
  .join('\n')}

要**固定**某个梯度（不随平台变化）时，用显式梯度 token：\`@gtm-primary-6\`（#00aaa6，PC 主色）、\`@gtm-primary-5\`（#22bbb3，移动端主色）、\`@gtm-primary-6-bg\`（#e8fffb，PC 的 primary-1）。JS 里对应 \`GTM_COLORS.primary6\` / \`primary5\` / \`primary6Bg\`。移动端 JS 要主色时用 \`GTM_COLORS.primary5\`，不要用 \`primary\`（那是 PC 值）。
`
  : '';
const doc = `# GTM 设计 token 速查

> 本文件由 \`node scripts/gen-gtm-tokens.mjs\` 从 \`packages/shared/src/styles/gtm-tokens.less\` 自动生成，请勿手改。要改 token，改 Less 后重新生成。
> 组件画廊（\`/_gallery\`）的「设计 Token」一节会直接渲染这些颜色。

## 怎么用

- **样式（.vue \`<style lang="less">\` / .less）**：直接用 Less 变量，如 \`color: @gtm-text-1;\`。工程已全局注入，无需 import。
- **JS（Naive UI themeOverrides / ECharts）**：\`import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens'\`，如 \`C.text1\`、\`C.primaryHover\`。
- **不要**在样式或脚本里写十六进制色值。表中没有合适的颜色时，先在 Less 里加 token（并注明 Figma 来源），再使用。

${mobileSection}
${groups.filter((g) => g.items.length).map((g) => `## ${g.name}\n\n| Less 变量 | 值 |\n| --- | --- |\n${g.items.map(([k, val]) => `| \`${k}\` | \`${val}\` |`).join('\n')}\n`).join('\n')}`;
const body = rows.map(([k, v]) => `  ${k}: '${v}',`).join('\n');
const content = `/**
 * GTM 设计 token（颜色）。由 scripts/gen-gtm-tokens.mjs 从 shared/src/styles/gtm-tokens.less 自动生成，请勿手改。
 * 样式里用 Less 变量（@gtm-*）；仅在 Naive UI themeOverrides、ECharts 等 JS 场景使用本常量。
 */
export const GTM_COLORS = {
${body}
} as const;

export type GtmColorToken = keyof typeof GTM_COLORS;
`;
if (process.argv.includes('--check')) {
  const cur = existsSync(out) ? readFileSync(out, 'utf8') : '';
  const curDoc = existsSync(docOut) ? readFileSync(docOut, 'utf8') : '';
  if (cur !== content || curDoc !== doc) {
    console.error('gtm-tokens.ts / docs/components/tokens.md 与 gtm-tokens.less 不同步，请运行：node scripts/gen-gtm-tokens.mjs');
    process.exit(1);
  }
  console.log(`gtm-tokens 同步 ✓（${rows.length} 项）`);
} else {
  writeFileSync(out, content);
  mkdirSync(dirname(docOut), { recursive: true });
  writeFileSync(docOut, doc);
  console.log(`已生成 ${out}（${rows.length} 项）`);
}
