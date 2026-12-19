import request from '@/config/axios'

/** FMS 常用摘要新增/修改 Request VO */
export interface FmsDigestSaveReqVO {
  id?: number // 常用摘要编号
  accountSetId: number // 账套编号
  content: string // 摘要内容
}

/** FMS 常用摘要 Response VO */
export interface FmsDigestRespVO {
  id: number // 常用摘要编号
  accountSetId: number // 账套编号
  content: string // 摘要内容
  createTime: Date // 创建时间
}

/** 查询常用摘要列表 */
export const getDigestList = async (accountSetId: number) => {
  return await request.get<FmsDigestRespVO[]>({
    url: '/fms/config/digest/list',
    params: { accountSetId }
  })
}

/** 查询常用摘要精简列表 */
export const getSimpleDigestList = async (accountSetId: number) => {
  return await request.get<FmsDigestRespVO[]>({
    url: '/fms/config/digest/simple-list',
    params: { accountSetId }
  })
}

/** 新增常用摘要 */
export const createDigest = async (data: FmsDigestSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/digest/create', data })
}

/** 更新常用摘要 */
export const updateDigest = async (data: FmsDigestSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/digest/update', data })
}

/** 删除常用摘要 */
export const deleteDigest = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/digest/delete',
    params: { accountSetId, id }
  })
}
