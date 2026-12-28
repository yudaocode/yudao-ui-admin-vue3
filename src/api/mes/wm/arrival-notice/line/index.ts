import request from '@/config/axios'

/** MES 到货通知单行分页 Request VO */
export interface MesWmArrivalNoticeLinePageReqVO extends PageParam {
  noticeId?: number // 到货通知单编号
}

/** MES 到货通知单行新增/修改 Request VO */
export interface MesWmArrivalNoticeLineSaveReqVO {
  id?: number // 编号
  noticeId: number // 到货通知单编号
  itemId: number // 物料编号
  arrivalQuantity: number // 到货数量
  iqcCheckFlag: boolean // 是否需要来料检验
  remark?: string // 备注
}

/** MES 到货通知单行 Response VO */
export interface MesWmArrivalNoticeLineRespVO {
  id: number // 编号
  noticeId: number // 到货通知单编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  arrivalQuantity: number // 到货数量
  qualifiedQuantity?: number // 合格数量
  iqcCheckFlag: boolean // 是否需要来料检验
  iqcId?: number // 来料检验单编号
  iqcCode?: string // 来料检验单编码
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询到货通知单行分页 */
export const getArrivalNoticeLinePage = async (params: MesWmArrivalNoticeLinePageReqVO) => {
  return await request.get<PageResult<MesWmArrivalNoticeLineRespVO>>({
    url: '/mes/wm/arrival-notice-line/page',
    params
  })
}

/** 查询到货通知单行 */
export const getArrivalNoticeLine = async (id: number) => {
  return await request.get<MesWmArrivalNoticeLineRespVO | null>({
    url: '/mes/wm/arrival-notice-line/get?id=' + id
  })
}

/** 新增到货通知单行 */
export const createArrivalNoticeLine = async (data: MesWmArrivalNoticeLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/arrival-notice-line/create', data })
}

/** 更新到货通知单行 */
export const updateArrivalNoticeLine = async (data: MesWmArrivalNoticeLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/arrival-notice-line/update', data })
}

/** 删除到货通知单行 */
export const deleteArrivalNoticeLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/arrival-notice-line/delete?id=' + id })
}
