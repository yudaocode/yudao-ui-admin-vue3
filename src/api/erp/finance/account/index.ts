import request from '@/config/axios'

/** ERP 结算账户分页 Request VO */
export interface ErpAccountPageReqVO extends PageParam {
  no?: string // 账户编码
  name?: string // 账户名称
  remark?: string // 备注
}

/** ERP 结算账户 Response VO */
export interface ErpAccountRespVO {
  id: number // 结算账户编号
  name: string // 账户名称
  no?: string // 账户编码
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
  defaultStatus?: boolean // 是否默认
  createTime: Date // 创建时间
}

/** ERP 结算账户新增/修改 Request VO */
export interface ErpAccountSaveReqVO {
  id?: number // 结算账户编号
  name: string // 账户名称
  no?: string // 账户编码
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
}

/** 查询结算账户分页 */
export const getAccountPage = async (params: ErpAccountPageReqVO) => {
  return await request.get<PageResult<ErpAccountRespVO>>({ url: `/erp/account/page`, params })
}

/** 查询结算账户精简列表 */
export const getSimpleAccountList = async (status?: number) => {
  return await request.get<ErpAccountRespVO[]>({
    url: `/erp/account/simple-list`,
    params: { status }
  })
}

/** 查询结算账户 */
export const getAccount = async (id: number) => {
  return await request.get<ErpAccountRespVO>({ url: `/erp/account/get?id=` + id })
}

/** 新增结算账户 */
export const createAccount = async (data: ErpAccountSaveReqVO) => {
  return await request.post<number>({ url: `/erp/account/create`, data })
}

/** 更新结算账户 */
export const updateAccount = async (data: ErpAccountSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/account/update`, data })
}

/** 更新结算账户默认状态 */
export const updateAccountDefaultStatus = async (id: number, defaultStatus: boolean) => {
  return await request.put<boolean>({
    url: `/erp/account/update-default-status`,
    params: {
      id,
      defaultStatus
    }
  })
}

/** 删除结算账户 */
export const deleteAccount = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/account/delete?id=` + id })
}

/** 导出结算账户 Excel */
export const exportAccount = async (params: ErpAccountPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/account/export-excel`, params })
}
