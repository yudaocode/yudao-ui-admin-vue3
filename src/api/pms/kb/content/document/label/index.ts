import request from '@/config/axios'
import type { PmsKnowledgeDocumentRespVO } from '..'

/** 知识库文档标签 Response VO */
export interface PmsKnowledgeDocumentLabelRespVO {
  id: number // 文档标签编号
  name: string // 标签名称
  color: string // 标签颜色
  createTime: number // 创建时间
}

/** 知识库文档标签新增/修改 Request VO */
export interface PmsKnowledgeDocumentLabelSaveReqVO {
  id?: number // 文档标签编号
  name: string // 标签名称
  color: string // 标签颜色
}

/** 按标签查询文档分页 Request VO */
export interface PmsKnowledgeDocumentLabelPageReqVO extends PageParam {
  labelId: number // 文档标签编号
}

/** 查询文档标签详情 */
export const getKnowledgeDocumentLabel = async (id: number) => {
  return await request.get<PmsKnowledgeDocumentLabelRespVO>({
    url: '/pms/kb/document-label/get',
    params: { id }
  })
}

/** 查询文档标签列表 */
export const getKnowledgeDocumentLabelList = async () => {
  return await request.get<PmsKnowledgeDocumentLabelRespVO[]>({
    url: '/pms/kb/document-label/list'
  })
}

/** 新增文档标签 */
export const createKnowledgeDocumentLabel = async (data: PmsKnowledgeDocumentLabelSaveReqVO) => {
  return await request.post<number>({ url: '/pms/kb/document-label/create', data })
}

/** 修改文档标签 */
export const updateKnowledgeDocumentLabel = async (data: PmsKnowledgeDocumentLabelSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/kb/document-label/update', data })
}

/** 删除文档标签 */
export const deleteKnowledgeDocumentLabel = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/kb/document-label/delete', params: { id } })
}

/** 查询标签下的文档分页 */
export const getKnowledgeDocumentPageByLabel = async (
  params: PmsKnowledgeDocumentLabelPageReqVO
) => {
  return await request.get<PageResult<PmsKnowledgeDocumentRespVO[]>>({
    url: '/pms/kb/document-label/document-page',
    params
  })
}
