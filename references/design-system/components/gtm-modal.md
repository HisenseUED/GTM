# GtmModal 弹窗外壳

路径：`components/gtm/gtm-modal.vue`。版式对齐 Figma「[G]内外销营销平台_1典型页面」中的「对话框布局方案」（节点 5561:47014）。

## Props
| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `show` | `boolean` | 必填 | `v-model:show` |
| `title` | `string` | 必填 | 标题（同时作为无障碍名称） |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `md` | 宽 400（消息型）/ 520 / 720 / 1000 |
| `status` | `'info' \| 'success' \| 'warning' \| 'error'` | 无 | 仅 `xs`：标题左侧 20px 状态图标。**没有状态含义就不传，不显示图标** |
| `divided` | `boolean` | `false` | 标题栏下、底部栏上带 1px 分割线。**含表单的弹窗传，只有文字 / 只读详情的不传** |
| `maxHeight` | `number` | `0` | 最大高度 px；不传取「视口高度 − 96」；超出时内容区滚动 |
| `flushTop` | `boolean` | `false` | 内容区顶部不留内边距，内容紧接标题栏（标题栏下直接是表格的只读弹窗，如文件库预览 / 表结构） |
| `fixedHeight` | `boolean` | `false` | 固定高度 600（Figma 特大尺寸表格弹窗），视口不足时取「视口高度 − 96」 |

## 插槽与事件
| 名称 | 位置 | 说明 |
| --- | --- | --- |
| 默认 | 内容区 | 内边距 24 |
| `title-extra` | 标题右侧同一行 | 帮助图标（16）或副标题。自带 14/22 `text-3`、不换行，与标题间距 12；标题过长时优先省略标题。多项内容之间的间距由使用方控制（如文件库预览用 16） |
| `banner` | 标题栏下方 | 通栏提示条，高 40，内边距 9 / 16，info 底色；自带 flex + 间距 8，放「图标 + 文字」 |
| `pagination` | 内容区与底部栏之间 | 高 52，内边距 0 / 24 / 24，内容右对齐。放 `n-pagination` 并用 `#prefix` 写「共 N 条」（与页面表格分页一致） |
| `footer-left` | 底部栏左侧 | 「已选：xxx」文字或「重置」按钮 |
| `footer` | 底部栏右侧 | 按钮右对齐，间距 8 |
| 事件 `update:show` / `closed` | | `closed` 在离场动画结束后触发 |

底部栏只在有 `footer` 或 `footer-left` 插槽时渲染。

## 消息型 `xs`（400 宽，Figma「简单模式」）
只有文字内容的弹窗用它，与[删除确认](./delete-confirm.md)是同一套版式。Figma 来源：「对话框布局方案」小尺寸（节点 5571:55752「信息通知」、5571:55921「转化成功」、5564:49769「删除确认」）。

- 圆角 8，内边距 24 / 32 / 32。
- **没有关闭按钮、没有分割线**，只能通过底部按钮关闭。
- 标题 16px 加粗 / 行高 24；有 `status` 时左侧加 20px 图标（间距 8）：`info` 蓝、`success` 绿、`warning` 橙、`error` 红。标题与正文间距 16。
- 正文 14 / 22 text-1，直接写在默认插槽里，不用再包 `<p>`。
- 底部按钮右对齐、间距 8，与正文间距 24；只有一个确认动作时只放主按钮。
- 图标只在**有状态含义**时使用（如「转化成功」「信息通知」「删除确认」）；普通提示不加。

```vue
<gtm-modal v-model:show="visible" title="转化成功" size="xs" status="success">
  已为该型号生成跟进任务，可在「处理中」查看进度。
  <template #footer>
    <n-button @click="visible = false">确定</n-button>
    <n-button type="primary" @click="viewTask">查看任务</n-button>
  </template>
</gtm-modal>
```

## 版式（sm / md / lg 共用）
- 白底、圆角 12（沿用项目规范，Figma 参考稿为 4，不跟随）。
- **标题栏**：高 48，内边距 12 / 20，标题 16px 加粗 / 行高 24 / text-1；关闭图标 16px、text-2，**图标距右边 20**。
- **内容区**：四周内边距 24，内容宽度 = 弹窗宽 − 48。
- **底部栏**：内边距 16 / 20，按钮间距 8，右对齐；取消在左、主操作在右。设计稿高 64（按钮 32），实际按钮沿用全局 34，见下方规则。
- 表单项行距 76（控件 + 下方预留 20 给校验信息）。

| 尺寸 | 内容排法 | 高度 |
| --- | --- | --- |
| `sm` 520 | 单列，表单项宽 472（单选、复选框组、说明） | 随内容，单项时约 236 |
| `md` 720 | **双列**，列宽相等、列间距 24（Figma 324 + 24 + 324），或单列大文本 | 随内容 |
| `lg` 1000 | 表格 / 穿梭 / 选择类。顶部可选标签页（高 40）、筛选面板（高 252）；表格行高 36 | 固定 600 = 标题 48 + 内容 436 + 分页 52 + 底部 64，用 `fixedHeight` |

## 规则
- **分割线**：有表单（输入、选择、勾选、可编辑表格）→ 传 `divided`；只读详情、图表 → 不传，靠留白区分；`xs` 消息型本身没有标题栏分割线，不需要传。
- **不允许点遮罩关闭**（`mask-closable=false`），只能通过右上角 ✕ 或底部按钮。
- 宽度最大 `100vw − 48px`。
- 只有确认型操作时只放主操作按钮（如竞品百科只放「AI追问」）。
- 删除确认**不要**用本组件，用 [useGtmDeleteConfirm](./delete-confirm.md)（与 `xs` 同版式，已内置警示图标和危险色按钮）。
- 弹窗内的 `n-form` 用上下排布（`label-placement="top"`）。
- **底部按钮沿用全局按钮样式**（目前高 34），不要在弹窗里单独设高度。因此 `sm / md / lg` 底部栏实际约 66（设计稿 64），`xs` 总高 176；删除确认用同样的全局按钮，高度与 `xs` 一致。设计稿按钮高 32，是否统一到 32 见 [buttons](./buttons.md)。

## 现有弹窗的分割线
| 带 `divided` | 不带 |
| --- | --- |
| 导出报告、价格异常处理、管理重点产品、重命名对话、反馈、底价维护、新建活动 | 证据链、价格详情（只读表格）、竞品百科 |

## 示例
```vue
<gtm-modal divided v-model:show="visible" title="新建活动" size="md">
  <template #banner><icon-info-circle-fill :size="16" /> 提示内容</template>
  <n-form label-placement="top" :class="$style.grid">…</n-form>
  <template #footer-left>已选：3 项</template>
  <template #footer>
    <n-button @click="visible = false">取消</n-button>
    <n-button type="primary" @click="submit">确定</n-button>
  </template>
</gtm-modal>
```
