import request from '@/config/axios'

/** MES 仓库分页 Request VO */
export interface MesWmWarehousePageReqVO extends PageParam {
  code?: string // 仓库编码
  name?: string // 仓库名称
  frozen?: boolean // 是否冻结
}

/** MES 仓库新增/修改 Request VO */
export interface MesWmWarehouseSaveReqVO {
  id?: number // 编号
  code: string // 仓库编码
  name: string // 仓库名称
  address?: string // 仓库地址
  area?: number // 面积
  chargeUserId?: number // 负责人用户编号
  frozen: boolean // 是否冻结
  remark?: string // 备注
}

/** MES 仓库 Response VO */
export interface MesWmWarehouseRespVO {
  id: number // 编号
  code: string // 仓库编码
  name: string // 仓库名称
  address?: string // 仓库地址
  area?: number // 面积
  chargeUserId?: number // 负责人用户编号
  frozen: boolean // 是否冻结
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询仓库分页 */
export const getWarehousePage = async (params: MesWmWarehousePageReqVO) => {
  return await request.get<PageResult<MesWmWarehouseRespVO[]>>({
    url: '/mes/wm/warehouse/page',
    params
  })
}

/** 查询仓库精简列表 */
export const getSimpleWarehouseList = async () => {
  return await request.get<MesWmWarehouseRespVO[]>({ url: '/mes/wm/warehouse/simple-list' })
}

/** 查询仓库 */
export const getWarehouse = async (id: number) => {
  return await request.get<MesWmWarehouseRespVO>({ url: '/mes/wm/warehouse/get?id=' + id })
}

/** 新增仓库 */
export const createWarehouse = async (data: MesWmWarehouseSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/warehouse/create', data })
}

/** 更新仓库 */
export const updateWarehouse = async (data: MesWmWarehouseSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/warehouse/update', data })
}

/** 删除仓库 */
export const deleteWarehouse = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/warehouse/delete?id=' + id })
}
