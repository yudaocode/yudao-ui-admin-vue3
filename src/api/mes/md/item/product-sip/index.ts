import request from '@/config/axios'

/** MES 产品SIP分页 Request VO */
export interface MesMdProductSipPageReqVO extends PageParam {
  itemId?: number // 物料产品ID
  title?: string // 标题
}

/** MES 产品SIP新增/修改 Request VO */
export interface MesMdProductSipSaveReqVO {
  id?: number // SIP编号
  itemId: number // 物料产品ID
  sort: number // 排列顺序
  processId?: number // 工序ID
  title: string // 标题
  description?: string // 详细描述
  url?: string // 图片地址
  remark?: string // 备注
}

/** MES 产品SIP Response VO */
export interface MesMdProductSipRespVO {
  id: number // SIP编号
  itemId: number // 物料产品ID
  sort: number // 排列顺序
  processId?: number // 工序ID
  title: string // 标题
  description?: string // 详细描述
  url?: string // 图片地址
  remark?: string // 备注
  createTime: Date // 创建时间
  processCode?: string // 工序编号
  processName?: string // 工序名称
}

/** 新增产品SIP */
export const createProductSip = async (data: MesMdProductSipSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/product-sip/create`, data })
}

/** 更新产品SIP */
export const updateProductSip = async (data: MesMdProductSipSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/product-sip/update`, data })
}

/** 删除产品SIP */
export const deleteProductSip = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/product-sip/delete?id=` + id })
}

/** 查询产品SIP */
export const getProductSip = async (id: number) => {
  return await request.get<MesMdProductSipRespVO>({ url: `/mes/md/product-sip/get?id=` + id })
}

/** 查询产品SIP分页 */
export const getProductSipPage = async (params: MesMdProductSipPageReqVO) => {
  return await request.get<PageResult<MesMdProductSipRespVO[]>>({
    url: `/mes/md/product-sip/page`,
    params
  })
}

/** 按物料产品编号查询产品SIP列表 */
export const getProductSipListByItemId = async (itemId: number) => {
  return await request.get<MesMdProductSipRespVO[]>({
    url: `/mes/md/product-sip/list-by-item-id?itemId=` + itemId
  })
}
