import { DICT_TYPE } from '@/utils/constants'
import { getDictObj } from '@/utils/dict'

/** 运行状态字典颜色对应的边框；类名需写全，供 UnoCSS 静态提取 */
const RUN_BORDER_CLASSES: Record<string, string> = {
  primary: 'border-[var(--el-color-primary)]',
  success: 'border-[var(--el-color-success)]',
  danger: 'border-[var(--el-color-danger)]',
  warning: 'border-[var(--el-color-warning)]',
  info: 'border-[var(--el-color-info)]'
}

/** 节点运行状态对应的边框类名；没有运行状态或字典无颜色时为空 */
export function getRunBorderClass(runStatus?: number) {
  if (runStatus === undefined) {
    return ''
  }
  const colorType = getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, runStatus)?.colorType
  return RUN_BORDER_CLASSES[colorType || ''] || ''
}
