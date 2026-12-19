import request from '@/config/axios'

/** MES 点检保养方案项目新增 Request VO */
export interface MesDvCheckPlanSubjectSaveReqVO {
  id?: number // 编号
  planId: number // 方案编号
  subjectId: number // 项目编号
  remark?: string // 备注
}

/** MES 点检保养方案项目 Response VO */
export interface MesDvCheckPlanSubjectRespVO {
  id: number // 编号
  planId: number // 方案编号
  subjectId: number // 项目编号
  subjectCode?: string // 项目编码
  subjectName?: string // 项目名称
  subjectType?: number // 项目类型
  subjectContent?: string // 项目内容
  subjectStandard?: string // 标准
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询指定方案的项目列表 */
export const getCheckPlanSubjectListByPlan = async (planId: number) => {
  return await request.get<MesDvCheckPlanSubjectRespVO[]>({
    url: `/mes/dv/check-plan-subject/list-by-plan?planId=` + planId
  })
}

/** 新增方案项目关联 */
export const createCheckPlanSubject = async (data: MesDvCheckPlanSubjectSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/check-plan-subject/create`, data })
}

/** 删除方案项目关联 */
export const deleteCheckPlanSubject = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/check-plan-subject/delete?id=` + id })
}
