import request from '@/config/axios'

/** 赋予用户角色 Request VO */
export interface PermissionAssignUserRoleReqVO {
  userId: number // 用户编号
  roleIds?: number[] // 角色编号列表
}

/** 赋予角色菜单 Request VO */
export interface PermissionAssignRoleMenuReqVO {
  roleId: number // 角色编号
  menuIds?: number[] // 菜单编号列表
}

/** 赋予角色数据权限 Request VO */
export interface PermissionAssignRoleDataScopeReqVO {
  roleId: number // 角色编号
  dataScope: number // 数据范围，参见 DataScopeEnum 枚举类
  dataScopeDeptIds?: number[] // 部门编号列表，只有范围类型为 DEPT_CUSTOM 时，该字段才需要
}

/** 查询角色拥有的菜单编号列表 */
export const getRoleMenuList = async (roleId: number) => {
  return await request.get<number[]>({
    url: '/system/permission/list-role-menus?roleId=' + roleId
  })
}

/** 赋予角色菜单 */
export const assignRoleMenu = async (data: PermissionAssignRoleMenuReqVO) => {
  return await request.post<boolean>({ url: '/system/permission/assign-role-menu', data })
}

/** 赋予角色数据权限 */
export const assignRoleDataScope = async (data: PermissionAssignRoleDataScopeReqVO) => {
  return await request.post<boolean>({ url: '/system/permission/assign-role-data-scope', data })
}

/** 查询用户拥有的角色编号列表 */
export const getUserRoleList = async (userId: number) => {
  return await request.get<number[]>({
    url: '/system/permission/list-user-roles?userId=' + userId
  })
}

/** 赋予用户角色 */
export const assignUserRole = async (data: PermissionAssignUserRoleReqVO) => {
  return await request.post<boolean>({ url: '/system/permission/assign-user-role', data })
}
