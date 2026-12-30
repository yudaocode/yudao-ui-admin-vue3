import request from '@/config/axios'

/** 租户套餐分页 Request VO */
export interface TenantPackagePageReqVO extends PageParam {
  name?: string // 套餐名
  status?: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime?: string[] // 创建时间
}

/** 租户套餐创建/修改 Request VO */
export interface TenantPackageSaveReqVO {
  id?: number // 套餐编号
  name: string // 套餐名
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  menuIds: number[] // 关联的菜单编号
}

/** 租户套餐 Response VO */
export interface TenantPackageRespVO {
  id: number // 套餐编号
  name: string // 套餐名
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  menuIds: number[] // 关联的菜单编号
  createTime: Date // 创建时间
}

/** 租户套餐精简 Response VO */
export interface TenantPackageSimpleRespVO {
  id: number // 套餐编号
  name: string // 套餐名
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 查询租户套餐分页 */
export const getTenantPackagePage = async (params: TenantPackagePageReqVO) => {
  return await request.get<PageResult<TenantPackageRespVO>>({
    url: '/system/tenant-package/page',
    params
  })
}

/** 查询租户套餐 */
export const getTenantPackage = async (id: number) => {
  return await request.get<TenantPackageRespVO>({ url: '/system/tenant-package/get?id=' + id })
}

/** 新增租户套餐 */
export const createTenantPackage = async (data: TenantPackageSaveReqVO) => {
  return await request.post<number>({ url: '/system/tenant-package/create', data })
}

/** 更新租户套餐 */
export const updateTenantPackage = async (data: TenantPackageSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/tenant-package/update', data })
}

/** 删除租户套餐 */
export const deleteTenantPackage = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/tenant-package/delete?id=' + id })
}

/** 批量删除租户套餐 */
export const deleteTenantPackageList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/tenant-package/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 查询租户套餐精简列表 */
export const getSimpleTenantPackageList = async () => {
  return await request.get<TenantPackageSimpleRespVO[]>({
    url: '/system/tenant-package/simple-list'
  })
}
