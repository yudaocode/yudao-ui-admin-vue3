import request from '@/config/axios'

/** 知识库文件夹 Response VO */
export interface PmsKnowledgeFolderRespVO {
  id: number // 文件夹编号
  libraryId: number // 知识库编号
  permissionId: number // 协作权限编号
  currentUserLevel: number // 当前用户协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  parentId: number // 父文件夹编号
  title: string // 文件夹标题
  childFolderCount: number // 直属子文件夹数量
  documentCount: number // 直属文档数量
  status: number // 文件夹状态，参见 PmsKnowledgeDocumentStatusEnum 枚举
  favoriteStatus: boolean // 当前用户是否已关注
  createTime: number // 创建时间
  updateTime: number // 更新时间
}

/** 知识库文件夹新增/修改 Request VO */
export interface PmsKnowledgeFolderSaveReqVO {
  id?: number // 文件夹编号
  libraryId: number // 知识库编号
  parentId: number // 父文件夹编号
  title: string // 文件夹标题
}

/** 知识库文件夹移动 Request VO */
export interface PmsKnowledgeFolderMoveReqVO {
  id: number // 文件夹编号
  targetLibraryId: number // 目标知识库编号
  targetParentId: number // 目标父文件夹编号
}

/** 知识库文件夹树节点 Response VO */
export interface PmsKnowledgeTreeFolderNodeRespVO {
  id: number // 文件夹编号
  permissionId: number // 协作权限编号
  currentUserLevel: number // 当前用户协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  parentId: number // 父文件夹编号
  title: string // 文件夹标题
  children: PmsKnowledgeTreeFolderNodeRespVO[] // 子文件夹列表
  documents: PmsKnowledgeTreeDocumentNodeRespVO[] // 文件夹下的文档列表
}

/** 知识库文档树节点 Response VO */
export interface PmsKnowledgeTreeDocumentNodeRespVO {
  id: number // 文档编号
  permissionId: number // 协作权限编号
  currentUserLevel: number // 当前用户协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  parentId: number // 父文档编号
  title: string // 文档标题
  type: number // 文档类型，参见 PmsKnowledgeDocumentTypeEnum 枚举
  fileType?: string // 文件类型
  children: PmsKnowledgeTreeDocumentNodeRespVO[] // 子文档列表
}

/** 知识库目录树 Response VO */
export interface PmsKnowledgeTreeRespVO {
  libraryId: number // 知识库编号
  writeStatus: boolean // 当前用户是否可编辑
  manageStatus: boolean // 当前用户是否可管理目录结构
  folders: PmsKnowledgeTreeFolderNodeRespVO[] // 根文件夹列表
  documents: PmsKnowledgeTreeDocumentNodeRespVO[] // 根文档列表
}

/** 查询知识库目录树 */
export const getKnowledgeTree = async (libraryId: number) => {
  return await request.get<PmsKnowledgeTreeRespVO>({
    url: '/pms/kb/folder/tree',
    params: { libraryId }
  })
}

/** 查询文件夹详情 */
export const getKnowledgeFolder = async (id: number, view = false) => {
  return await request.get<PmsKnowledgeFolderRespVO>({
    url: '/pms/kb/folder/get',
    params: { id, view }
  })
}

/** 新增文件夹 */
export const createKnowledgeFolder = async (data: PmsKnowledgeFolderSaveReqVO) => {
  return await request.post<number>({ url: '/pms/kb/folder/create', data })
}

/** 更新文件夹 */
export const updateKnowledgeFolder = async (data: PmsKnowledgeFolderSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/kb/folder/update', data })
}

/** 将文件夹移入回收站 */
export const deleteKnowledgeFolder = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/kb/folder/delete', params: { id } })
}

/** 移动文件夹 */
export const moveKnowledgeFolder = async (data: PmsKnowledgeFolderMoveReqVO) => {
  return await request.put<boolean>({ url: '/pms/kb/folder/move', data })
}
