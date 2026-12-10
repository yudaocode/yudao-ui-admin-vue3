import request from '@/config/axios'

/** MES 质检方案-产品关联分页 Request VO */
export interface MesQcTemplateItemPageReqVO extends PageParam {
  templateId?: number // 质检方案ID
}

/** MES 质检方案-产品关联新增/修改 Request VO */
export interface MesQcTemplateItemSaveReqVO {
  id?: number // 编号
  templateId: number // 质检方案ID
  itemId: number // 产品物料ID（关联 mes_md_item）
  quantityCheck?: number // 最低检测数
  quantityUnqualified?: number // 最大不合格数
  criticalRate?: number // 最大致命缺陷率（%）
  majorRate?: number // 最大严重缺陷率（%）
  minorRate?: number // 最大轻微缺陷率（%）
  remark?: string // 备注
}

/** MES 质检方案-产品关联 Response VO */
export interface MesQcTemplateItemRespVO {
  id: number // 编号
  templateId: number // 质检方案ID
  itemId: number // 产品物料ID
  quantityCheck?: number // 最低检测数
  quantityUnqualified?: number // 最大不合格数
  criticalRate?: number // 最大致命缺陷率（%）
  majorRate?: number // 最大严重缺陷率（%）
  minorRate?: number // 最大轻微缺陷率（%）
  remark?: string // 备注
  createTime: Date // 创建时间
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
}

/** 查询质检方案-产品关联分页 */
export const getTemplateItemPage = async (params: MesQcTemplateItemPageReqVO) => {
  return await request.get<PageResult<MesQcTemplateItemRespVO[]>>({
    url: `/mes/qc/template/item/page`,
    params
  })
}

/** 查询质检方案-产品关联 */
export const getTemplateItem = async (id: number) => {
  return await request.get<MesQcTemplateItemRespVO>({ url: `/mes/qc/template/item/get?id=` + id })
}

/** 新增质检方案-产品关联 */
export const createTemplateItem = async (data: MesQcTemplateItemSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/template/item/create`, data })
}

/** 更新质检方案-产品关联 */
export const updateTemplateItem = async (data: MesQcTemplateItemSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/template/item/update`, data })
}

/** 删除质检方案-产品关联 */
export const deleteTemplateItem = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/template/item/delete?id=` + id })
}
