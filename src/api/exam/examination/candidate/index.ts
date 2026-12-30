import request from '@/config/axios'

/** 考试考生分页 Request VO */
export interface ExamCandidatePageReqVO extends PageParam {
  examinationId: number // 考试编号
  nickname?: string // 姓名
  deptId?: number // 部门编号，包含下级部门
  status?: number // 名单状态，参见 ExamCandidateStatusEnum 枚举
  passStatus?: number // 考核结果，参见 ExamPassStatusEnum 枚举
  attempted?: boolean // 是否已开考
}

/** 考试考生 Response VO */
export interface ExamCandidateRespVO {
  id: number // 编号
  userId: number // 用户编号
  nickname: string // 姓名
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  status: number // 名单状态，参见 ExamCandidateStatusEnum 枚举
  attemptCount: number // 已考次数
  totalAttempts?: number // 可考次数，包含个人加考次数；0 表示不限
  finalScore?: number // 最终成绩，未出分时为空
  passStatus: number // 考核结果，参见 ExamPassStatusEnum 枚举
  lastAnswerId?: number // 最近一次答卷编号
  lastAnswerStatus?: number // 最近一次答卷状态，参见 ExamAnswerStatusEnum 枚举
  lastAnswerScorePublished?: boolean // 最近一次答卷的成绩是否已公布，包含整场公布与单份公布
  switchCount?: number // 最近一次答卷的切屏次数
  extraMinutes: number // 个人加时，单位：分钟
  extraAttempts: number // 个人加考次数
  customEndTime?: Date // 个人截止时间
  adjustReason?: string // 调整原因
}

/** 考试考生追加 Request VO */
export interface ExamCandidateAddReqVO {
  examinationId: number // 考试编号
  userIds: number[] // 用户编号列表
}

/** 考试考生个人调整 Request VO */
export interface ExamCandidateAdjustReqVO {
  examinationId: number // 考试编号
  ids: number[] // 考生编号列表
  extraMinutes?: number // 个人加时，单位：分钟；是调整后的值，不是增量；为空表示不修改
  extraAttempts?: number // 个人加考次数；是调整后的值，不是增量；为空表示不修改
  updateCustomEndTime: boolean // 是否修改个人截止时间
  customEndTime?: Date // 个人截止时间，为空表示使用考试的截止时间
  reason: string // 调整原因
}

/** 考试考生导入 Response VO */
export interface ExamCandidateImportRespVO {
  createNames: string[] // 新增或恢复的考生列表
  skipNames: string[] // 跳过的考生列表，已在名单中或文件内重复
  failureNames: Record<string, string> // 导入失败的集合，key 为行号与账号或手机号，value 为失败原因
}

/** 查询考生分页 */
export const getCandidatePage = async (params: ExamCandidatePageReqVO) => {
  return await request.get<PageResult<ExamCandidateRespVO>>({ url: '/exam/candidate/page', params })
}

/** 导出考生成绩 Excel */
export const exportCandidate = async (params: ExamCandidatePageReqVO) => {
  return await request.download<Blob>({ url: '/exam/candidate/export-excel', params })
}

/** 追加考生 */
export const addCandidateList = async (data: ExamCandidateAddReqVO) => {
  return await request.post<number>({ url: '/exam/candidate/add', data })
}

/** 下载考生导入模板 */
export const importCandidateTemplate = async () => {
  return await request.download<Blob>({ url: '/exam/candidate/get-import-template' })
}

/** 导入考生 */
export const importCandidate = async (data: { file: File; examinationId: number }) => {
  return await request.post<ExamCandidateImportRespVO>({
    url: '/exam/candidate/import',
    data,
    headersType: 'multipart/form-data'
  })
}

/** 同步考生名单 */
export const syncCandidateList = async (examinationId: number) => {
  return await request.post<number>({ url: '/exam/candidate/sync?examinationId=' + examinationId })
}

/** 调整考生的时间与次数 */
export const adjustCandidateList = async (data: ExamCandidateAdjustReqVO) => {
  return await request.put<boolean>({ url: '/exam/candidate/adjust', data })
}

/** 移出考生 */
export const removeCandidate = async (id: number, reason: string) => {
  return await request.put<boolean>({ url: '/exam/candidate/remove', params: { id, reason } })
}

/** 解除违纪 */
export const cancelCandidateViolation = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/candidate/cancel-violation?id=' + id })
}
