import request from '@/config/axios'

/** FMS 币别新增/修改 Request VO */
export interface FmsCurrencySaveReqVO {
  id?: number // 币别编号
  accountSetId: number // 账套编号
  code: string // 币别编码
  name: string // 币别名称
  exchangeRate: number // 汇率
}

/** FMS 币别 Response VO */
export interface FmsCurrencyRespVO {
  id: number // 币别编号
  accountSetId: number // 账套编号
  code: string // 币别编码
  name: string // 币别名称
  exchangeRate: number // 汇率
  standard: boolean // 是否本位币
  createTime: Date // 创建时间
}

/** 查询币别列表 */
export const getCurrencyList = async (accountSetId: number) => {
  return await request.get<FmsCurrencyRespVO[]>({
    url: '/fms/config/currency/list',
    params: { accountSetId }
  })
}

/** 查询币别精简列表 */
export const getSimpleCurrencyList = async (accountSetId: number) => {
  return await request.get<FmsCurrencyRespVO[]>({
    url: '/fms/config/currency/simple-list',
    params: { accountSetId }
  })
}

/** 新增币别 */
export const createCurrency = async (data: FmsCurrencySaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/currency/create', data })
}

/** 更新币别 */
export const updateCurrency = async (data: FmsCurrencySaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/currency/update', data })
}

/** 删除币别 */
export const deleteCurrency = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/currency/delete',
    params: { accountSetId, id }
  })
}
