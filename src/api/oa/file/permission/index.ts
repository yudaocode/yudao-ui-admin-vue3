import request from '@/config/axios'

/** 云盘共享权限 Response VO */
export interface OaFilePermissionRespVO {
  id?: number // 编号
  nodeId: number // 文件节点
  subjectType: number // 主体类型
  subjectId?: number // 主体编号
  level: number // 权限级别
  inherit: boolean // 是否继承
  expireTime?: Date | string // 到期时间
}

/** 云盘共享权限 Request VO */
export interface OaFilePermissionSaveReqVO {
  nodeId: number // 节点编号
  subjectType: number // 共享主体，参见 OaFileSubjectTypeEnum 枚举
  subjectId?: number // 主体编号
  level: number // 权限级别
  inherit: boolean // 是否继承
  expireTime?: Date | string // 到期时间
}

/** 查询文件共享权限列表 */
export const getFilePermissionList = (nodeId: number) => {
  return request.get<OaFilePermissionRespVO[]>({
    url: '/oa/file-permission/list',
    params: { nodeId }
  })
}

/** 保存共享权限 */
export const saveFilePermission = (data: OaFilePermissionSaveReqVO) => {
  return request.post<number>({ url: '/oa/file-permission/save', data })
}

/** 取消共享权限 */
export const deleteFilePermission = (id: number) => {
  return request.delete<boolean>({ url: '/oa/file-permission/delete', params: { id } })
}
