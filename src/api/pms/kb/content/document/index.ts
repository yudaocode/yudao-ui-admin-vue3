import request from '@/config/axios'

/** 文档点赞用户 Response VO */
export interface PmsKnowledgeDocumentLikeUserRespVO {
  id: number // 用户编号
  nickname?: string // 用户昵称
  avatar?: string // 用户头像
}

/** 知识库文档 Response VO */
export interface PmsKnowledgeDocumentRespVO {
  id: number // 文档编号
  libraryId: number // 知识库编号
  permissionId: number // 协作权限编号
  currentUserLevel?: number // 当前用户协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  downloadStatus?: boolean // 当前用户是否可下载
  libraryName?: string // 知识库名称
  folderId: number // 文件夹编号
  parentId: number // 父文档编号
  title: string // 文档标题
  contentSummary?: string // 正文摘要
  content?: string // 文档内容或文件地址
  previewUrl?: string // 文件预览地址（下载权限不足时仍可用于在线预览）
  type: number // 文档类型，参见 PmsKnowledgeDocumentTypeEnum 枚举
  fileType?: string // 文件类型
  fileSize?: number // 文件大小，单位：字节
  status: number // 文档状态，参见 PmsKnowledgeDocumentStatusEnum 枚举
  labelIds?: number[] // 标签编号列表
  creatorUserId?: number // 创建人用户编号
  creatorUserName?: string // 创建人姓名
  favoriteStatus?: boolean // 当前用户是否已关注
  likeStatus?: boolean // 当前用户是否已点赞
  likeUsers?: PmsKnowledgeDocumentLikeUserRespVO[] // 点赞用户列表
  createTime: number // 创建时间
  updateTime: number // 更新时间
}

/** 知识库文档新增 Request VO */
export interface PmsKnowledgeDocumentCreateReqVO {
  libraryId: number // 知识库编号
  folderId: number // 文件夹编号
  parentId: number // 父文档编号
  title: string // 文档标题
  type: number // 文档类型，参见 PmsKnowledgeDocumentTypeEnum 枚举
  content?: string // 文档内容或文件地址
  fileType?: string // 文件类型
  fileSize?: number // 文件大小，单位：字节
}

/** 知识库文档修改 Request VO */
export interface PmsKnowledgeDocumentUpdateReqVO {
  id: number // 文档编号
  title?: string // 文档标题
  content?: string // 文档内容或文件地址
  labelIds?: number[] // 标签编号列表；传空集合表示清空标签
  fileType?: string // 文件类型
  fileSize?: number // 文件大小，单位：字节
}

/** 知识库文档移动 Request VO */
export interface PmsKnowledgeDocumentMoveReqVO {
  id: number // 文档编号
  targetLibraryId: number // 目标知识库编号
  targetFolderId: number // 目标文件夹编号
  targetParentId: number // 目标父文档编号
}

/** 知识库文档全局搜索分页 Request VO */
export interface PmsKnowledgeDocumentSearchPageReqVO extends PageParam {
  keyword?: string // 搜索关键字
  libraryId?: number // 知识库编号
  creatorUserId?: number // 创建人用户编号
  updateTime?: string[] // 更新时间范围
}

/** 查询文档详情 */
export const getKnowledgeDocument = async (id: number, view = false) => {
  return await request.get<PmsKnowledgeDocumentRespVO>({
    url: '/pms/kb/document/get',
    params: { id, view }
  })
}

/** 新增文档 */
export const createKnowledgeDocument = async (data: PmsKnowledgeDocumentCreateReqVO) => {
  return await request.post<number>({ url: '/pms/kb/document/create', data })
}

/** 更新文档 */
export const updateKnowledgeDocument = async (data: PmsKnowledgeDocumentUpdateReqVO) => {
  return await request.put<boolean>({ url: '/pms/kb/document/update', data })
}

/** 将文档移入回收站 */
export const deleteKnowledgeDocument = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/kb/document/delete', params: { id } })
}

/** 移动文档 */
export const moveKnowledgeDocument = async (data: PmsKnowledgeDocumentMoveReqVO) => {
  return await request.put<boolean>({ url: '/pms/kb/document/move', data })
}

/** 查询文档搜索分页 */
export const getKnowledgeDocumentSearchPage = async (
  params: PmsKnowledgeDocumentSearchPageReqVO
) => {
  return await request.get<PageResult<PmsKnowledgeDocumentRespVO[]>>({
    url: '/pms/kb/document/search-page',
    params
  })
}
