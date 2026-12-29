import request from '@/config/axios'

/** LMS 证书模板保存 Request VO */
export interface LmsCertificateTemplateSaveReqVO {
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
export interface LmsCertificateTemplateRespVO {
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
  createTime: Date // 创建时间
}

/** LMS 证书模板列表 Request VO */
export interface LmsCertificateTemplateListReqVO {
  name?: string // 模板名称，模糊匹配
}

/** 查询证书模板列表 */
export const getCertificateTemplateList = async (params: LmsCertificateTemplateListReqVO) => {
  return await request.get<LmsCertificateTemplateRespVO[]>({
    url: '/lms/certificate-template/list',
    params
  })
}

/** 查询证书模板精简列表 */
export const getSimpleCertificateTemplateList = async () => {
  return await request.get<LmsCertificateTemplateRespVO[]>({
    url: '/lms/certificate-template/simple-list'
  })
}

/** 查询证书模板 */
export const getCertificateTemplate = async (id: number) => {
  return await request.get<LmsCertificateTemplateRespVO | null>({
    url: '/lms/certificate-template/get?id=' + id
  })
}

/** 新增证书模板 */
export const createCertificateTemplate = async (data: LmsCertificateTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/lms/certificate-template/create', data })
}

/** 更新证书模板 */
export const updateCertificateTemplate = async (data: LmsCertificateTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/certificate-template/update', data })
}

/** 删除证书模板 */
export const deleteCertificateTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/certificate-template/delete?id=' + id })
}
