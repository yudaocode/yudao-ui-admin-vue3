import request from '@/config/axios'

/** FMS 财务指标保存 Request VO */
export interface FmsFinanceIndicatorSaveReqVO {
  id?: number // 指标编号
  accountSetId: number // 账套编号
  name: string // 指标名称
  code: string // 指标编码
  type: number // 取数报表类型
  formula: string // 指标公式，支持 L1+L2 或科目公式 JSON
  sort: number // 展示顺序
  status: number // 状态
}

/** FMS 财务指标 Response VO */
export interface FmsFinanceIndicatorRespVO {
  id: number // 指标编号
  accountSetId: number // 账套编号
  name: string // 指标名称
  code: string // 指标编码
  type: number // 取数报表类型
  formula: string // 指标公式
  sort: number // 展示顺序
  status: number // 状态
  createTime?: Date // 创建时间
}

/** 查询财务指标详情 */
export const getFinanceIndicator = async (accountSetId: number, id: number) => {
  return await request.get<FmsFinanceIndicatorRespVO>({
    url: '/fms/config/finance-indicator/get',
    params: { accountSetId, id }
  })
}

/** 查询财务指标列表 */
export const getFinanceIndicatorList = async (accountSetId: number) => {
  return await request.get<FmsFinanceIndicatorRespVO[]>({
    url: '/fms/config/finance-indicator/list',
    params: { accountSetId }
  })
}

/** 新增财务指标 */
export const createFinanceIndicator = async (data: FmsFinanceIndicatorSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/finance-indicator/create', data })
}

/** 修改财务指标 */
export const updateFinanceIndicator = async (data: FmsFinanceIndicatorSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/finance-indicator/update', data })
}

/** 删除财务指标 */
export const deleteFinanceIndicator = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/finance-indicator/delete',
    params: { accountSetId, id }
  })
}
