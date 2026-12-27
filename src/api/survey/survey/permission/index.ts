import request from '@/config/axios'

/** 问卷协作者 Response VO */
export interface SurveyPermissionRespVO {
  id: number // 协作编号
  userId: number // 用户编号
  nickname: string // 用户昵称
  deptName: string // 部门名称
  level: number // 权限级别，参见 SurveyPermissionLevelEnum 枚举
  createTime: Date // 添加时间
}

/** 问卷协作者批量创建 Request VO */
export interface SurveyPermissionCreateListReqVO {
  surveyId: number // 问卷编号
  userIds: number[] // 用户编号数组
  level: number // 权限级别，参见 SurveyPermissionLevelEnum 枚举
}

/** 问卷协作者修改 Request VO */
export interface SurveyPermissionUpdateReqVO {
  id: number // 协作编号
  level: number // 权限级别，参见 SurveyPermissionLevelEnum 枚举
}

/** 查询问卷协作者列表 */
export const getSurveyPermissionList = async (surveyId: number) => {
  return await request.get<SurveyPermissionRespVO[]>({
    url: '/survey/permission/list',
    params: { surveyId }
  })
}

/** 批量新增问卷协作者 */
export const createSurveyPermissionList = async (data: SurveyPermissionCreateListReqVO) => {
  return await request.post<boolean>({ url: '/survey/permission/create-list', data })
}

/** 更新问卷协作者 */
export const updateSurveyPermission = async (data: SurveyPermissionUpdateReqVO) => {
  return await request.put<boolean>({ url: '/survey/permission/update', data })
}

/** 删除问卷协作者 */
export const deleteSurveyPermission = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/permission/delete?id=' + id })
}
