import request from '@/config/axios'

/** ERP 仓库分页 Request VO */
export interface ErpWarehousePageReqVO extends PageParam {
  name?: string // 仓库名称
  status?: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 仓库 Response VO */
export interface ErpWarehouseRespVO {
  id: number // 仓库编号
  name: string // 仓库名称
  address?: string // 仓库地址
  sort: number // 排序
  remark?: string // 备注
  principal?: string // 负责人
  warehousePrice?: number // 仓储费，单位：元
  truckagePrice?: number // 搬运费，单位：元
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  defaultStatus?: boolean // 是否默认
  createTime: Date // 创建时间
}

/** ERP 仓库新增/修改 Request VO */
export interface ErpWarehouseSaveReqVO {
  id?: number // 仓库编号
  name: string // 仓库名称
  address?: string // 仓库地址
  sort: number // 排序
  remark?: string // 备注
  principal?: string // 负责人
  warehousePrice?: number // 仓储费，单位：元
  truckagePrice?: number // 搬运费，单位：元
  status: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** 查询仓库分页 */
export const getWarehousePage = async (params: ErpWarehousePageReqVO) => {
  return await request.get<PageResult<ErpWarehouseRespVO[]>>({ url: `/erp/warehouse/page`, params })
}

/** 查询仓库精简列表 */
export const getWarehouseSimpleList = async () => {
  return await request.get<ErpWarehouseRespVO[]>({ url: `/erp/warehouse/simple-list` })
}

/** 查询仓库 */
export const getWarehouse = async (id: number) => {
  return await request.get<ErpWarehouseRespVO>({ url: `/erp/warehouse/get?id=` + id })
}

/** 新增仓库 */
export const createWarehouse = async (data: ErpWarehouseSaveReqVO) => {
  return await request.post<number>({ url: `/erp/warehouse/create`, data })
}

/** 更新仓库 */
export const updateWarehouse = async (data: ErpWarehouseSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/warehouse/update`, data })
}

/** 更新仓库默认状态 */
export const updateWarehouseDefaultStatus = async (id: number, defaultStatus: boolean) => {
  return await request.put<boolean>({
    url: `/erp/warehouse/update-default-status`,
    params: {
      id,
      defaultStatus
    }
  })
}

/** 删除仓库 */
export const deleteWarehouse = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/warehouse/delete?id=` + id })
}

/** 导出仓库 Excel */
export const exportWarehouse = async (params: ErpWarehousePageReqVO) => {
  return await request.download<Blob>({ url: `/erp/warehouse/export-excel`, params })
}
