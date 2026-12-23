import request from '@/config/axios'

/** 数据权限 Response VO */
export interface CrmPermissionRespVO {
  id: number // 数据权限编号
  userId: number // 用户编号
  bizType: number // CRM 类型
  bizId: number // CRM 类型数据编号
  level: number // 权限级别
  nickname: string // 用户昵称
  deptName: string // 部门名称
  postNames: string[] // 岗位名称数组
  createTime: Date // 创建时间
}

/** 数据权限新增/修改 Request VO */
export interface CrmPermissionSaveReqVO {
  userId: number // 用户编号
  bizType: number // CRM 类型，参见 CrmBizTypeEnum 枚举
  bizId: number // CRM 类型数据编号
  level: number // 权限级别，参见 CrmPermissionLevelEnum 枚举
  toBizTypes?: number[] // 同时添加
}

/** 数据权限更新 Request VO */
export interface CrmPermissionUpdateReqVO {
  ids: number[] // 数据权限编号列表
  bizType: number // CRM 类型，参见 CrmBizTypeEnum 枚举
  bizId: number // CRM 类型数据编号
  level: number // 权限级别，参见 CrmPermissionLevelEnum 枚举
}

/** 查询数据权限列表（团队成员） */
export const getPermissionList = async (params: { bizType: number; bizId?: number }) => {
  return await request.get<CrmPermissionRespVO[]>({ url: `/crm/permission/list`, params })
}

/** 新增数据权限（添加团队成员） */
export const createPermission = async (data: CrmPermissionSaveReqVO) => {
  return await request.post<boolean>({ url: `/crm/permission/create`, data })
}

/** 更新数据权限（修改团队成员权限级别） */
export const updatePermission = async (data: CrmPermissionUpdateReqVO) => {
  return await request.put<boolean>({ url: `/crm/permission/update`, data })
}

/** 批量删除数据权限（移除团队成员） */
export const deletePermissionList = async (val: number[]) => {
  return await request.delete<boolean>({ url: '/crm/permission/delete-list?ids=' + val.join(',') })
}

/** 删除自己的数据权限（退出团队） */
export const deleteSelfPermission = async (id: number) => {
  return await request.delete<boolean>({ url: '/crm/permission/delete-self?id=' + id })
}
