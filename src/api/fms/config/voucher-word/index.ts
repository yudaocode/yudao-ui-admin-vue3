import request from '@/config/axios'

/** FMS 凭证字新增/修改 Request VO */
export interface FmsVoucherWordSaveReqVO {
  id?: number // 凭证字编号
  accountSetId: number // 账套编号
  name: string // 凭证字
  printTitle?: string // 打印标题
  defaultStatus: boolean // 是否默认凭证字
}

/** FMS 凭证字 Response VO */
export interface FmsVoucherWordRespVO {
  id: number // 凭证字编号
  name: string // 凭证字
  printTitle?: string // 打印标题
  defaultStatus: boolean // 是否默认凭证字
  sort: number // 显示顺序
  accountSetId: number // 账套编号
  createTime: Date // 创建时间
}

/** 查询凭证字列表 */
export const getVoucherWordList = async (accountSetId: number) => {
  return await request.get<FmsVoucherWordRespVO[]>({
    url: '/fms/config/voucher-word/list',
    params: { accountSetId }
  })
}

/** 查询凭证字精简列表 */
export const getSimpleVoucherWordList = async (accountSetId: number) => {
  return await request.get<FmsVoucherWordRespVO[]>({
    url: '/fms/config/voucher-word/simple-list',
    params: { accountSetId }
  })
}

/** 新增凭证字 */
export const createVoucherWord = async (data: FmsVoucherWordSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/voucher-word/create', data })
}

/** 更新凭证字 */
export const updateVoucherWord = async (data: FmsVoucherWordSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/voucher-word/update', data })
}

/** 删除凭证字 */
export const deleteVoucherWord = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/voucher-word/delete',
    params: { accountSetId, id }
  })
}
