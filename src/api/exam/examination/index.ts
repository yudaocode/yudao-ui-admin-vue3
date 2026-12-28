import request from '@/config/axios'

/** 考试场次新增/修改 Request VO */
export interface ExamExaminationSaveReqVO {
  id?: number // 编号
  version?: number // 乐观锁版本号，修改时必填
  name: string // 考试名称
  categoryId?: number // 分类编号，0 表示未分类
  paperId: number // 试卷编号
  notice?: string // 考前须知
  startTime: Date // 开考时间
  endTime: Date // 截止时间
  durationMinutes: number // 单次作答限时，单位：分钟；0 表示不限
  lateLimitMinutes: number // 允许迟到时间，单位：分钟；0 表示不限
  minSubmitMinutes: number // 最短交卷时间，单位：分钟；0 表示不限
  passScore: number // 及格分数
  maxAttempts: number // 最多考试次数，0 表示不限
  scoreStrategy: number // 取分策略，参见 ExamScoreStrategyEnum 枚举
  scopeType: number // 参考范围，参见 ExamScopeTypeEnum 枚举
  scopeDeptIds?: number[] // 参考范围部门编号数组，包含下级部门
  scopeUserIds?: number[] // 参考范围用户编号数组
  passwordRequired: boolean // 是否需要考场口令
  accessPassword?: string // 考场口令；修改时为空表示不修改
  markerUserIds?: number[] // 阅卷人编号列表
  anonymousMark: boolean // 是否匿名阅卷
  antiCheatConfig: ExamAntiCheatConfig // 防作弊与乱序配置
  scoreVisibleType: number // 成绩公布策略，参见 ExamScoreVisibleTypeEnum 枚举
  standardAnswerVisibleType: number // 答案公布策略，参见 ExamStandardAnswerVisibleTypeEnum 枚举
  certificateTemplateId?: number // 证书模板编号，为空表示不颁证
}

/** 考试场次 Response VO */
export interface ExamExaminationRespVO {
  id: number // 编号
  version: number // 乐观锁版本号
  name: string // 考试名称
  categoryId?: number // 分类编号，0 表示未分类
  categoryName?: string // 分类名称
  paperId: number // 试卷编号
  paperName?: string // 试卷名称
  notice?: string // 考前须知
  startTime: Date // 开考时间
  endTime: Date // 截止时间
  durationMinutes: number // 单次作答限时，单位：分钟；0 表示不限
  lateLimitMinutes: number // 允许迟到时间，单位：分钟；0 表示不限
  minSubmitMinutes: number // 最短交卷时间，单位：分钟；0 表示不限
  fullScore: number // 满分
  passScore: number // 及格分数
  maxAttempts: number // 最多考试次数，0 表示不限
  scoreStrategy: number // 取分策略，参见 ExamScoreStrategyEnum 枚举
  scopeType: number // 参考范围，参见 ExamScopeTypeEnum 枚举
  scopeDeptIds?: number[] // 参考范围部门编号数组，包含下级部门
  scopeUserIds?: number[] // 参考范围用户编号数组
  passwordRequired: boolean // 是否需要考场口令
  markerUserIds?: number[] // 阅卷人编号列表
  anonymousMark: boolean // 是否匿名阅卷
  antiCheatConfig?: ExamAntiCheatConfig // 防作弊与乱序配置
  scoreVisibleType: number // 成绩公布策略，参见 ExamScoreVisibleTypeEnum 枚举
  scorePublishTime?: Date // 成绩公布时间
  standardAnswerVisibleType: number // 答案公布策略，参见 ExamStandardAnswerVisibleTypeEnum 枚举
  certificateTemplateId?: number // 证书模板编号
  certificateTemplateName?: string // 证书模板名称
  status: number // 状态，参见 ExamExaminationStatusEnum 枚举
  displayStatus: number // 展示状态，参见 ExamExaminationDisplayStatusEnum 枚举
  publishTime?: Date // 发布时间
  candidateCount?: number // 应考人数
  answeringCount?: number // 答题中的答卷数
  submittedCount?: number // 已交卷的答卷数
  markingCount?: number // 待阅卷的答卷数
  createTime: Date // 创建时间
}

/** 考试场次分页 Request VO */
export interface ExamExaminationPageReqVO extends PageParam {
  name?: string // 考试名称
  categoryId?: number // 分类编号，包含它的全部下级
  paperId?: number // 试卷编号
  displayStatus?: number // 展示状态，参见 ExamExaminationDisplayStatusEnum 枚举
  startTime?: string[] // 开考时间
}

/** 考试发布预览 Response VO */
export interface ExamExaminationScopePreviewRespVO {
  userCount: number // 将生成的考生人数
  depts: ExamExaminationScopePreviewDeptRespVO[] // 部门人数列表
  skippedUserNames: string[] // 被跳过的指定人员，已停用或已删除
  practiceBankNames: string[] // 试卷使用的、已开放刷题的题库名称，存在泄题风险
}

/** 考试防作弊与乱序配置 */
export interface ExamAntiCheatConfig {
  shuffleQuestion?: boolean // 是否打乱大题内的试题顺序
  shuffleOption?: boolean // 是否打乱选项顺序
  maxSwitchCount?: number // 最多切屏次数，超过后自动收卷；0 表示不限制
  singleSession?: boolean // 是否只允许一个设备作答
}

/** 部门人数 */
export interface ExamExaminationScopePreviewDeptRespVO {
  deptName?: string // 部门名称
  userCount: number // 人数
}

/** 新增考试 */
export const createExam = async (data: ExamExaminationSaveReqVO) => {
  return await request.post<number>({ url: '/exam/examination/create', data })
}

/** 更新考试 */
export const updateExam = async (data: ExamExaminationSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/examination/update', data })
}

/** 删除考试 */
export const deleteExam = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/examination/delete?id=' + id })
}

/** 发布考试 */
export const publishExam = async (id: number, version: number) => {
  return await request.put<boolean>({ url: '/exam/examination/publish', params: { id, version } })
}

/** 撤回考试 */
export const withdrawExam = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/withdraw?id=' + id })
}

/** 复制考试 */
export const copyExam = async (id: number) => {
  return await request.post<number>({ url: '/exam/examination/copy?id=' + id })
}

/** 归档考试 */
export const archiveExam = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/archive?id=' + id })
}

/** 公布成绩 */
export const publishExamScore = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/publish-score?id=' + id })
}

/** 查询考试 */
export const getExam = async (id: number) => {
  return await request.get<ExamExaminationRespVO>({ url: '/exam/examination/get?id=' + id })
}

/** 查询考试分页 */
export const getExamPage = async (params: ExamExaminationPageReqVO) => {
  return await request.get<PageResult<ExamExaminationRespVO>>({
    url: '/exam/examination/page',
    params
  })
}

/** 查询考试精简列表 */
export const getSimpleExamList = async () => {
  return await request.get<ExamExaminationRespVO[]>({ url: '/exam/examination/simple-list' })
}

/** 查询参考范围预览 */
export const getExamScopePreview = async (id: number) => {
  return await request.get<ExamExaminationScopePreviewRespVO>({
    url: '/exam/examination/get-scope-preview?id=' + id
  })
}
