import request from '@/config/axios'

/** 点赞文档 */
export const createKnowledgeDocumentLike = async (documentId: number) => {
  return await request.post<boolean>({
    url: '/pms/kb/document-like/create',
    params: { documentId }
  })
}

/** 取消点赞文档 */
export const deleteKnowledgeDocumentLike = async (documentId: number) => {
  return await request.delete<boolean>({
    url: '/pms/kb/document-like/delete',
    params: { documentId }
  })
}
