import request from '@/config/axios'

/** 考试场次新增/修改 Request VO */
export interface ExamExaminationSaveReqVO {
  id?: number // 编号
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
  markStartTime?: Date // 阅卷开始时间；为空表示不限制
  markEndTime?: Date // 阅卷截止时间；为空表示不限制
  antiCheatConfig: ExamAntiCheatConfig // 防作弊与乱序配置
  scoreVisibleType: number // 成绩公布策略，参见 ExamScoreVisibleTypeEnum 枚举
  standardAnswerVisibleType: number // 答案公布策略，参见 ExamStandardAnswerVisibleTypeEnum 枚举
  rankVisible?: boolean // 是否公布成绩排名
  certificateTemplateId?: number // 证书模板编号，为空表示不颁证
}

/** 考试场次 Response VO */
export interface ExamExaminationRespVO {
  id: number // 编号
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
  scopeDeptIds: number[] // 参考范围部门编号数组，包含下级部门
  scopeUserIds: number[] // 参考范围用户编号数组
  passwordRequired: boolean // 是否需要考场口令
  markerUserIds: number[] // 阅卷人编号列表
  anonymousMark: boolean // 是否匿名阅卷
  antiCheatConfig: ExamAntiCheatConfig // 防作弊与乱序配置
  scoreVisibleType: number // 成绩公布策略，参见 ExamScoreVisibleTypeEnum 枚举
  scorePublishTime?: Date // 成绩公布时间
  standardAnswerVisibleType: number // 答案公布策略，参见 ExamStandardAnswerVisibleTypeEnum 枚举
  rankVisible?: boolean // 是否公布成绩排名
  certificateTemplateId?: number // 证书模板编号
  certificateTemplateName?: string // 证书模板名称
  status: number // 状态，参见 ExamExaminationStatusEnum 枚举
  displayStatus: number // 展示状态，参见 ExamExaminationDisplayStatusEnum 枚举
  publishTime?: Date // 发布时间
  paused: boolean // 是否已暂停
  pauseTime?: Date // 最近一次暂停时间
  markStartTime?: Date // 阅卷开始时间；为空表示不限制
  markEndTime?: Date // 阅卷截止时间；为空表示不限制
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

/** 考前体检 Response VO */
export interface ExamPrePublishCheckRespVO {
  passable: boolean // 是否可以发布；没有阻断级的检查项时为 true
  items: {
    code: number // 标识，参见 ExamPrePublishCheckItemEnum 枚举
    name: string // 名称
    level: number // 级别，参见 ExamPrePublishCheckLevelEnum 枚举
    message: string // 说明
  }[] // 检查项列表
}

/** 考试防作弊与乱序配置 */
export interface ExamAntiCheatConfig {
  shuffleQuestion?: boolean // 是否打乱大题内的试题顺序
  shuffleOption?: boolean // 是否打乱选项顺序
  maxSwitchCount?: number // 最多切屏次数，超过后自动收卷；0 表示不限制
  singleSession?: boolean // 是否只允许一个设备作答
  watermarkEnabled?: boolean // 是否开启考场防拍屏水印
  forbidCopy?: boolean // 是否禁止复制、右键与快捷键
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

/** 发布考试，返回生成的考生人数 */
export const publishExam = async (id: number) => {
  return await request.put<number>({ url: '/exam/examination/publish?id=' + id })
}

/** 查询考前体检结果 */
export const getExamPrePublishCheck = async (id: number) => {
  return await request.get<ExamPrePublishCheckRespVO>({
    url: '/exam/examination/pre-publish-check?id=' + id
  })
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

/** 暂停考试 */
export const pauseExam = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/pause?id=' + id })
}

/** 恢复考试 */
export const resumeExam = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/resume?id=' + id })
}

/** 公布成绩 */
export const publishExamScore = async (id: number) => {
  return await request.put<boolean>({ url: '/exam/examination/publish-score?id=' + id })
}

/** 查询考试 */
export const getExam = async (id: number) => {
  return await request.get<ExamExaminationRespVO | null>({ url: '/exam/examination/get?id=' + id })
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
