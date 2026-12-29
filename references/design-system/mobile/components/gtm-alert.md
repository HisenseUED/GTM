# GtmAlert 全局提示

路径：`components/gtm/gtm-alert.vue`。页面级说明 / 提醒。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `type` | `'info' \| 'warning' \| 'success' \| 'error'` | `info` | 语义类型 |
| `closable` | `boolean` | `false` | 右侧关闭 |

事件：`close`。默认插槽为正文。

## 视觉
- 左 16px 图标 + 文案；1px 语义色描边 + 浅色底；圆角 8；内边距 9 / 12；12px / 行高 18；**文字统一 text-1**。
- 颜色：info 蓝（`link / link-bg`）、warning 橙、success 绿、error 红。

## 规则
- 同一页面的多条说明合并成一条；关闭只对本次页面有效。
