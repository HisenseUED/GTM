/*
 * @Description: GTM 竞价策略助手 Naive UI 主题覆盖（对齐 Figma 设计 token）
 */
import type { ButtonProps, DataTableProps, GlobalThemeOverrides } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';

// 主题色
const PRIMARY = C.primary;
const PRIMARY_HOVER = C.primaryHover;
const PRIMARY_BG = C.primary1;
const TEXT_1 = C.text1;
const TEXT_2 = C.text2;
const TEXT_3 = C.text3;
const BORDER_3 = C.border3;
const FILL_1 = C.fill1;
const FILL_2 = C.fill2;
const FILL_3 = C.fill3;
// 表单项默认外边框（输入框 / 下拉选择 / 日期选择 / 自动完成统一，Figma 1px #E5E6EB）
const FORM_FIELD_BORDER = `1px solid ${FILL_3}`;

// 按钮主题：全局按钮与弹窗内按钮共用（Dialog 内部按钮不继承全局 Button 覆盖，需显式传入）
export const BUTTON_OVERRIDES: ButtonProps['themeOverrides'] = {
  waveOpacity: '0',
  fontWeight: '400',
  // 次要按钮（default，Figma）：填充 color-fill-1 #F7F8FA + 1px color-border-3 #C9CDD4 描边
  color: FILL_1,
  colorHover: FILL_2,
  colorPressed: FILL_3,
  colorFocus: FILL_1,
  border: `1px solid ${BORDER_3}`,
  borderHover: `1px solid ${BORDER_3}`,
  borderPressed: `1px solid ${BORDER_3}`,
  borderFocus: `1px solid ${BORDER_3}`,
  textColor: TEXT_2,
  textColorHover: TEXT_2,
  textColorPressed: TEXT_1,
  textColorFocus: TEXT_2,
  colorFocusPrimary: PRIMARY,
  borderFocusPrimary: `1px solid ${PRIMARY}`,
};
// 全局主题覆盖
export const GTM_THEME_OVERRIDES: GlobalThemeOverrides = {
  common: {
    primaryColor: PRIMARY,
    primaryColorHover: PRIMARY_HOVER,
    primaryColorPressed: PRIMARY_HOVER,
    primaryColorSuppl: PRIMARY,
    errorColor: C.danger,
    errorColorHover: C.dangerHover,
    errorColorPressed: C.dangerPressed,
    warningColor: C.warning,
    successColor: C.success,
    infoColor: C.link,
    textColorBase: TEXT_1,
    textColor1: TEXT_1,
    textColor2: TEXT_2,
    textColor3: TEXT_3,
    placeholderColor: TEXT_3,
    borderColor: BORDER_3,
    dividerColor: FILL_3,
    borderRadius: '4px',
    fontFamily: 'PingFang SC, -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif',
  },
  Button: BUTTON_OVERRIDES,
  // 表单项统一默认外边框；悬停 / 聚焦沿用主题色
  // 输入框
  Input: {
    border: FORM_FIELD_BORDER,
  },
  // 下拉选择
  Select: {
    peers: {
      InternalSelection: {
        border: FORM_FIELD_BORDER,
      },
    },
  },
  // 日期选择
  DatePicker: {
    peers: {
      Input: {
        border: FORM_FIELD_BORDER,
      },
    },
  },
  // 自动完成（内部为输入框，不继承全局 Input 覆盖）
  AutoComplete: {
    peers: {
      Input: {
        border: FORM_FIELD_BORDER,
      },
    },
  },
  Card: {
    borderRadius: '12px',
    titleFontSizeMedium: '16px',
    titleFontWeight: '600',
  },
  // 表格（Figma 117:72406）：白底 / 1px #E5E6EB 外边框 / 圆角 8 / 表头 #F2F3F5 加粗
  DataTable: {
    // 统一表格规范（同问答表格）：表头 fill-1 加粗、行分割线 fill-2、圆角 4、单元格 9 12（行高 40）
    thColor: FILL_1,
    thTextColor: TEXT_1,
    tdTextColor: TEXT_1,
    tdColor: C.white,
    tdColorHover: FILL_1,
    thFontWeight: '600',
    borderColor: FILL_2,
    borderRadius: '4px',
    thPaddingSmall: '9px 12px',
    tdPaddingSmall: '9px 12px',
    fontSizeSmall: '14px',
    fontSizeMedium: '14px',
  },
  Tag: {
    borderRadius: '4px',
  },
  Tooltip: {
    color: C.text1,
    textColor: C.white,
    borderRadius: '4px',
  },
  Dialog: {
    borderRadius: '12px',
  },
  // 分页（Figma 111:66517）：页码 36×36 圆角 4，选中 #E8FFFB + 主色加粗，无描边；
  // 上/下一页无描边；条数选择器 / 跳转输入框 36 高，1px #C9CDD4 描边
  Pagination: {
    itemSizeMedium: '36px',
    itemPaddingMedium: '0',
    itemFontSizeMedium: '14px',
    itemBorderRadius: '4px',
    itemColorActive: PRIMARY_BG,
    itemColorActiveHover: PRIMARY_BG,
    itemBorderActive: '1px solid transparent',
    itemTextColorActive: PRIMARY,
    itemColorHover: FILL_2,
    itemColorPressed: FILL_3,
    buttonBorder: '1px solid transparent',
    buttonBorderHover: '1px solid transparent',
    buttonBorderPressed: '1px solid transparent',
    buttonColorHover: FILL_2,
    buttonColorPressed: FILL_3,
    buttonIconColor: TEXT_2,
    buttonIconColorHover: TEXT_2,
    buttonIconColorPressed: TEXT_2,
    buttonIconSizeMedium: '12px',
    // 禁用态（上/下一页到头）：无背景、无描边，仅文字置灰
    itemColorDisabled: 'transparent',
    itemBorderDisabled: '1px solid transparent',
    inputWidthMedium: '40px',
    jumperFontSizeMedium: '14px',
    jumperTextColor: TEXT_3,
    peers: {
      Select: {
        peers: {
          InternalSelection: { heightMedium: '36px' },
        },
      },
      Input: {
        heightMedium: '36px',
        paddingMedium: '0 8px',
      },
    },
  },
};

// 表格空状态：去掉 n-data-table 默认空状态内边距，由自定义空状态控制高度（Figma 117:72591 高 110）
export const TABLE_EMPTY_OVERRIDES: DataTableProps['themeOverrides'] = {
  emptyPadding: '0',
};
