import request from '@/config/axios'

/** 证书分页 Request VO */
export interface ExamCertificatePageReqVO extends PageParam {
  certificateNo?: string // 证书编号
  userName?: string // 持证人姓名
  deptId?: number // 部门编号，包含下级部门
  examinationId?: number // 考试编号
  status?: number // 状态，参见 ExamCertificateStatusEnum 枚举
  issueTime?: string[] // 颁发时间
  expireTime?: string[] // 到期时间
}

/** 证书 Response VO */
export interface ExamCertificateRespVO {
  id: number // 编号
  certificateNo: string // 证书编号
  userName: string // 持证人姓名
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  examinationId: number // 考试编号
  examName: string // 考试名称
  answerId: number // 答卷编号
  finalScore: number // 成绩
  templateSnapshot: ExamCertificateTemplateSnapshot // 颁发时冻结的模板快照
  issueType: number // 颁发方式，参见 ExamCertificateIssueTypeEnum 枚举
  issueTime: Date // 颁发时间
  expireTime?: Date // 到期时间；为空表示永久有效
  status: number // 状态，参见 ExamCertificateStatusEnum 枚举
  revokeReason?: string // 最近一次吊销原因
  revokeTime?: Date // 最近一次吊销时间
}

/** 已及格、未持证的考生分页 Request VO */
export interface ExamCertificatePendingUserPageReqVO extends PageParam {
  examinationId: number // 考试编号
  nickname?: string // 姓名
}

/** 已及格、未持证的考生 Response VO */
export interface ExamCertificatePendingUserRespVO {
  userId: number // 用户编号
  nickname: string // 姓名
  deptName?: string // 部门名称
  finalScore: number // 成绩
}

/** 手动颁发证书 Request VO */
export interface ExamCertificateIssueReqVO {
  examinationId: number // 考试编号
  userIds: number[] // 用户编号列表
}

/** 手动颁发证书 Response VO */
export interface ExamCertificateIssueRespVO {
  successCount: number // 颁发数量
  skipCount: number // 已持证而跳过的数量
  failures: string[] // 失败原因列表
}

/** 吊销证书 Request VO */
export interface ExamCertificateRevokeReqVO {
  id: number // 编号
  reason: string // 吊销原因
}

/** 颁证时冻结的证书模板快照 */
export interface ExamCertificateTemplateSnapshot {
  name?: string // 模板名称
  organizationName?: string // 发证机构
  backgroundKey?: string // 底图标识
  sealUrl?: string // 视觉印章地址
  validDays?: number // 有效天数，0 表示永久
}

/** 查询证书分页 */
export const getCertificatePage = async (params: ExamCertificatePageReqVO) => {
  return await request.get<PageResult<ExamCertificateRespVO>>({
    url: '/exam/certificate/page',
    params
  })
}

/** 导出证书 Excel */
export const exportCertificateExcel = async (params: ExamCertificatePageReqVO) => {
  return await request.download<Blob>({ url: '/exam/certificate/export-excel', params })
}

/** 核验证书 */
export const getCertificateByCertificateNo = async (certificateNo: string) => {
  return await request.get<ExamCertificateRespVO | null>({
    url: '/exam/certificate/get-by-certificate-no',
    params: { certificateNo }
  })
}

/** 查询已及格、未持证的考生分页 */
export const getPendingUserPage = async (params: ExamCertificatePendingUserPageReqVO) => {
  return await request.get<PageResult<ExamCertificatePendingUserRespVO>>({
    url: '/exam/certificate/pending-user-page',
    params
  })
}

/** 手动颁发证书 */
export const issueCertificateList = async (data: ExamCertificateIssueReqVO) => {
  return await request.post<ExamCertificateIssueRespVO>({ url: '/exam/certificate/issue', data })
}

/** 吊销证书 */
export const revokeCertificate = async (data: ExamCertificateRevokeReqVO) => {
  return await request.put<boolean>({ url: '/exam/certificate/revoke', data })
}

/** 补发证书 */
export const reissueCertificate = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/certificate/reissue?id=' + id })
}

/** 下载证书 PDF */
export const downloadCertificatePdf = async (id: number) => {
  return await request.download<Blob>({ url: '/exam/certificate/download-pdf?id=' + id })
}

/** 打包下载证书 PDF */
export const downloadCertificateZip = async (examinationId: number, deptId?: number) => {
  return await request.download<Blob>({
    url: '/exam/certificate/download-zip',
    params: { examinationId, deptId },
    timeout: 300000
  })
}
