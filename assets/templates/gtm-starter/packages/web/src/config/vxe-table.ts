/**
 * vxe-table / vxe-grid 全局默认配置
 *
 * 所有 <vxe-table> 和 <vxe-grid> 组件共享，业务组件无需重复声明。
 * 在 main.ts 中通过 app.use(VxeUITable, vxeTableGlobalConfig) 注入。
 */
import { h } from 'vue';
import VxeUI from 'vxe-pc-ui';
import NoData from '@chatbi/shared/components/NoData/index.vue';

/**
 * 注册 NoData 空状态渲染器
 *
 * 所有 vxe-table 实例在无数据时统一使用 NoData 组件替代默认 "暂无数据" 文本。
 * 通过 globalEmptyRender 配置项全局生效，业务组件无需单独声明。
 */
VxeUI.renderer.add('NoData', {
  renderTableEmpty() {
    return h('div', { class: 'vxe-empty-nodata-wrap' }, [h(NoData)]);
  },
});

/** 全局空状态渲染配置（供 vxeTableGlobalConfig.table 引用） */
const globalEmptyRender = { name: 'NoData' };

export const vxeTableGlobalConfig = {
  table: {
    scrollX: { enabled: true },
    scrollY: { enabled: true },
    rowConfig: { isHover: true },
    emptyRender: globalEmptyRender,
  },
  grid: {
    emptyRender: globalEmptyRender,
  },
};
