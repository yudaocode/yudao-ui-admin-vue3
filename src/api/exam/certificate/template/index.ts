import request from '@/config/axios'

/** 证书模板新增/修改 Request VO */
export interface ExamCertificateTemplateSaveReqVO {
  id?: number // 编号
  name: string // 模板名称
  organizationName: string // 发证机构
  backgroundKey: string // 底图标识，参见 ExamCertificateBackgroundEnum 枚举
  sealUrl?: string // 视觉印章地址；只用于装饰，不具备电子签章法律效力
  noPrefix: string // 证书编号前缀
  validDays: number // 有效天数；0 表示永久有效
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 证书模板 Response VO */
export interface ExamCertificateTemplateRespVO {
  id: number // 编号
  name: string // 模板名称
  organizationName?: string // 发证机构
  backgroundKey?: string // 底图标识，参见 ExamCertificateBackgroundEnum 枚举
  sealUrl?: string // 视觉印章地址
  noPrefix?: string // 证书编号前缀
  validDays?: number // 有效天数；0 表示永久有效
  status?: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 证书模板分页 Request VO */
export interface ExamCertificateTemplatePageReqVO extends PageParam {
  name?: string // 模板名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增证书模板 */
export const createCertificateTemplate = async (data: ExamCertificateTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/exam/certificate-template/create', data })
}

/** 更新证书模板 */
export const updateCertificateTemplate = async (data: ExamCertificateTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/certificate-template/update', data })
}

/** 更新证书模板的状态 */
export const updateCertificateTemplateStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/exam/certificate-template/update-status',
    data: { id, status }
  })
}

/** 删除证书模板 */
export const deleteCertificateTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/certificate-template/delete?id=' + id })
}

/** 查询证书模板 */
export const getCertificateTemplate = async (id: number) => {
  return await request.get<ExamCertificateTemplateRespVO | null>({
    url: '/exam/certificate-template/get?id=' + id
  })
}

/** 查询证书模板分页 */
export const getCertificateTemplatePage = async (params: ExamCertificateTemplatePageReqVO) => {
  return await request.get<PageResult<ExamCertificateTemplateRespVO>>({
    url: '/exam/certificate-template/page',
    params
  })
}

/** 查询证书模板精简列表 */
export const getSimpleCertificateTemplateList = async () => {
  return await request.get<ExamCertificateTemplateRespVO[]>({
    url: '/exam/certificate-template/simple-list'
  })
}

/** 预览证书 PDF */
export const previewCertificateTemplatePdf = async (data: ExamCertificateTemplateSaveReqVO) => {
  return await request.download<Blob>({
    url: '/exam/certificate-template/preview-pdf',
    method: 'POST',
    data
  })
}
