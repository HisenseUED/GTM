# GtmEchart 图表容器

路径：`components/gtm/gtm-echart.vue`。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `option` | `EChartsOption` | 必填 | 图表配置（深度监听，变更即重绘） |
| `ariaLabel` | `string` | `图表` | 无障碍描述 |

## 规则
- **容器高度由父级决定**；`ResizeObserver` 自适应宽度。
- ECharts 画布里的字号、间距、线宽是固定 px，**不会随页面 rem 缩放**。用 `useRemScale().px(n)` 把设计稿 px 换成当前屏幕下的 px，图表才能与页面等比。
- 配色用 `GTM_COLORS`：系列色 `primary5`（移动端主色）、`chart2..4`、`chartOrange`；坐标轴线 `border3`；刻度 `text3` / `text2`；分割线 `border2` 虚线；标题 `text1`。
- 空数据用 [GtmState](./gtm-state.md) 的 `empty`，不渲染空图。
