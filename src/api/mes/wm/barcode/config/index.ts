import request from '@/config/axios'

/** MES 条码配置分页 Request VO */
export interface MesWmBarcodeConfigPageReqVO extends PageParam {
  format?: number // 条码格式
  bizType?: number // 业务类型
  autoGenerateFlag?: boolean // 是否自动生成
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 条码配置新增/修改 Request VO */
export interface MesWmBarcodeConfigSaveReqVO {
  id?: number // 编号
  format: number // 条码格式
  bizType: number // 业务类型
  contentFormat: string // 内容格式模板
  contentExample?: string // 内容样例
  autoGenerateFlag: boolean // 是否自动生成
  defaultTemplate?: string // 默认打印模板（打印模板编码，留空使用原条码打印）
  status?: number // 状态
  remark?: string // 备注
}

/** MES 条码配置 Response VO */
export interface MesWmBarcodeConfigRespVO {
  id: number // 编号
  format: number // 条码格式
  bizType: number // 业务类型
  contentFormat: string // 内容格式模板
  contentExample?: string // 内容样例
  autoGenerateFlag: boolean // 是否自动生成
  defaultTemplate?: string // 默认打印模板
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询条码配置分页 */
export const getBarcodeConfigPage = async (params: MesWmBarcodeConfigPageReqVO) => {
  return await request.get<PageResult<MesWmBarcodeConfigRespVO[]>>({
    url: '/mes/wm/barcode-config/page',
    params
  })
}

/** 查询条码配置 */
export const getBarcodeConfig = async (id: number) => {
  return await request.get<MesWmBarcodeConfigRespVO>({ url: '/mes/wm/barcode-config/get?id=' + id })
}

/** 新增条码配置 */
export const createBarcodeConfig = async (data: MesWmBarcodeConfigSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/barcode-config/create', data })
}

/** 更新条码配置 */
export const updateBarcodeConfig = async (data: MesWmBarcodeConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/barcode-config/update', data })
}

/** 删除条码配置 */
export const deleteBarcodeConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/barcode-config/delete?id=' + id })
}
