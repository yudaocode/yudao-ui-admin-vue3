import { getErrorCode } from '@/config/axios/error'
import { SurveyErrorCodeEnum } from '@/utils/constants'

/** 是否草稿冲突，即草稿已被其他协作者或窗口修改 */
export function isDraftConflict(error: unknown): boolean {
  return getErrorCode(error) === SurveyErrorCodeEnum.DRAFT_CONFLICT
}
