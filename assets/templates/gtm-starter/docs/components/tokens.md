# GTM 设计 token 速查

> 本文件由 `node scripts/gen-gtm-tokens.mjs` 从 `packages/shared/src/styles/gtm-tokens.less` 自动生成，请勿手改。要改 token，改 Less 后重新生成。
> 组件画廊（`/_gallery`）的「设计 Token」一节会直接渲染这些颜色。

## 怎么用

- **样式（.vue `<style lang="less">` / .less）**：直接用 Less 变量，如 `color: @gtm-text-1;`。工程已全局注入，无需 import。
- **JS（Naive UI themeOverrides / ECharts）**：`import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens'`，如 `C.text1`、`C.primaryHover`。
- **不要**在样式或脚本里写十六进制色值。表中没有合适的颜色时，先在 Less 里加 token（并注明 Figma 来源），再使用。

## 移动端差异

移动端在 `packages/mobile/src/styles/gtm-theme.less` 里覆盖了下面几个 token（Less 后定义者生效），其余与 PC 一致：

| Less 变量 | 移动端生效值 | PC 值 |
| --- | --- | --- |
| `@gtm-primary` | `@gtm-primary-5` | `#00aaa6` |
| `@gtm-primary-hover` | `#1ca39c` | `#08928e` |
| `@gtm-primary-1` | `#ecf8f8` | `#e8fffb` |
| `@gtm-primary-bg-5` | `rgba(34, 187, 179, 0.05)` | `rgba(0, 170, 166, 0.05)` |
| `@gtm-primary-bg-10` | `rgba(34, 187, 179, 0.1)` | `rgba(0, 170, 166, 0.1)` |

要**固定**某个梯度（不随平台变化）时，用显式梯度 token：`@gtm-primary-6`（#00aaa6，PC 主色）、`@gtm-primary-5`（#22bbb3，移动端主色）、`@gtm-primary-6-bg`（#e8fffb，PC 的 primary-1）。JS 里对应 `GTM_COLORS.primary6` / `primary5` / `primary6Bg`。移动端 JS 要主色时用 `GTM_COLORS.primary5`，不要用 `primary`（那是 PC 值）。

## 主色

| Less 变量 | 值 |
| --- | --- |
| `@gtm-primary` | `#00aaa6` |
| `@gtm-primary-hover` | `#08928e` |
| `@gtm-primary-1` | `#e8fffb` |
| `@gtm-primary-disabled` | `#79ddd1` |

## primary-6 的浅底（PC 的 primary-1）。移动端 primary-1 被主题覆盖为 #ecf8f8，需要这个值时用它

| Less 变量 | 值 |
| --- | --- |
| `@gtm-primary-6-bg` | `#e8fffb` |

## 主色梯度：primary-6 为 PC 主色（同 @gtm-primary）；primary-5 为移动端主色（移动端 gtm-theme.less 将 @gtm-primary 指向它）；primary-3 为浅色渐变端点

| Less 变量 | 值 |
| --- | --- |
| `@gtm-primary-6` | `#00aaa6` |
| `@gtm-primary-5` | `#22bbb3` |
| `@gtm-primary-3` | `#7fd8d3` |
| `@gtm-primary-bg-5` | `rgba(0, 170, 166, 0.05)` |
| `@gtm-primary-bg-10` | `rgba(0, 170, 166, 0.1)` |

## 文字

| Less 变量 | 值 |
| --- | --- |
| `@gtm-text-1` | `#1d2129` |
| `@gtm-text-2` | `#4e5969` |
| `@gtm-text-3` | `#86909c` |
| `@gtm-text-4` | `#a9aeb8` |

## 数值强调色（移动端指标卡数值，Figma）

| Less 变量 | 值 |
| --- | --- |
| `@gtm-text-strong` | `#1f2329` |
| `@gtm-white` | `#fff` |

## 填充

| Less 变量 | 值 |
| --- | --- |
| `@gtm-fill-1` | `#f7f8fa` |
| `@gtm-fill-2` | `#f2f3f5` |
| `@gtm-fill-3` | `#e5e6eb` |

## 线条

| Less 变量 | 值 |
| --- | --- |
| `@gtm-border-2` | `#e5e6eb` |
| `@gtm-border-3` | `#c9cdd4` |

## 功能色

| Less 变量 | 值 |
| --- | --- |
| `@gtm-danger` | `#f53f3f` |
| `@gtm-danger-hover` | `#f76560` |
| `@gtm-danger-pressed` | `#cb2634` |
| `@gtm-danger-bg` | `#ffece8` |
| `@gtm-danger-bg-light` | `#fff5f5` |
| `@gtm-danger-border-light` | `#fbaca3` |
| `@gtm-danger-bg-5` | `rgba(245, 63, 63, 0.05)` |
| `@gtm-warning` | `#ff7d00` |
| `@gtm-warning-border` | `#ffe4ba` |
| `@gtm-warning-bg` | `#fff7e8` |
| `@gtm-warning-text` | `#b25f00` |
| `@gtm-success` | `#00b42a` |
| `@gtm-success-text` | `#009a29` |
| `@gtm-success-bg` | `#e8ffea` |
| `@gtm-success-border` | `#aff0b5` |
| `@gtm-link` | `#165dff` |
| `@gtm-link-bg` | `#e8f3ff` |
| `@gtm-link-border` | `#bedaff` |
| `@gtm-purple` | `#722ed1` |
| `@gtm-purple-bg` | `#f5e8ff` |
| `@gtm-chart-purple` | `#9462f1` |

## 对话区配色（Figma 67:29901 / ChainOfThought，与通用文字色略有差异，保持设计稿原值）

| Less 变量 | 值 |
| --- | --- |
| `@gtm-chat-text` | `#262626` |
| `@gtm-chat-text-muted` | `#737373` |
| `@gtm-chat-text-weak` | `#a1a1a1` |
| `@gtm-chat-accent` | `#009689` |
| `@gtm-chat-accent-bg` | `rgba(0, 150, 137, 0.1)` |
| `@gtm-chat-danger` | `#fb2c36` |
| `@gtm-gray-6` | `#6b7280` |

## 图表配色（折线 / 柱 / 饼图系列色与坐标轴线）

| Less 变量 | 值 |
| --- | --- |
| `@gtm-chart-1` | `#22bbb3` |
| `@gtm-chart-2` | `#5a75f7` |
| `@gtm-chart-3` | `#a87ee3` |
| `@gtm-chart-4` | `#80dcf4` |
| `@gtm-chart-orange` | `#ff9a2e` |
| `@gtm-chart-axis-line` | `#c2c6d1` |

## AI 渐变

| Less 变量 | 值 |
| --- | --- |
| `@gtm-ai-gradient` | `linear-gradient(90deg, rgba(155, 109, 255, 1) 0%, rgba(51, 209, 201, 1) 100%)` |
| `@gtm-ai-summary-bg` | `linear-gradient(135deg, #eff3fd 16%, #eff1fd 100%)` |
| `@gtm-ai-bg` | `linear-gradient(135deg, rgba(223, 229, 254, 0.8) 0%, rgba(218, 248, 254, 0.6) 100%)` |

## 字号

| Less 变量 | 值 |
| --- | --- |
| `@gtm-font-12` | `12px` |
| `@gtm-font-14` | `14px` |
| `@gtm-font-16` | `16px` |
| `@gtm-font-20` | `20px` |
| `@gtm-font-24` | `24px` |

## 圆角

| Less 变量 | 值 |
| --- | --- |
| `@gtm-radius-4` | `4px` |
| `@gtm-radius-8` | `8px` |
| `@gtm-radius-12` | `12px` |

## 阴影

| Less 变量 | 值 |
| --- | --- |
| `@gtm-shadow-1` | `0 1px 2px 0 rgba(0, 0, 0, 0.05)` |
| `@gtm-shadow-2` | `0 4px 10px 0 rgba(0, 0, 0, 0.1)` |

## 布局

| Less 变量 | 值 |
| --- | --- |
| `@gtm-sider-width` | `260px` |
| `@gtm-sider-collapsed-width` | `60px` |
| `@gtm-page-padding` | `24px` |
| `@gtm-chat-width` | `900px` |

## 对话区最小宽度（含左右内边距各 24，内容区即 752）

| Less 变量 | 值 |
| --- | --- |
| `@gtm-chat-min-width` | `800px` |
