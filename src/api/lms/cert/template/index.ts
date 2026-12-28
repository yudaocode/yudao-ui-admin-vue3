import request from '@/config/axios'

/** LMS 证书模板保存 Request VO */
export interface LmsCertTemplateSaveReqVO {
  id?: number // 模板编号，修改时必填
  name: string // 模板名称
  title: string // 证书主标题
  content: string // 正文文案，支持 {userName}、{courseName}、{issueDate} 占位符
  issuerName: string // 颁发机构名称
  backgroundUrl?: string // 底图地址，为空时使用默认版式
  logoUrl?: string // Logo 地址
  sealUrl?: string // 公章地址
  signatureUrl?: string // 签名地址
  signerName?: string // 签发人姓名及职务
}

/** LMS 证书模板 Response VO */
export interface LmsCertTemplateRespVO {
  id: number // 模板编号
  name: string // 模板名称
  title: string // 证书主标题
  content: string // 正文文案
  issuerName: string // 颁发机构名称
  backgroundUrl?: string // 底图地址
  logoUrl?: string // Logo 地址
  sealUrl?: string // 公章地址
  signatureUrl?: string // 签名地址
  signerName?: string // 签发人姓名及职务
  createTime: number // 创建时间
}

/** 查询证书模板列表 */
export const getCertTemplateList = async (name?: string) => {
  return await request.get<LmsCertTemplateRespVO[]>({
    url: '/lms/cert-template/list',
    params: { name }
  })
}

/** 查询证书模板 */
export const getCertTemplate = async (id: number) => {
  return await request.get<LmsCertTemplateRespVO>({ url: '/lms/cert-template/get?id=' + id })
}

/** 新增证书模板 */
export const createCertTemplate = async (data: LmsCertTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/lms/cert-template/create', data })
}

/** 更新证书模板 */
export const updateCertTemplate = async (data: LmsCertTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/cert-template/update', data })
}

/** 删除证书模板 */
export const deleteCertTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/cert-template/delete?id=' + id })
}

/** 预览证书模板 PDF */
export const previewCertTemplate = async (data: LmsCertTemplateSaveReqVO) => {
  return await request.post<Blob>({ url: '/lms/cert-template/preview', data, responseType: 'blob' })
}
