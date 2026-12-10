import request from '@/config/axios'

/** MES 外协入库单行分页 Request VO */
export interface MesWmOutsourceReceiptLinePageReqVO extends PageParam {
  receiptId?: number // 入库单编号
  itemId?: number // 物料编号
}

/** MES 外协入库单行新增/修改 Request VO */
export interface MesWmOutsourceReceiptLineSaveReqVO {
  id?: number // 编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  quantity: number // 入库数量
  productionDate?: string // 生产日期
  expireDate?: string // 有效期
  lotNumber?: string // 生产批号
  iqcCheckFlag?: boolean // 是否需要质检
  remark?: string // 备注
}

/** MES 外协入库单行 Response VO */
export interface MesWmOutsourceReceiptLineRespVO {
  id: number // 编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 入库数量
  batchId?: number // 批次编号
  batchCode?: string // 批次编码
  productionDate?: string // 生产日期
  expireDate?: string // 有效期
  lotNumber?: string // 生产批号
  iqcCheckFlag?: boolean // 是否需要质检
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询外协入库单行分页 */
export const getOutsourceReceiptLinePage = async (params: MesWmOutsourceReceiptLinePageReqVO) => {
  return await request.get<PageResult<MesWmOutsourceReceiptLineRespVO[]>>({
    url: '/mes/wm/outsource-receipt-line/page',
    params
  })
}

/** 查询外协入库单行 */
export const getOutsourceReceiptLine = async (id: number) => {
  return await request.get<MesWmOutsourceReceiptLineRespVO>({
    url: '/mes/wm/outsource-receipt-line/get?id=' + id
  })
}

/** 新增外协入库单行 */
export const createOutsourceReceiptLine = async (data: MesWmOutsourceReceiptLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/outsource-receipt-line/create', data })
}

/** 更新外协入库单行 */
export const updateOutsourceReceiptLine = async (data: MesWmOutsourceReceiptLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt-line/update', data })
}

/** 删除外协入库单行 */
export const deleteOutsourceReceiptLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/outsource-receipt-line/delete?id=' + id })
}
