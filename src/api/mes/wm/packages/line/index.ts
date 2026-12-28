import request from '@/config/axios'

/** MES 装箱明细分页 Request VO */
export interface MesWmPackageLinePageReqVO extends PageParam {
  packageId?: number // 装箱单 ID
}

/** MES 装箱明细新增/修改 Request VO */
export interface MesWmPackageLineSaveReqVO {
  id?: number // 编号
  packageId: number // 装箱单 ID
  materialStockId?: number // 库存记录 ID
  itemId: number // 产品物料 ID
  quantity: number // 装箱数量
  workOrderId: number // 生产工单 ID
  expireDate?: Date // 有效期
  remark?: string // 备注
}

/** MES 装箱明细 Response VO */
export interface MesWmPackageLineRespVO {
  id: number // 编号
  packageId: number // 装箱单 ID
  materialStockId?: number // 库存记录 ID
  itemId: number // 产品物料 ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity: number // 装箱数量
  workOrderId?: number // 生产工单 ID
  workOrderCode?: string // 生产工单编号
  batchCode?: string // 批次号
  expireDate?: Date // 有效期
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 新增装箱明细 */
export const createPackageLine = async (data: MesWmPackageLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/package-line/create', data })
}

/** 更新装箱明细 */
export const updatePackageLine = async (data: MesWmPackageLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/package-line/update', data })
}

/** 删除装箱明细 */
export const deletePackageLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/package-line/delete?id=' + id })
}

/** 查询装箱明细 */
export const getPackageLine = async (id: number) => {
  return await request.get<MesWmPackageLineRespVO | null>({
    url: '/mes/wm/package-line/get?id=' + id
  })
}

/** 查询装箱明细分页 */
export const getPackageLinePage = async (params: MesWmPackageLinePageReqVO) => {
  return await request.get<PageResult<MesWmPackageLineRespVO>>({
    url: '/mes/wm/package-line/page',
    params
  })
}
