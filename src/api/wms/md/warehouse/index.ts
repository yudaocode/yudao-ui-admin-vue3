import request from '@/config/axios'

/** WMS 仓库分页 Request VO */
export interface WmsWarehousePageReqVO extends PageParam {
  code?: string // 仓库编号
  name?: string // 仓库名称
}

/** WMS 仓库新增/修改 Request VO */
export interface WmsWarehouseSaveReqVO {
  id?: number // 编号
  code: string // 仓库编号
  name: string // 仓库名称
  sort: number // 排序
  remark?: string // 备注
}

/** WMS 仓库 Response VO */
export interface WmsWarehouseRespVO {
  id: number // 编号
  code?: string // 仓库编号
  name: string // 仓库名称
  remark?: string // 备注
  sort: number // 排序
  createTime: Date // 创建时间
}

/** 查询仓库分页 */
export const getWarehousePage = async (params: WmsWarehousePageReqVO) => {
  return await request.get<PageResult<WmsWarehouseRespVO[]>>({ url: '/wms/warehouse/page', params })
}

/** 查询仓库精简列表 */
export const getSimpleWarehouseList = async () => {
  return await request.get<WmsWarehouseRespVO[]>({ url: '/wms/warehouse/simple-list' })
}

/** 查询仓库 */
export const getWarehouse = async (id: number) => {
  return await request.get<WmsWarehouseRespVO>({ url: '/wms/warehouse/get?id=' + id })
}

/** 新增仓库 */
export const createWarehouse = async (data: WmsWarehouseSaveReqVO) => {
  return await request.post<number>({ url: '/wms/warehouse/create', data })
}

/** 更新仓库 */
export const updateWarehouse = async (data: WmsWarehouseSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/warehouse/update', data })
}

/** 删除仓库 */
export const deleteWarehouse = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/warehouse/delete?id=' + id })
}

/** 导出仓库 Excel */
export const exportWarehouse = async (params: WmsWarehousePageReqVO) => {
  return await request.download({ url: '/wms/warehouse/export-excel', params })
}
