import request from '@/config/axios'

/** MES 车间分页 Request VO */
export interface MesMdWorkshopPageReqVO extends PageParam {
  code?: string // 车间编码
  name?: string // 车间名称
  status?: number // 状态
}

/** MES 车间新增/修改 Request VO */
export interface MesMdWorkshopSaveReqVO {
  id?: number // 车间编号
  code: string // 车间编码
  name: string // 车间名称
  area?: number // 面积
  chargeUserId?: number // 负责人用户编号
  status: number // 状态
  remark?: string // 备注
}

/** MES 车间 Response VO */
export interface MesMdWorkshopRespVO {
  id: number // 车间编号
  code: string // 车间编码
  name: string // 车间名称
  area?: number // 面积
  chargeUserId?: number // 负责人用户编号
  chargeUserName?: string // 负责人名称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询车间分页 */
export const getWorkshopPage = async (params: MesMdWorkshopPageReqVO) => {
  return await request.get<PageResult<MesMdWorkshopRespVO>>({
    url: `/mes/md-workshop/page`,
    params
  })
}

/** 查询车间精简列表 */
export const getSimpleWorkshopList = async (status?: number) => {
  return await request.get<MesMdWorkshopRespVO[]>({
    url: `/mes/md-workshop/simple-list`,
    params: { status }
  })
}

/** 查询车间 */
export const getWorkshop = async (id: number) => {
  return await request.get<MesMdWorkshopRespVO | null>({ url: `/mes/md-workshop/get?id=` + id })
}

/** 新增车间 */
export const createWorkshop = async (data: MesMdWorkshopSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-workshop/create`, data })
}

/** 更新车间 */
export const updateWorkshop = async (data: MesMdWorkshopSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md-workshop/update`, data })
}

/** 删除车间 */
export const deleteWorkshop = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-workshop/delete?id=` + id })
}

/** 导出车间 Excel */
export const exportWorkshop = async (params: MesMdWorkshopPageReqVO) => {
  return await request.download({ url: `/mes/md-workshop/export-excel`, params })
}
