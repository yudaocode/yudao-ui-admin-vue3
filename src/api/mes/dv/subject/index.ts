import request from '@/config/axios'

/** MES 点检保养项目分页 Request VO */
export interface MesDvSubjectPageReqVO extends PageParam {
  code?: string // 项目编码
  name?: string // 项目名称
  type?: number // 项目类型
  status?: number // 状态
}

/** MES 点检保养项目新增/修改 Request VO */
export interface MesDvSubjectSaveReqVO {
  id?: number // 编号
  code: string // 项目编码
  name?: string // 项目名称
  type: number // 项目类型
  content: string // 项目内容
  standard?: string // 标准
  status: number // 状态
  remark?: string // 备注
}

/** MES 点检保养项目 Response VO */
export interface MesDvSubjectRespVO {
  id: number // 编号
  code: string // 项目编码
  name?: string // 项目名称
  type: number // 项目类型
  content: string // 项目内容
  standard?: string // 标准
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询点检保养项目分页 */
export const getSubjectPage = async (params: MesDvSubjectPageReqVO) => {
  return await request.get<PageResult<MesDvSubjectRespVO[]>>({
    url: `/mes/dv/subject/page`,
    params
  })
}

/** 查询点检保养项目 */
export const getSubject = async (id: number) => {
  return await request.get<MesDvSubjectRespVO>({ url: `/mes/dv/subject/get?id=` + id })
}

/** 新增点检保养项目 */
export const createSubject = async (data: MesDvSubjectSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/subject/create`, data })
}

/** 更新点检保养项目 */
export const updateSubject = async (data: MesDvSubjectSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/subject/update`, data })
}

/** 删除点检保养项目 */
export const deleteSubject = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/subject/delete?id=` + id })
}

/** 导出点检保养项目 Excel */
export const exportSubject = async (params: MesDvSubjectPageReqVO) => {
  return await request.download({ url: `/mes/dv/subject/export-excel`, params })
}
