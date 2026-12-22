import request from '@/config/axios'

/** 云盘文件 Response VO */
export interface OaFileNodeRespVO {
  id?: number // 节点编号
  parentId: number // 父目录编号
  type: number // 类型：0 目录、1 文件
  name: string // 名称
  url?: string // 临时文件地址，仅详情返回
  extension?: string // 扩展名
  category?: number // 分类
  size?: number // 大小，单位字节
  status?: number // 回收状态
  creator?: string // 创建人
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
  level?: number // 当前用户权限级别
  favorite?: boolean // 是否收藏
}

/** 云盘文件新增 Request VO */
export interface OaFileNodeSaveReqVO {
  parentId: number // 父目录编号
  type: number // 类型：0 目录、1 文件
  name: string // 名称
  url?: string // 上传文件地址，文件夹不传
  size?: number // 文件大小，单位字节，文件夹不传
}

/** 云盘空间 Response VO */
export interface OaFileStorageRespVO {
  usedSize: number // 已用容量，单位字节
  totalSize: number // 总容量，单位字节
  fileCount: number // 本人正常文件数量，不含目录和回收站
  sharedCount: number // 本人有效共享节点数量，按文件或目录去重
  receivedCount: number // 收到的共享入口数量，不重复统计子节点
}

/** 云盘文件分页 Request VO */
export interface OaFileNodePageReqVO extends PageParam {
  scope?: string // 列表范围：my、shared、favorite、recycle
  parentId?: number // 父目录编号，不传时查询范围内全部文件
  name?: string // 名称
  category?: number // 文件分类
  createTime?: string[] // 创建时间范围
}

/** 查询本人云盘概览 */
export const getFileStorage = () => {
  return request.get<OaFileStorageRespVO>({ url: '/oa/file-node/get-storage' })
}

/** 查询文件分页 */
export const getFileNodePage = (params: OaFileNodePageReqVO) => {
  return request.get<PageResult<OaFileNodeRespVO>>({ url: '/oa/file-node/page', params })
}

/** 查询本人可用目录 */
export const getFileDirectoryList = () => {
  return request.get<OaFileNodeRespVO[]>({ url: '/oa/file-node/directory-list' })
}

/** 新增文件或目录 */
export const createFileNode = (data: OaFileNodeSaveReqVO) => {
  return request.post<number>({ url: '/oa/file-node/create', data })
}

/** 重命名节点 */
export const updateFileNodeName = (id: number, name: string) => {
  return request.put<boolean>({ url: '/oa/file-node/update-name', data: { id, name } })
}

/** 复制文件或整目录 */
export const copyFileNode = (id: number, parentId: number) => {
  return request.post<number>({ url: '/oa/file-node/copy', data: { id, parentId } })
}

/** 移动节点 */
export const updateFileNodeParent = (id: number, parentId: number) => {
  return request.put<boolean>({ url: '/oa/file-node/update-parent', data: { id, parentId } })
}

/** 移入回收站 */
export const recycleFileNode = (id: number) => {
  return request.put<boolean>({ url: '/oa/file-node/recycle', params: { id } })
}

/** 恢复节点 */
export const restoreFileNode = (id: number) => {
  return request.put<boolean>({ url: '/oa/file-node/restore', params: { id } })
}

/** 彻底删除业务节点 */
export const deleteFileNode = (id: number) => {
  return request.delete<boolean>({ url: '/oa/file-node/delete', params: { id } })
}

/** 查询文件详情 */
export const getFileNode = (id: number) => {
  return request.get<OaFileNodeRespVO>({ url: '/oa/file-node/get', params: { id } })
}
