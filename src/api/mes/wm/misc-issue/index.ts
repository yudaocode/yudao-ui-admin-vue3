import request from '@/config/axios'

/** MES 杂项出库单分页 Request VO */
export interface MesWmMiscIssuePageReqVO extends PageParam {
  code?: string // 出库单编号
  name?: string // 出库单名称
  type?: number // 杂项类型
  sourceDocCode?: string // 来源单据编号
  sourceDocType?: string // 来源单据类型
  status?: number // 状态
  issueDate?: string[] // 出库日期范围
}

/** MES 杂项出库单新增/修改 Request VO */
export interface MesWmMiscIssueSaveReqVO {
  id?: number // 编号
  code: string // 出库单编号
  name: string // 出库单名称
  type: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据ID
  sourceDocCode?: string // 来源单据编号
  issueDate: string // 出库日期
  remark?: string // 备注
}

/** MES 杂项出库单 Response VO */
export interface MesWmMiscIssueRespVO {
  id: number // 编号
  code: string // 出库单编号
  name: string // 出库单名称
  type: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据ID
  sourceDocCode?: string // 来源单据编号
  issueDate: string // 出库日期
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询杂项出库单分页 */
export const getMiscIssuePage = async (params: MesWmMiscIssuePageReqVO) => {
  return await request.get<PageResult<MesWmMiscIssueRespVO[]>>({
    url: '/mes/wm/misc-issue/page',
    params
  })
}

/** 查询杂项出库单 */
export const getMiscIssue = async (id: number) => {
  return await request.get<MesWmMiscIssueRespVO>({ url: '/mes/wm/misc-issue/get?id=' + id })
}

/** 新增杂项出库单 */
export const createMiscIssue = async (data: MesWmMiscIssueSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/misc-issue/create', data })
}

/** 更新杂项出库单 */
export const updateMiscIssue = async (data: MesWmMiscIssueSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-issue/update', data })
}

/** 删除杂项出库单 */
export const deleteMiscIssue = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/misc-issue/delete?id=' + id })
}

/** 提交杂项出库单 */
export const submitMiscIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-issue/submit?id=' + id })
}

/** 执行出库 */
export const finishMiscIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-issue/finish?id=' + id })
}

/** 取消杂项出库单 */
export const cancelMiscIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-issue/cancel?id=' + id })
}

/** 导出杂项出库单 Excel */
export const exportMiscIssue = async (params: MesWmMiscIssuePageReqVO) => {
  return await request.download({ url: '/mes/wm/misc-issue/export-excel', params })
}

/** 校验杂项出库单数量 */
export const checkMiscIssueQuantity = async (id: number) => {
  return await request.get({ url: '/mes/wm/misc-issue/check-quantity?id=' + id })
}
