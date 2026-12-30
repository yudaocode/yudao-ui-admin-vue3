import request from '@/config/axios'

/** LMS 证书分页 Request VO */
export interface LmsCertificatePageReqVO extends PageParam {
  userName?: string // 持证人姓名，模糊匹配
  courseId?: number // 课程编号
  planId?: number // 计划编号
  status?: number // 证书状态，参见 LmsCertificateStatusEnum 枚举，临期表示 30 天内到期
  issueTime?: string[] // 发证时间
}

/** LMS 证书 Response VO */
export interface LmsCertificateRespVO {
  id: number // 证书编号
  sourceType: number // 来源类型，参见 LmsCertificateSourceTypeEnum 枚举
  sourceId: number // 来源编号
  userId: number // 持证用户编号
  userName?: string // 持证人姓名，用户不存在时为空
  deptId?: number // 发证时部门编号
  deptName?: string // 部门名称
  courseId?: number // 课程编号
  courseTitle?: string // 课程标题
  planId?: number // 计划编号
  planTitle?: string // 计划标题
  templateSnapshot: {
    title: string // 证书主标题
    content: string // 正文文案，支持 {userName}、{courseName}、{issueDate} 占位符
    issuerName: string // 颁发机构名称
    backgroundUrl?: string // 底图地址，为空时使用默认版式
    logoUrl?: string // Logo 地址
    sealUrl?: string // 公章地址
    signatureUrl?: string // 签名地址
    signerName?: string // 签发人姓名及职务
  } // 发证时的模板快照
  verifyCode: string // 验真码
  issueTime: Date // 发证时间
  expireTime?: Date // 到期时间，为空表示永久有效
  revoked: boolean // 是否已撤销
  revokeTime?: Date // 撤销时间
  revokeReason?: string // 撤销原因
  status: number // 证书状态，参见 LmsCertificateStatusEnum 枚举
}

/** LMS 证书补发 Request VO */
export interface LmsCertificateIssueReqVO {
  sourceType: number // 来源类型，参见 LmsCertificateSourceTypeEnum 枚举
  sourceId: number // 来源编号：课程证书为选课编号，计划证书为计划学员编号
}

/** LMS 计划批量发证 Response VO */
export interface LmsCertificateBatchIssueRespVO {
  totalCount: number // 结业学员总数
  successCount: number // 本次新颁发成功数
  skipCount: number // 已颁发跳过数
  failureCount: number // 颁发失败数
  failureReasons?: string[] // 失败明细
}

/** LMS 证书撤销 Request VO */
export interface LmsCertificateRevokeReqVO {
  id: number // 证书编号
  reason: string // 撤销原因
}

/** LMS 证书验真 Response VO */
export interface LmsCertificateVerifyRespVO {
  status: number // 证书状态，参见 LmsCertificateStatusEnum 枚举
  userName: string // 脱敏后的持证人姓名
  certificateTitle: string // 证书主标题
  sourceTitle: string // 课程或计划标题
  issuerName: string // 颁发机构名称
  issueTime: Date // 发证时间
  expireTime?: Date // 到期时间，为空表示永久有效
}

/** 查询证书分页 */
export const getCertificatePage = async (params: LmsCertificatePageReqVO) => {
  return await request.get<PageResult<LmsCertificateRespVO>>({
    url: '/lms/certificate/page',
    params
  })
}

/** 补发证书 */
export const issueCertificate = async (data: LmsCertificateIssueReqVO) => {
  return await request.post<number>({ url: '/lms/certificate/issue', data })
}

/** 为计划下全部已结业且未发证的学员批量颁发结业证书 */
export const batchIssuePlanCertificates = async (planId: number) => {
  return await request.post<LmsCertificateBatchIssueRespVO>({
    url: '/lms/certificate/batch-issue-plan',
    params: { planId }
  })
}

/** 撤销证书 */
export const revokeCertificate = async (data: LmsCertificateRevokeReqVO) => {
  return await request.put<boolean>({ url: '/lms/certificate/revoke', data })
}

/** 恢复证书 */
export const restoreCertificate = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/certificate/restore?id=' + id })
}

/** 证书验真 */
export const verifyCertificate = async (verifyCode: string) => {
  return await request.get<LmsCertificateVerifyRespVO>({
    url: '/lms/certificate/verify',
    params: { verifyCode },
    headers: { isToken: false }
  })
}
