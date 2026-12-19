import type { MesWmBarcodeRespVO } from '@/api/mes/wm/barcode'

import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'

/**
 * 构建仓储条码「模板打印」的打印数据（条码详情单条、列表批量共用）：只映射允许打印的字段，不传条码整对象；
 * 数据取自页面已加载的条码行，不再额外读取
 *
 * 打印模板按这些字段绑定：bizCode、bizName、bizTypeName、content、formatName、printTime
 */
export function buildBarcodePrintData(
  row: Partial<MesWmBarcodeRespVO>,
  printTime: Date = new Date()
) {
  return {
    bizCode: row.bizCode || '',
    bizName: row.bizName || '',
    bizTypeName: getDictLabel(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE, row.bizType),
    content: row.content || '',
    formatName: getDictLabel(DICT_TYPE.MES_WM_BARCODE_FORMAT, row.format),
    printTime: formatDateTime(printTime)
  }
}
