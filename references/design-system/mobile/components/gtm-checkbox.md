# GtmCheckbox 多选框

路径：`components/gtm/gtm-checkbox.vue`。管理重点产品、文件库附件选择共用的统一多选框。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `checked` | `boolean` | 是否选中（受控） |

仅展示，没有内部状态，点击由外层行处理（父级翻转 `checked`）。18px 方框、圆角 4：未选中为 `border-3` 描边；选中为主色底 + 白色 12px 勾。不要再用 Vant `van-checkbox` 做同类选择。
