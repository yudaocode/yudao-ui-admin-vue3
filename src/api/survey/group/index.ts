import request from '@/config/axios'

/** 问卷分组列表 Request VO */
export interface SurveyGroupListReqVO {
  name?: string // 分组名称，模糊匹配
}

/** 问卷分组创建/修改 Request VO */
export interface SurveyGroupSaveReqVO {
  id?: number // 分组编号
  parentId: number // 上级分组编号，0 表示顶级
  name: string // 分组名称
  sort: number // 显示排序
}

/** 问卷分组 Response VO */
export interface SurveyGroupRespVO {
  id: number // 分组编号
  parentId: number // 上级分组编号，0 表示顶级
  name: string // 分组名称
  sort: number // 显示排序
  surveyCount?: number // 问卷数量，仅分组列表返回
  children?: SurveyGroupRespVO[] // 下级分组，前端构树使用
}

/** 查询问卷分组列表 */
export const getSurveyGroupList = async (params?: SurveyGroupListReqVO) => {
  return await request.get<SurveyGroupRespVO[]>({ url: '/survey/group/list', params })
}

/** 查询问卷分组精简列表 */
export const getSimpleSurveyGroupList = async () => {
  return await request.get<SurveyGroupRespVO[]>({ url: '/survey/group/simple-list' })
}

/** 查询问卷分组 */
export const getSurveyGroup = async (id: number) => {
  return await request.get<SurveyGroupRespVO | null>({ url: '/survey/group/get?id=' + id })
}

/** 新增问卷分组 */
export const createSurveyGroup = async (data: SurveyGroupSaveReqVO) => {
  return await request.post<number>({ url: '/survey/group/create', data })
}

/** 更新问卷分组 */
export const updateSurveyGroup = async (data: SurveyGroupSaveReqVO) => {
  return await request.put<boolean>({ url: '/survey/group/update', data })
}

/** 删除问卷分组 */
export const deleteSurveyGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/group/delete?id=' + id })
}
