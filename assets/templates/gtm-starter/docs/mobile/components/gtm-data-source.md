# GtmDataSource 数据说明

路径：`components/gtm/gtm-data-source.vue`；Figma 141:51411。页面底部：数据来源 · 更新频率 · 统计周期 + 最近同步时间。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `info` | `IDataSourceInfo \| null` | 必填 | 为空时用 `DEFAULT_DATA_SOURCE` |
| `periodLabel` | `string` | `''` | 统计周期 |
| `card` | `boolean` | `false` | 灰底卡片样式（弹窗内） |
| `page` | `GtmNotePage` | —— | 传入后多出「奥维抽取数据时间 / 数据刷新时间」两行 |

## 视觉
- 默认：白色卡片，圆角 12，内边距 8 / 16，纵向间距 8；12px / 行高 18 / `text-3`；标题「数据来源」16px / 24 / 600 / text-1。
- `card`：`fill-1` 灰底、内边距 16，其余相同（目前仅价格详情弹窗使用）。
- 根节点带 `data-gtm-data-source`（`card` 时不带）。

## 待确认
PC 端已把数据说明统一为单一样式；移动端仍保留 `card` 变体，是否统一待确认（会改变价格详情弹窗底部外观）。
