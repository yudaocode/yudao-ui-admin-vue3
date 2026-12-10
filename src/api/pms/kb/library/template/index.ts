import request from '@/config/axios'

/** 知识库模板文档 Request VO（模板新增/修改与响应共用） */
export interface PmsKnowledgeLibraryTemplateDocumentSaveReqVO {
  title: string // 文档标题
  content: string // 文档内容
}

/** 知识库模板 Response VO */
export interface PmsKnowledgeLibraryTemplateRespVO {
  id: number // 模板编号
  name: string // 模板名称
  description?: string // 模板简介
  coverUrl?: string // 模板封面地址
  status: number // 模板状态，参见 CommonStatusEnum 枚举
  sort: number // 显示顺序
  documents: PmsKnowledgeLibraryTemplateDocumentSaveReqVO[] // 模板文档列表
  createTime: number // 创建时间
}

/** 知识库模板新增/修改 Request VO */
export interface PmsKnowledgeLibraryTemplateSaveReqVO {
  id?: number // 模板编号
  name: string // 模板名称
  description?: string // 模板简介
  coverUrl?: string // 模板封面地址
  status: number // 模板状态，参见 CommonStatusEnum 枚举
  sort: number // 显示顺序
  documents: PmsKnowledgeLibraryTemplateDocumentSaveReqVO[] // 模板文档列表
}

/** 知识库模板分页 Request VO */
export interface PmsKnowledgeLibraryTemplatePageReqVO extends PageParam {
  name?: string // 模板名称，模糊匹配
  status?: number // 模板状态，参见 CommonStatusEnum 枚举
}

/** 查询知识库模板分页 */
export const getKnowledgeLibraryTemplatePage = async (
  params: PmsKnowledgeLibraryTemplatePageReqVO
) => {
  return await request.get<PageResult<PmsKnowledgeLibraryTemplateRespVO[]>>({
    url: '/pms/kb/library-template/page',
    params
  })
}

/** 查询知识库模板精简列表 */
export const getSimpleKnowledgeLibraryTemplateList = async () => {
  return await request.get<PmsKnowledgeLibraryTemplateRespVO[]>({
    url: '/pms/kb/library-template/simple-list'
  })
}

/** 查询知识库模板 */
export const getKnowledgeLibraryTemplate = async (id: number) => {
  return await request.get<PmsKnowledgeLibraryTemplateRespVO>({
    url: '/pms/kb/library-template/get',
    params: { id }
  })
}

/** 新增知识库模板 */
export const createKnowledgeLibraryTemplate = async (
  data: PmsKnowledgeLibraryTemplateSaveReqVO
) => {
  return await request.post<number>({ url: '/pms/kb/library-template/create', data })
}

/** 更新知识库模板 */
export const updateKnowledgeLibraryTemplate = async (
  data: PmsKnowledgeLibraryTemplateSaveReqVO
) => {
  return await request.put<boolean>({ url: '/pms/kb/library-template/update', data })
}

/** 删除知识库模板 */
export const deleteKnowledgeLibraryTemplate = async (id: number) => {
  return await request.delete<boolean>({
    url: '/pms/kb/library-template/delete',
    params: { id }
  })
}
