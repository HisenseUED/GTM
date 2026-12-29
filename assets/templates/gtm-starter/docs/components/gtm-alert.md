# GtmAlert 全局提示

页面级说明、提醒、结果提示。路径：`components/gtm/gtm-alert.vue`。

## 何时用
- 页面顶部的用途 / 要求 / 数据口径说明；操作结果的页内提示。
- 同一页面的多条说明**合并成一条**（如文件库「用途 / 上传要求 / 数据格式」三行），不要拆成多条。

## Props
| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `type` | `'info' \| 'warning' \| 'success' \| 'error'` | `info` | 语义类型 |
| `title` | `string` | `''` | 可选标题，加粗显示在内容上方 |
| `closable` | `boolean` | `false` | 右上角 ✕ |

事件：`close`。插槽：默认插槽为正文。

## 视觉规则
- 左侧 16px 图标 + 文案；1px 语义色描边 + 浅色底 + 圆角 8；**文字统一 text-1**。
- 颜色：info 蓝 `link / link-bg`，warning 橙 `warning / warning-bg`，success 绿 `success / success-bg`，error 红 `danger / danger-bg`。
- 关闭只对本次页面有效，再次进入重新提示（不持久化）。
- `error` 类型使用 `role="alert"`，其余为 `status`。

## 示例
```vue
<gtm-alert type="warning" closable @close="hide">仅支持 xlsx，单文件不超过 10MB。</gtm-alert>
```
