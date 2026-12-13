import { erpNumberFormatter } from '@/utils'

const ERP_COUNT_DIGIT = 3

/**
 * 【ERP】格式化数量，保留三位小数
 *
 * 例如说：库存数量
 *
 * @param num 数量
 * @return 格式化后的数量
 */
export function erpCountInputFormatter(num: number | string | undefined) {
  return erpNumberFormatter(num, ERP_COUNT_DIGIT)
}

/**
 * 【ERP】格式化数量，保留三位小数
 *
 * Element Plus 表格列的 formatter，第三个参数是单元格值
 *
 * @param cellValue 数量
 * @return 格式化后的数量
 */
export function erpCountTableColumnFormatter(_: any, __: any, cellValue: any, ___: any) {
  return erpNumberFormatter(cellValue, ERP_COUNT_DIGIT)
}
