import request from '@/config/axios'

/** MES 工艺路线分页 Request VO */
export interface MesProRoutePageReqVO extends PageParam {
  code?: string // 工艺路线编码
  name?: string // 工艺路线名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 工艺路线新增/修改 Request VO */
export interface MesProRouteSaveReqVO {
  id?: number // 编号
  code: string // 工艺路线编码
  name: string // 工艺路线名称
  description?: string // 工艺路线说明
  remark?: string // 备注
}

/** MES 工艺路线 Response VO */
export interface MesProRouteRespVO {
  id: number // 编号
  code: string // 工艺路线编码
  name: string // 工艺路线名称
  description?: string // 工艺路线说明
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询工艺路线分页 */
export const getRoutePage = async (params: MesProRoutePageReqVO) => {
  return await request.get<PageResult<MesProRouteRespVO[]>>({ url: `/mes/pro/route/page`, params })
}

/** 查询工艺路线精简列表 */
export const getRouteSimpleList = async () => {
  return await request.get<MesProRouteRespVO[]>({ url: `/mes/pro/route/simple-list` })
}

/** 查询工艺路线 */
export const getRoute = async (id: number) => {
  return await request.get<MesProRouteRespVO>({ url: `/mes/pro/route/get?id=` + id })
}

/** 新增工艺路线 */
export const createRoute = async (data: MesProRouteSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/route/create`, data })
}

/** 更新工艺路线 */
export const updateRoute = async (data: MesProRouteSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/route/update`, data })
}

/** 更新工艺路线状态 */
export const updateRouteStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/mes/pro/route/update-status?id=` + id + `&status=` + status
  })
}

/** 删除工艺路线 */
export const deleteRoute = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/route/delete?id=` + id })
}

/** 导出工艺路线 Excel */
export const exportRoute = async (params: MesProRoutePageReqVO) => {
  return await request.download({ url: `/mes/pro/route/export-excel`, params })
}
