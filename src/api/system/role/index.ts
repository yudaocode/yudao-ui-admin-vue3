import request from '@/config/axios'

/** 角色分页 Request VO */
export interface RolePageReqVO extends PageParam {
  name?: string // 角色名称，模糊匹配
  code?: string // 角色标识，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 角色创建/更新 Request VO */
export interface RoleSaveReqVO {
  id?: number // 角色编号
  name: string // 角色名称
  code: string // 角色标志
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 角色信息 Response VO */
export interface RoleRespVO {
  id: number // 角色编号
  name: string // 角色名称
  code: string // 角色标志
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举类
  type: number // 角色类型，参见 RoleTypeEnum 枚举类
  remark?: string // 备注
  dataScope: number // 数据范围，参见 DataScopeEnum 枚举类
  dataScopeDeptIds?: number[] // 数据范围(指定部门数组)
  createTime: Date // 创建时间
}

/** 查询角色分页 */
export const getRolePage = async (params: RolePageReqVO) => {
  return await request.get<PageResult<RoleRespVO[]>>({ url: '/system/role/page', params })
}

/** 查询角色精简列表 */
export const getSimpleRoleList = async () => {
  return await request.get<RoleRespVO[]>({ url: '/system/role/simple-list' })
}

/** 查询角色 */
export const getRole = async (id: number) => {
  return await request.get<RoleRespVO>({ url: '/system/role/get?id=' + id })
}

/** 新增角色 */
export const createRole = async (data: RoleSaveReqVO) => {
  return await request.post<number>({ url: '/system/role/create', data })
}

/** 更新角色 */
export const updateRole = async (data: RoleSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/role/update', data })
}

/** 删除角色 */
export const deleteRole = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/role/delete?id=' + id })
}

/** 批量删除角色 */
export const deleteRoleList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/role/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出角色 Excel */
export const exportRole = async (params: RolePageReqVO) => {
  return await request.download<Blob>({ url: '/system/role/export-excel', params })
}
