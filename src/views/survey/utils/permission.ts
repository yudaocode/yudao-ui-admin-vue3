import { SurveyPermissionLevelEnum } from '@/utils/constants'

/**
 * 是否问卷负责人，管理员等同负责人
 *
 * @param level 权限级别，参见 SurveyPermissionLevelEnum 枚举
 */
export function isSurveyOwner(level: number | undefined): boolean {
  return level === SurveyPermissionLevelEnum.OWNER
}

/**
 * 是否可编辑问卷，包含负责人与读写协作者
 *
 * @param level 权限级别，参见 SurveyPermissionLevelEnum 枚举
 */
export function canWriteSurvey(level: number | undefined): boolean {
  return isSurveyOwner(level) || level === SurveyPermissionLevelEnum.WRITE
}
