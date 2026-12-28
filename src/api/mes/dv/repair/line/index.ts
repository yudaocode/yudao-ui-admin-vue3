import request from '@/config/axios'

/** MES 维修工单行分页 Request VO */
export interface MesDvRepairLinePageReqVO extends PageParam {
  repairId?: number // 维修工单编号
}

/** MES 维修工单行新增/修改 Request VO */
export interface MesDvRepairLineSaveReqVO {
  id?: number // 编号
  repairId: number // 维修工单编号
  subjectId?: number // 点检保养项目编号
  malfunction: string // 故障描述
  malfunctionUrl?: string // 故障图片 URL
  description?: string // 维修描述
  remark?: string // 备注
}

/** MES 维修工单行 Response VO */
export interface MesDvRepairLineRespVO {
  id: number // 编号
  repairId: number // 维修工单编号
  subjectId?: number // 点检保养项目编号
  subjectName?: string // 项目名称
  subjectContent?: string // 项目内容
  subjectStandard?: string // 项目标准
  malfunction: string // 故障描述
  malfunctionUrl?: string // 故障图片 URL
  description?: string // 维修描述
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询维修工单行分页 */
export const getRepairLinePage = async (params: MesDvRepairLinePageReqVO) => {
  return await request.get<PageResult<MesDvRepairLineRespVO>>({
    url: `/mes/dv/repair-line/page`,
    params
  })
}

/** 查询维修工单行 */
export const getRepairLine = async (id: number) => {
  return await request.get<MesDvRepairLineRespVO | null>({
    url: `/mes/dv/repair-line/get?id=` + id
  })
}

/** 新增维修工单行 */
export const createRepairLine = async (data: MesDvRepairLineSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/repair-line/create`, data })
}

/** 更新维修工单行 */
export const updateRepairLine = async (data: MesDvRepairLineSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/repair-line/update`, data })
}

/** 删除维修工单行 */
export const deleteRepairLine = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/repair-line/delete?id=` + id })
}
