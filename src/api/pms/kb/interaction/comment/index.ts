import request from '@/config/axios'

/** 知识库文档评论 Response VO */
export interface PmsKnowledgeDocumentCommentRespVO {
  id: number // 评论编号
  documentId: number // 文档编号
  userId: number // 评论人用户编号
  userName?: string // 评论人昵称
  mainId: number // 主评论编号
  replyUserId?: number // 回复对象用户编号
  replyUserName?: string // 回复对象昵称
  content: string // 评论内容
  createTime: number // 创建时间
  children: PmsKnowledgeDocumentCommentRespVO[] // 回复列表
}

/** 知识库文档评论保存 Request VO */
export interface PmsKnowledgeDocumentCommentSaveReqVO {
  documentId: number // 文档编号
  mainId?: number // 主评论编号
  replyUserId?: number // 回复对象用户编号
  content: string // 评论内容
}

/** 查询知识库文档评论列表 */
export const getKnowledgeDocumentCommentList = async (documentId: number) => {
  return await request.get<PmsKnowledgeDocumentCommentRespVO[]>({
    url: '/pms/kb/document-comment/list',
    params: { documentId }
  })
}

/** 新增知识库文档评论 */
export const createKnowledgeDocumentComment = async (
  data: PmsKnowledgeDocumentCommentSaveReqVO
) => {
  return await request.post<number>({ url: '/pms/kb/document-comment/create', data })
}

/** 删除知识库文档评论 */
export const deleteKnowledgeDocumentComment = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/kb/document-comment/delete', params: { id } })
}
