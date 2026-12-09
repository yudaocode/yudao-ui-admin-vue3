import request from '@/config/axios'

/** 租户分页 Request VO */
export interface TenantPageReqVO extends PageParam {
  name?: string // 租户名
  contactName?: string // 联系人
  contactMobile?: string // 联系手机
  status?: number // 租户状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 租户创建/修改 Request VO */
export interface TenantSaveReqVO {
  id?: number // 租户编号
  name: string // 租户名
  contactName: string // 联系人
  contactMobile?: string // 联系手机
  status: number // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[] // 绑定域名数组
  packageId: number // 租户套餐编号
  expireTime: Date // 过期时间
  accountCount: number // 账号数量
  username?: string // 用户账号，仅新增时需要
  password?: string // 密码，仅新增时需要
}

/** 租户 Response VO */
export interface TenantRespVO {
  id: number // 租户编号
  name: string // 租户名
  contactName: string // 联系人
  contactMobile?: string // 联系手机
  status: number // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[] // 绑定域名数组
  packageId: number // 租户套餐编号
  expireTime: Date // 过期时间
  accountCount: number // 账号数量
  createTime: Date // 创建时间
}

/** 查询租户分页 */
export const getTenantPage = async (params: TenantPageReqVO) => {
  return await request.get<PageResult<TenantRespVO[]>>({ url: '/system/tenant/page', params })
}

/** 查询租户 */
export const getTenant = async (id: number) => {
  return await request.get<TenantRespVO>({ url: '/system/tenant/get?id=' + id })
}

/** 查询租户精简列表 */
export const getSimpleTenantList = async () => {
  return await request.get<Pick<TenantRespVO, 'id' | 'name'>[]>({
    url: '/system/tenant/simple-list'
  })
}

/** 新增租户 */
export const createTenant = async (data: TenantSaveReqVO) => {
  return await request.post<number>({ url: '/system/tenant/create', data })
}

/** 更新租户 */
export const updateTenant = async (data: TenantSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/tenant/update', data })
}

/** 删除租户 */
export const deleteTenant = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/tenant/delete?id=' + id })
}

/** 批量删除租户 */
export const deleteTenantList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/tenant/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出租户 Excel */
export const exportTenant = async (params: TenantPageReqVO) => {
  return await request.download<Blob>({ url: '/system/tenant/export-excel', params })
}
