export interface SummaryCardProps {
  title?: string // 标题
  tooltip?: string // 提示信息，为空时不显示提示图标
  icon?: string // 图标（Iconify 名称）
  iconColor?: string // 图标颜色（原子类）
  iconBgColor?: string // 图标背景色（原子类）
  prefix?: string // 数值前缀
  value?: number // 数值
  decimals?: number // 小数位数
  percent?: number | string // 涨跌百分比，未传时不显示涨跌
}
