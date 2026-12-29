<template>
  <section id="overlay">
    <h2 :class="$style.h2">弹窗</h2>
    <demo-block
      id="modal"
      title="GtmModal 弹窗外壳"
      path="components/gtm/gtm-modal.vue"
      desc="尺寸 xs=400（消息型，只有文字）/ sm=520 / md=720 / lg=1000，版式对齐 Figma「对话框布局方案」。含表单的弹窗传 divided（标题栏下、底部栏上有分割线）；只读详情不传。不允许点遮罩关闭。"
      doc="gtm-modal"
    >
      <demo-cell v-for="item in demos" :key="item.key" :label="item.label">
        <n-button @click="open = item.key">{{ item.button }}</n-button>
      </demo-cell>
    </demo-block>
    <demo-block
      id="modal-status"
      title="GtmModal xs · 状态图标"
      path="components/gtm/gtm-modal.vue"
      desc="消息型弹窗标题左侧的 20px 图标，只在有状态含义时使用，颜色：info 蓝、success 绿、warning 橙、error 红。没有含义就不传 status，不显示图标。"
      doc="gtm-modal"
    >
      <demo-cell v-for="s in statuses" :key="s.value" :label="`status=${s.value}`">
        <n-button @click="statusOpen = s.value">{{ s.title }}</n-button>
      </demo-cell>
    </demo-block>
    <demo-block id="delete-confirm" title="删除确认（useGtmDeleteConfirm）" path="hooks/use-gtm-delete-confirm.ts" desc="版式与上面的 xs 消息型一致（宽 400、圆角 8、内边距 24 / 32 / 32）；标题固定「删除确认」+ 橙色警示图标；按钮固定「取消」「确定」，确定为危险色。命令式调用，不要再用 Popconfirm 或自定义标题。" doc="delete-confirm">
      <demo-cell label="点击触发"><n-button @click="askDelete">删除</n-button></demo-cell>
    </demo-block>

    <!-- 四种状态图标共用一个弹窗实例 -->
    <gtm-modal :show="!!statusOpen" :title="currentStatus.title" size="xs" :status="statusOpen || undefined" @update:show="statusOpen = null">
      {{ currentStatus.text }}
      <template #footer>
        <n-button @click="statusOpen = null">取消</n-button>
        <n-button type="primary" @click="statusOpen = null">确定</n-button>
      </template>
    </gtm-modal>
    <!-- 消息型（xs，Figma 简单模式）：只有文字内容；无关闭按钮、无分割线；没有状态含义就不带图标 -->
    <gtm-modal :show="open === 'text'" title="提示" size="xs" @update:show="close">
      该筛选条件下暂无可导出的数据，请调整筛选条件后重试。
      <template #footer>
        <n-button type="primary" @click="close">我知道了</n-button>
      </template>
    </gtm-modal>
    <gtm-modal :show="open === 'info'" title="转化成功" size="xs" status="success" @update:show="close">
      已为该型号生成跟进任务，可在「处理中」查看进度。
      <template #footer>
        <n-button @click="close">确定</n-button>
        <n-button type="primary" @click="close">查看任务</n-button>
      </template>
    </gtm-modal>

    <!-- 单列表单 + 提示条 -->
    <gtm-modal divided :show="open === 'form'" title="价格异常处理" size="sm" @update:show="close">
      <template #banner>
        <icon-info-circle-fill :size="16" :class="$style.bannerIcon" />
        <span>系统会通过「邮件」告知处理联系人</span>
      </template>
      <n-form label-placement="top" :show-feedback="false">
        <n-form-item label="处理联系人"><n-select :options="contacts" placeholder="请选择" /></n-form-item>
      </n-form>
      <template #footer>
        <n-button @click="close">取消</n-button>
        <n-button type="primary" @click="close">确定</n-button>
      </template>
    </gtm-modal>

    <!-- 双列表单 -->
    <gtm-modal divided :show="open === 'form2'" title="新建活动" size="md" @update:show="close">
      <n-form label-placement="top" :class="$style.grid">
        <n-form-item label="活动名称"><n-input placeholder="请输入" /></n-form-item>
        <n-form-item label="活动类型"><n-select :options="contacts" placeholder="请选择" /></n-form-item>
        <n-form-item label="品类"><n-select :options="contacts" placeholder="请选择" /></n-form-item>
        <n-form-item label="渠道"><n-select :options="contacts" placeholder="请选择" /></n-form-item>
      </n-form>
      <template #footer>
        <n-button @click="close">取消</n-button>
        <n-button type="primary" @click="close">确定</n-button>
      </template>
    </gtm-modal>

    <!-- 特大：表格 + 分页条 + 底部左侧 -->
    <gtm-modal divided fixed-height :show="open === 'table'" title="选择商品" size="lg" @update:show="close">
      <n-data-table
        v-model:checked-row-keys="checked"
        :columns="columns"
        :data="rows"
        :row-key="(r: IRow) => r.id"
        :single-line="true"
        size="small"
      />
      <template #pagination>
        <n-pagination :page="1" :page-size="15" :item-count="50" :page-sizes="PAGE_SIZES" show-size-picker show-quick-jumper>
          <template #prefix>共 50 条</template>
        </n-pagination>
      </template>
      <template #footer-left>
        <span :class="$style.total">已选：{{ checked.length }} 项</span>
      </template>
      <template #footer>
        <n-button @click="close">取消</n-button>
        <n-button type="primary" @click="close">确定</n-button>
      </template>
    </gtm-modal>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 弹窗：GtmModal 四种典型版式 / 删除确认
 */
import { computed, ref } from 'vue';
import { NButton, NDataTable, NForm, NFormItem, NInput, NPagination, NSelect, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { IconInfoCircleFill } from '@arco-design/web-vue/es/icon';
import { PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import GtmModal from '@/components/gtm/gtm-modal.vue';
import { useGtmDeleteConfirm } from '@/hooks/use-gtm-delete-confirm';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';

interface IRow {
  id: string;
  model: string;
  category: string;
  price: number;
}

const message = useMessage();
const deleteConfirm = useGtmDeleteConfirm();
// 当前打开的演示弹窗
const open = ref<string | null>(null);
const demos = [
  { key: 'text', label: 'xs · 消息型（无图标）', button: '打开' },
  { key: 'info', label: 'xs · 消息型 + 状态图标', button: '打开' },
  { key: 'form', label: 'sm · 单列表单 + 提示条', button: '打开' },
  { key: 'form2', label: 'md · 双列表单', button: '打开' },
  { key: 'table', label: 'lg · 表格 + 分页条 + 底部左侧', button: '打开' },
];
// 状态图标演示
type StatusKey = 'info' | 'success' | 'warning' | 'error';
const statuses: Array<{ value: StatusKey; title: string; text: string }> = [
  { value: 'info', title: '信息通知', text: '系统会通过「邮件」告知处理联系人。' },
  { value: 'success', title: '转化成功', text: '已为该型号生成跟进任务，可在「处理中」查看进度。' },
  { value: 'warning', title: '操作提醒', text: '该活动已有未处理的价格异常，继续操作将一并清除。' },
  { value: 'error', title: '提交失败', text: '网络异常，请稍后重试。' },
];
const statusOpen = ref<StatusKey | null>(null);
const currentStatus = computed(() => statuses.find((s) => s.value === statusOpen.value) || statuses[0]);
const contacts = ['张三', '李四', '王五'].map((v) => ({ label: v, value: v }));
const checked = ref<string[]>([]);
const rows: IRow[] = Array.from({ length: 8 }, (_, i) => ({
  id: `p${i}`,
  model: `Hisense ${55 + (i % 5) * 10}E8N`,
  category: ['电视', '冰箱', '空调'][i % 3],
  price: 3000 + i * 377,
}));
const columns: DataTableColumns<IRow> = [
  { type: 'selection' },
  { title: '型号', key: 'model' },
  { title: '品类', key: 'category' },
  { title: '价格（元）', key: 'price', align: 'right', render: (r) => r.price.toLocaleString() },
];

/**
 * 关闭演示弹窗
 */
function close(): void {
  open.value = null;
}

/**
 * 打开删除确认
 */
function askDelete(): void {
  deleteConfirm.confirmDelete({
    content: '确定删除「示例产品」吗？删除后无法恢复。',
    onConfirm: () => {
      message.success('已确认删除');
    },
  });
}
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}


.bannerIcon {
  color: @gtm-link;
}

// 双列：列宽相等、列间距 24（Figma 大尺寸 324 + 24 + 324）
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 24px;
}

.total {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}
</style>
