import request from '@/config/axios'

/** MES 条码清单分页 Request VO */
export interface MesWmBarcodePageReqVO extends PageParam {
  configId?: number // 条码配置编号
  format?: number // 条码格式
  bizType?: number // 业务类型
  content?: string // 条码内容
  bizId?: number // 业务编号
  bizCode?: string // 业务编码
  bizName?: string // 业务名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 条码清单新增/修改 Request VO */
export interface MesWmBarcodeSaveReqVO {
  id?: number // 编号
  configId?: number // 条码配置编号
  bizType: number // 业务类型
  content?: string // 条码内容
  bizId: number // 业务编号
  bizCode: string // 业务编码
  bizName?: string // 业务名称
  status?: number // 状态
  remark?: string // 备注
}

/** MES 条码清单 Response VO */
export interface MesWmBarcodeRespVO {
  id: number // 编号
  configId?: number // 条码配置编号
  format: number // 条码格式
  bizType: number // 业务类型
  content: string // 条码内容
  bizId: number // 业务编号
  bizCode?: string // 业务编码
  bizName?: string // 业务名称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
  printTemplateCode?: string // 打印模板编码（同业务类型、已启用的条码配置所绑定的默认打印模板；为空时使用原条码打印）
}

/** 查询条码分页 */
export const getBarcodePage = async (params: MesWmBarcodePageReqVO) => {
  return await request.get<PageResult<MesWmBarcodeRespVO[]>>({
    url: '/mes/wm/barcode/page',
    params
  })
}

/** 查询条码 */
export const getBarcode = async (id: number) => {
  return await request.get<MesWmBarcodeRespVO>({ url: '/mes/wm/barcode/get?id=' + id })
}

/** 按业务对象查询条码 */
export const getBarcodeByBusiness = async (bizType: number, bizId: number) => {
  return await request.get<MesWmBarcodeRespVO>({
    url: '/mes/wm/barcode/get-by-business',
    params: { bizType, bizId }
  })
}

/** 新增条码 */
export const createBarcode = async (data: MesWmBarcodeSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/barcode/create', data })
}

/** 更新条码 */
export const updateBarcode = async (data: MesWmBarcodeSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/barcode/update', data })
}

/** 删除条码 */
export const deleteBarcode = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/barcode/delete?id=' + id })
}

/** 导出条码清单 Excel */
export const exportBarcode = async (params: MesWmBarcodePageReqVO) => {
  return await request.download({ url: '/mes/wm/barcode/export-excel', params })
}

/** 生成条码内容 */
export const generateBarcodeContent = async (bizType: number, bizCode: string) => {
  return await request.get<string>({
    url: '/mes/wm/barcode/generate-content',
    params: { bizType, bizCode }
  })
}
