/**
 * 设计器属性面板的属性目录：只含 templateSafety 允许交给引擎的属性（OPTION_KEYS、PANEL_KEYS、COLUMN_KEYS），
 * 标签、控件与下拉选项按 HiPrint 0.0.62 源码（hiprint.bundle.js 各属性项的 createTarget / getValue）静态抽取后人工校对；
 * 函数类（formatter、styler 等）与 html 不在允许清单里，这里也没有。位置尺寸、字段、图片地址、表格列、纸张、水印、面板排列由专门的编辑器处理。
 * 生成脚本：output/hiprint-delivery.CiHVgpSI/scripts/extract-option-catalog.mjs
 */

export type PrintOptionControl = 'select' | 'input' | 'textarea' | 'number' | 'switch' | 'color'

export interface PrintOptionMeta {
  label: string
  control: PrintOptionControl
  valueType: 'string' | 'number' | 'boolean'
  options: { value: string; label: string }[]
}

export const PRINT_OPTION_CATALOG: Record<string, PrintOptionMeta> = {
  align: {
    label: '单元格左右对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '两端对齐' }
    ]
  },
  autoCompletion: {
    label: '自动补全空行',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  axis: {
    label: '拖动方向',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'h', label: '横向' },
      { value: 'v', label: '竖向' }
    ]
  },
  backgroundColor: {
    label: '背景颜色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  barAutoWidth: {
    label: '条码自动增宽',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  barColor: {
    label: '条码颜色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  barTextMode: {
    label: '条码文本模式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'text', label: '单独文本' },
      { value: 'svg', label: 'svg文本' }
    ]
  },
  barWidth: {
    label: '条码宽度',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' }
    ]
  },
  barcodeMode: {
    label: '条形码格式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'CODE128A', label: 'CODE128A' },
      { value: 'CODE128B', label: 'CODE128B' },
      { value: 'CODE128C', label: 'CODE128C' },
      { value: 'CODE39', label: 'CODE39' },
      { value: 'EAN13', label: 'EAN-13' },
      { value: 'EAN8', label: 'EAN-8' },
      { value: 'EAN5', label: 'EAN-5' },
      { value: 'EAN2', label: 'EAN-2' },
      { value: 'UPC', label: 'UPC（A）' },
      { value: 'ITF', label: 'ITF' },
      { value: 'ITF14', label: 'ITF-14' },
      { value: 'MSI', label: 'MSI' },
      { value: 'MSI10', label: 'MSI10' },
      { value: 'MSI11', label: 'MSI11' },
      { value: 'MSI1010', label: 'MSI1010' },
      { value: 'MSI1110', label: 'MSI1110' },
      { value: 'Pharmacode', label: 'Pharmacode' }
    ]
  },
  barcodeType: {
    label: '条码类型',
    control: 'input',
    valueType: 'string',
    options: []
  },
  borderBottom: {
    label: '下边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '实线' },
      { value: 'dotted', label: '虚线' }
    ]
  },
  borderColor: {
    label: '边框颜色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  borderLeft: {
    label: '左边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '实线' },
      { value: 'dotted', label: '虚线' }
    ]
  },
  borderRadius: {
    label: '边框圆角',
    control: 'input',
    valueType: 'string',
    options: []
  },
  borderRight: {
    label: '右边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '实线' },
      { value: 'dotted', label: '虚线' }
    ]
  },
  borderStyle: {
    label: '样式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'solid', label: '实线' },
      { value: 'dashed', label: '长虚线' },
      { value: 'dotted', label: '短虚线' }
    ]
  },
  borderTop: {
    label: '上边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '实线' },
      { value: 'dotted', label: '虚线' }
    ]
  },
  borderWidth: {
    label: '线宽',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' }
    ]
  },
  checked: {
    label: '显示该列',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  color: {
    label: '字体颜色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  colspan: {
    label: '合并列数',
    control: 'number',
    valueType: 'number',
    options: []
  },
  columnId: {
    label: '列编号',
    control: 'input',
    valueType: 'string',
    options: []
  },
  contentPaddingBottom: {
    label: '下内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingLeft: {
    label: '左内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingRight: {
    label: '右内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingTop: {
    label: '上内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  dataType: {
    label: '数据类型',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'datetime', label: '日期时间' },
      { value: 'boolean', label: '布尔' }
    ]
  },
  descTitle: {
    label: '说明标题',
    control: 'input',
    valueType: 'string',
    options: []
  },
  evenPaperFooter: {
    label: '偶数页页尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  firstPaperFooter: {
    label: '首页页尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  fit: {
    label: '图片缩放',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'contain', label: '等比' },
      { value: 'cover', label: '剪裁' },
      { value: 'fill', label: '填充' },
      { value: 'none', label: '原始尺寸' }
    ]
  },
  fixed: {
    label: '位置固定',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  fontFamily: {
    label: '字体',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'SimSun', label: '宋体' },
      { value: 'Microsoft YaHei', label: '微软雅黑' }
    ]
  },
  fontSize: {
    label: '字体大小',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  fontWeight: {
    label: '字体粗细',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'lighter', label: '更细' },
      { value: 'bold', label: '粗体' },
      { value: 'bolder', label: '粗体+' },
      { value: '100', label: '100' },
      { value: '200', label: '200' },
      { value: '300', label: '300' },
      { value: '400', label: '400' },
      { value: '500', label: '500' },
      { value: '600', label: '600' },
      { value: '700', label: '700' },
      { value: '800', label: '800' },
      { value: '900', label: '900' }
    ]
  },
  format: {
    label: '格式',
    control: 'input',
    valueType: 'string',
    options: []
  },
  gridColumns: {
    label: '一行多组',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '2', label: '2 组' },
      { value: '3', label: '3 组' },
      { value: '4', label: '4 组' }
    ]
  },
  gridColumnsDirection: {
    label: '一行多组排列',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '纵向' },
      { value: 'horizontal', label: '横向' }
    ]
  },
  gridColumnsGutter: {
    label: '一行多组间隔',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.25', label: '7.25pt' },
      { value: '8.5', label: '8.5pt' },
      { value: '9', label: '9pt' }
    ]
  },
  groupFields: {
    label: '分组字段（逗号分隔）',
    control: 'input',
    valueType: 'string',
    options: []
  },
  groupSequenceContinue: {
    label: '分组序号续编',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  halign: {
    label: '表格头单元格左右对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '两端对齐' }
    ]
  },
  hideTitle: {
    label: '隐藏标题',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  lHeight: {
    label: '最低高度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  lastPaperFooter: {
    label: '尾页页尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  leftOffset: {
    label: '左偏移',
    control: 'number',
    valueType: 'number',
    options: []
  },
  leftSpaceRemoved: {
    label: '移除段落左侧空白',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'true', label: '移除' },
      { value: 'false', label: '不移除' }
    ]
  },
  letterSpacing: {
    label: '字间距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' }
    ]
  },
  lineHeight: {
    label: '字体行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  longTextIndent: {
    label: '每行缩进',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  maxRows: {
    label: '每页最大行数',
    control: 'number',
    valueType: 'number',
    options: []
  },
  oddPaperFooter: {
    label: '奇数页页尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  orient: {
    label: '纸张方向',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '1', label: '纵向' },
      { value: '2', label: '横向' }
    ]
  },
  paddingLeft: {
    label: '左内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  paddingRight: {
    label: '右内边距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  pageBreak: {
    label: '强制分页',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  panelPageRule: {
    label: '分页规则',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'none', label: '不分页' }
    ]
  },
  panelPaperRule: {
    label: '打印规则',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'odd', label: '保持奇数' },
      { value: 'even', label: '保持偶数' }
    ]
  },
  paperNumberContinue: {
    label: '页码续排',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  paperNumberDisabled: {
    label: '隐藏页码',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  paperNumberFormat: {
    label: '页码格式',
    control: 'input',
    valueType: 'string',
    options: []
  },
  qrCodeLevel: {
    label: '二维码容错率',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '1', label: '7% L' },
      { value: '0', label: '15% M' },
      { value: '3', label: '25% Q' },
      { value: '2', label: '30% H' }
    ]
  },
  qrcodeType: {
    label: '二维码类型',
    control: 'input',
    valueType: 'string',
    options: []
  },
  rowsColumnsMergeClean: {
    label: '跨页合并清除',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  rowspan: {
    label: '合并行数',
    control: 'number',
    valueType: 'number',
    options: []
  },
  showCodeTitle: {
    label: '条码下方显示文字',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  showInPage: {
    label: '显示规则',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'none', label: '始终隐藏' },
      { value: 'first', label: '首页' },
      { value: 'odd', label: '奇数页' },
      { value: 'even', label: '偶数页' },
      { value: 'last', label: '尾页' }
    ]
  },
  tableBarcodeMode: {
    label: '条形码格式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认(CODE128A)' },
      { value: 'CODE128A', label: 'CODE128A' },
      { value: 'CODE128B', label: 'CODE128B' },
      { value: 'CODE128C', label: 'CODE128C' },
      { value: 'CODE39', label: 'CODE39' },
      { value: 'EAN-13', label: 'EAN-13' },
      { value: 'EAN-8', label: 'EAN-8' },
      { value: 'EAN-5', label: 'EAN-5' },
      { value: 'EAN-2', label: 'EAN-2' },
      { value: 'UPC（A）', label: 'UPC（A）' },
      { value: 'ITF', label: 'ITF' },
      { value: 'ITF-14', label: 'ITF-14' },
      { value: 'MSI', label: 'MSI' },
      { value: 'MSI10', label: 'MSI10' },
      { value: 'MSI11', label: 'MSI11' },
      { value: 'MSI1010', label: 'MSI1010' },
      { value: 'MSI1110', label: 'MSI1110' },
      { value: 'Pharmacode', label: 'Pharmacode' }
    ]
  },
  tableBodyCellBorder: {
    label: '表体单元格边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' }
    ]
  },
  tableBodyRowBorder: {
    label: '表体行边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' },
      { value: 'leftBorder', label: '左边框' },
      { value: 'rightBorder', label: '右边框' },
      { value: 'leftRightBorder', label: '左右边框' },
      { value: 'topBorder', label: '上边框' },
      { value: 'bottomBorder', label: '下边框' },
      { value: 'topBottomBorder', label: '上下边框' }
    ]
  },
  tableBodyRowHeight: {
    label: '表体行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  tableBorder: {
    label: '表格边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' }
    ]
  },
  tableColumnHeight: {
    label: '单元格高度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableFooterBorder: {
    label: '表尾边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' },
      { value: 'leftBorder', label: '左边框' },
      { value: 'rightBorder', label: '右边框' },
      { value: 'leftRightBorder', label: '左右边框' },
      { value: 'topBorder', label: '上边框' },
      { value: 'bottomBorder', label: '下边框' },
      { value: 'topBottomBorder', label: '上下边框' }
    ]
  },
  tableFooterCellBorder: {
    label: '表尾单元格边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' }
    ]
  },
  tableFooterRepeat: {
    label: '表格脚显示',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'no', label: '不显示' },
      { value: 'page', label: '每页显示' },
      { value: 'last', label: '最后显示' }
    ]
  },
  tableHeaderBackground: {
    label: '表头背景',
    control: 'color',
    valueType: 'string',
    options: []
  },
  tableHeaderBorder: {
    label: '表头边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' },
      { value: 'leftBorder', label: '左边框' },
      { value: 'rightBorder', label: '右边框' },
      { value: 'leftRightBorder', label: '左右边框' },
      { value: 'topBorder', label: '上边框' },
      { value: 'bottomBorder', label: '下边框' },
      { value: 'topBottomBorder', label: '上下边框' }
    ]
  },
  tableHeaderCellBorder: {
    label: '表头单元格边框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'border', label: '有边框' },
      { value: 'noBorder', label: '无边框' }
    ]
  },
  tableHeaderFontSize: {
    label: '表头字体大小',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  tableHeaderFontWeight: {
    label: '表头字体粗细',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'lighter', label: '更细' },
      { value: 'bold', label: '粗体' },
      { value: 'bolder', label: '粗体+' },
      { value: '100', label: '100' },
      { value: '200', label: '200' },
      { value: '300', label: '300' },
      { value: '400', label: '400' },
      { value: '500', label: '500' },
      { value: '600', label: '600' },
      { value: '700', label: '700' },
      { value: '800', label: '800' },
      { value: '900', label: '900' }
    ]
  },
  tableHeaderRepeat: {
    label: '表格头显示',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'page', label: '每页显示' },
      { value: 'first', label: '首页显示' },
      { value: 'none', label: '不显示' }
    ]
  },
  tableHeaderRowHeight: {
    label: '表头行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  tableQRCodeLevel: {
    label: '二维码容错率',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '默认' },
      { value: '1', label: '7% L' },
      { value: '0', label: '15% M' },
      { value: '3', label: '25% Q' },
      { value: '2', label: '30% H' }
    ]
  },
  tableSummary: {
    label: '底部聚合',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '不聚合' },
      { value: 'count', label: '计数' },
      { value: 'sum', label: '合计' },
      { value: 'avg', label: '平均值' },
      { value: 'min', label: '最小值' },
      { value: 'max', label: '最大值' },
      { value: 'text', label: '文本' }
    ]
  },
  tableSummaryAlign: {
    label: '底部聚合类型左右对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '两端对齐' }
    ]
  },
  tableSummaryColspan: {
    label: '聚合合并列数',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableSummaryNumFormat: {
    label: '聚合小数位数',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableSummaryText: {
    label: '底部聚合文本',
    control: 'input',
    valueType: 'string',
    options: []
  },
  tableSummaryTitle: {
    label: '聚合标题显示',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  tableTextType: {
    label: '字段类型',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认(文本)' },
      { value: 'text', label: '文本' },
      { value: 'sequence', label: '序号' },
      { value: 'barcode', label: '条形码' },
      { value: 'qrcode', label: '二维码' },
      { value: 'image', label: '图片' }
    ]
  },
  testData: {
    label: '测试数据',
    control: 'input',
    valueType: 'string',
    options: []
  },
  textAlign: {
    label: '左右对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '两端对齐' }
    ]
  },
  textContentVerticalAlign: {
    label: '上下对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'middle', label: '垂直居中' },
      { value: 'bottom', label: '底部' }
    ]
  },
  textContentWrap: {
    label: '文本换行',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'nowrap', label: '不换行' },
      { value: 'clip', label: '不换行&隐藏' },
      { value: 'ellipsis', label: '不换行&省略' }
    ]
  },
  textDecoration: {
    label: '文本修饰',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'underline', label: '下划线' },
      { value: 'overline', label: '上划线' },
      { value: 'line-through', label: '穿梭线' }
    ]
  },
  textType: {
    label: '打印类型',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '文本' },
      { value: 'barcode', label: '条形码' },
      { value: 'qrcode', label: '二维码' }
    ]
  },
  title: {
    label: '标题',
    control: 'textarea',
    valueType: 'string',
    options: []
  },
  topOffset: {
    label: '顶部偏移',
    control: 'number',
    valueType: 'number',
    options: []
  },
  transform: {
    label: '旋转角度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  unShowInPage: {
    label: '隐藏规则',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'first', label: '首页' },
      { value: 'last', label: '尾页' }
    ]
  },
  upperCase: {
    label: '金额大写',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: '0', label: '整数' },
      { value: '1', label: '小写' },
      { value: '2', label: '大写' },
      { value: '3', label: '金额大写（元角分）' }
    ]
  },
  vAlign: {
    label: '单元格上下对齐',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '默认' },
      { value: 'top', label: '上' },
      { value: 'middle', label: '中' },
      { value: 'bottom', label: '下' }
    ]
  },
  width: {
    label: '宽度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  zIndex: {
    label: '元素层级',
    control: 'number',
    valueType: 'number',
    options: []
  }
}

/** 开关属性的序列化合同：开、关各写什么值，当前值（含缺省）是否按开处理 */
export interface PrintSwitchContract {
  on: any
  off: any // 关闭时写入的值；undefined 表示删除该键（缺省即关）
  isOn: (value: unknown) => boolean // 判断当前值是否为开
}

/**
 * 与通用合同（开写 true，关删除，缺省为关）不同的开关，按 0.0.62 源码逐项核对（frontend-closure/hiprint.pretty.js）：
 * 1. paperNumberContinue：getPanelEntity 写 `null == x || x`，缺省为续排，关闭必须写 false；
 * 2. tableSummaryTitle：TableExcelHelper 判断 `null == t || 1 == t`，缺省显示，隐藏必须写 false；
 * 3. checked（表格列显示）：列构造 `0 != t.checked`，缺省显示，隐藏必须写 false；
 * 4. barAutoWidth：运行时比较 `"true" === this.barAutoWidth`，开必须写字符串 'true'（布尔 true 不生效），缺省为关
 */
const DEFAULT_SWITCH: PrintSwitchContract = {
  on: true,
  off: undefined,
  isOn: (value) => value === true || value === 'true'
}
const DEFAULT_ON_SWITCH: PrintSwitchContract = {
  on: true,
  off: false,
  isOn: (value) => value === undefined || value === null || (value !== false && value !== 'false')
}
const SWITCH_CONTRACTS: Record<string, PrintSwitchContract> = {
  paperNumberContinue: DEFAULT_ON_SWITCH,
  tableSummaryTitle: DEFAULT_ON_SWITCH,
  checked: DEFAULT_ON_SWITCH,
  barAutoWidth: { on: 'true', off: undefined, isOn: (value) => value === 'true' }
}

/** 开关属性的取值约定，未单列的用默认约定 */
export const getSwitchContract = (name?: string): PrintSwitchContract =>
  (name && SWITCH_CONTRACTS[name]) || DEFAULT_SWITCH
