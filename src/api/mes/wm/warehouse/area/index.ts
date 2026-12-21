import request from '@/config/axios'

/** MES 库位分页 Request VO */
export interface MesWmWarehouseAreaPageReqVO extends PageParam {
  code?: string // 库位编码
  name?: string // 库位名称
  locationId?: number // 库区编号
  positionX?: number // 位置 X
  positionY?: number // 位置 Y
  positionZ?: number // 位置 Z
}

/** MES 库位新增/修改 Request VO */
export interface MesWmWarehouseAreaSaveReqVO {
  id?: number // 编号
  code: string // 库位编码
  name: string // 库位名称
  locationId: number // 库区编号
  area?: number // 面积
  maxLoad?: number // 最大载重
  positionX?: number // 位置 X
  positionY?: number // 位置 Y
  positionZ?: number // 位置 Z
  status: number // 状态
  frozen: boolean // 是否冻结
  allowItemMixing: boolean // 是否允许物料混放
  allowBatchMixing: boolean // 是否允许批次混放
  remark?: string // 备注
}

/** MES 库位 Response VO */
export interface MesWmWarehouseAreaRespVO {
  id: number // 编号
  code: string // 库位编码
  name: string // 库位名称
  locationId: number // 库区编号
  locationName?: string // 库区名称
  warehouseId?: number // 仓库编号
  warehouseName?: string // 仓库名称
  area?: number // 面积
  maxLoad?: number // 最大载重
  positionX?: number // 位置 X
  positionY?: number // 位置 Y
  positionZ?: number // 位置 Z
  status: number // 状态
  frozen: boolean // 是否冻结
  allowItemMixing: boolean // 是否允许物料混放
  allowBatchMixing: boolean // 是否允许批次混放
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询库位分页 */
export const getWarehouseAreaPage = async (params: MesWmWarehouseAreaPageReqVO) => {
  return await request.get<PageResult<MesWmWarehouseAreaRespVO>>({
    url: '/mes/wm/warehouse-area/page',
    params
  })
}

/** 查询库位精简列表 */
export const getSimpleWarehouseAreaList = async (locationId?: number) => {
  return await request.get<MesWmWarehouseAreaRespVO[]>({
    url: '/mes/wm/warehouse-area/simple-list',
    params: { locationId }
  })
}

/** 查询库位 */
export const getWarehouseArea = async (id: number) => {
  return await request.get<MesWmWarehouseAreaRespVO | null>({
    url: '/mes/wm/warehouse-area/get?id=' + id
  })
}

/** 新增库位 */
export const createWarehouseArea = async (data: MesWmWarehouseAreaSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/warehouse-area/create', data })
}

/** 更新库位 */
export const updateWarehouseArea = async (data: MesWmWarehouseAreaSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/warehouse-area/update', data })
}

/** 删除库位 */
export const deleteWarehouseArea = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/warehouse-area/delete?id=' + id })
}
