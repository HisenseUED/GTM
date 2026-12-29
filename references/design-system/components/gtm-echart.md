# GtmEchart 图表容器

路径：`components/gtm/gtm-echart.vue`。ECharts 基础封装：按需初始化、`option` 变更深度监听重绘、`ResizeObserver` 自适应。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `option` | `EChartsOption` | 必填 | 图表配置 |
| `ariaLabel` | `string` | `图表` | 无障碍描述 |

## 规则
- **容器高度由父级决定**（组件自身 `height: 100%`，最小 200px，溢出裁剪）。必须给父级设高度。
- 配色用 `GTM_COLORS`：系列色 `chart1..4`、`chartOrange`；坐标轴线 `chartAxisLine`；刻度文字 `text3`；分割线 `border2` 虚线；图例 / 说明文字 `text2`；标题 `text1`。
- 空数据用 [GtmState](./gtm-state.md) 的 `empty`，不要渲染空图。

```ts
const option: EChartsOption = {
  color: [C.chart1, C.chartOrange],
  xAxis: { type: 'category', axisLine: { lineStyle: { color: C.chartAxisLine } }, axisLabel: { color: C.text3 } },
  yAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed', color: C.border2 } } },
};
```
