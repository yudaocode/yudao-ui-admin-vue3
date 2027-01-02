import type {
  SurveyAnswers,
  SurveyOcrRecognizeRespVO,
  SurveyQuestion,
  SurveySchema,
  SurveyUploadRespVO
} from '@/api/survey/types'

import request from '@/config/axios'

/** 答卷分页 Request VO */
export interface SurveyAnswerPageReqVO extends PageParam {
  surveyId: number // 问卷编号
  status?: number // 状态，参见 SurveyAnswerStatusEnum 枚举
  auditStatus?: number // 审核状态，参见 SurveyAnswerAuditStatusEnum 枚举
  checkedIn?: boolean // 是否已核销
  checkInCode?: string // 核销码
  channelCode?: string // 渠道码
  endTime?: string[] // 提交时间
  filters?: string // 题目筛选，SurveyAnswerFilterVO 数组的 JSON 字符串，最多 5 项
  filterLogic?: string // 题目条件之间的关系，参见 SurveyAnswerFilterLogicEnum 枚举；为空时须满足全部条件
}

/** 答卷导出 Request VO */
export interface SurveyAnswerExportReqVO extends SurveyAnswerPageReqVO {
  format?: string // 导出格式，参见 SurveyAnswerExportFormatEnum 枚举，不含仅导出附件
  ids?: number[] // 答卷编号数组，最多 500 份；为空时按筛选条件导出
  columns?: string[] // 导出列，固定列如 $id，题目列为题目标识；为空时导出全部列
  expandMultiple?: boolean // 多选题是否按选项展开为 0、1 列
  exportScore?: boolean // 是否按选项分值导出
  attachmentNameTemplate?: string // 附件命名模板，为空时使用默认命名
}

/** 答卷题目筛选条件 */
export interface SurveyAnswerFilterVO {
  questionKey: string // 题目标识
  rowKey?: string // 矩阵行标识
  columnKey?: string // 矩阵列标识
  operator: string // 比较方式，参见 SurveyAnswerFilterOperatorEnum 枚举
  value?: string // 比较值，区间时为起始值；为空、不为空时不传
  value2?: string // 区间的结束值
}

/** 测评结果 */
export interface SurveyEvaluationResultVO {
  total: number // 总分
  max: number // 理论满分
  levelName: string | null // 总分等级
  dimensions: {
    key: string // 维度标识
    name: string // 维度名称
    score: number // 得分
    rate: number | null // 得分率
    levelName: string | null // 维度等级
  }[] // 维度得分
}

/** 答卷 Response VO */
export interface SurveyAnswerRespVO {
  id: number // 答卷编号
  version: number // 版本号
  channelCode: string | null // 渠道码，匿名答卷为空
  status: number // 状态，参见 SurveyAnswerStatusEnum 枚举
  auditStatus: number // 审核状态，参见 SurveyAnswerAuditStatusEnum 枚举
  reviewRemark: string | null // 审核备注
  answers: SurveyAnswers // 答案
  totalScore: number | null // 测评总分
  levelName: string | null // 测评等级
  userId: number | null // 填写人用户编号，匿名答卷为空
  userName: string | null // 填写人昵称
  deptId: number | null // 填写人部门编号
  deptName: string | null // 填写人部门
  startTime: Date | null // 开始作答时间，匿名答卷为空
  endTime: Date // 提交时间，匿名答卷只精确到日期
  duration: number | null // 作答用时，单位秒
  switchScreenCount: number // 作答期间切屏次数
  checkInCode: string | null // 签到核销码，没有开启签到核销时为空
  checkInTime: Date | null // 核销时间，未核销时为空
  userIp: string | null // 提交 IP，匿名答卷为空
  ipRegion: string | null // IP 归属地，匿名答卷为空
  userAgent: string | null // 浏览器标识
  os: string | null // 操作系统，匿名答卷为空
  browser: string | null // 浏览器，匿名答卷为空
  extValue: string | null // 外部透传参数
  anonymous: boolean // 是否匿名
}

/** 答卷详情 Response VO */
export interface SurveyAnswerDetailRespVO extends SurveyAnswerRespVO {
  schema: SurveySchema // 所属版本的问卷内容
  evaluation: SurveyEvaluationResultVO | null // 测评结果
  prevId?: number | null // 上一份答卷编号
  nextId?: number | null // 下一份答卷编号
}

/** 答卷题目列 Response VO */
export interface SurveyAnswerColumnRespVO {
  key: string // 题目标识；微信 OpenID 列固定为 wechatOpenid，只用于导出
  rowKey?: string // 矩阵行标识
  title: string // 列标题
  type?: string | null // 题型，不是题目列时为空
  removed: boolean // 当前版本是否已移除
  version?: number | null // 最后出现的版本号，不是题目列时为空
  question?: SurveyQuestion | null // 合并各版本后的题目，已删除的选项、行、列带“（已删除）”；矩阵按行拆列时，只在第一列返回
  evaluationEnabled: boolean // 问卷是否有版本开启了测评，每列相同
  checked: boolean // 导出时是否默认勾选
}

/** 答卷批量处理 Response VO */
export interface SurveyAnswerUpdateStatusRespVO {
  success: number // 成功数
  skipped: number // 跳过数
  failures: {
    id: number // 答卷编号
    message: string // 失败原因
  }[] // 失败明细
}

/** 答卷状态修改 Request VO */
export interface SurveyAnswerUpdateStatusReqVO {
  ids: number[] // 答卷编号数组，最多 100 份
  status: number // 状态：1 有效，2 作废
  remark: string // 备注，作废时必填，恢复时可为空串
}

/** 答卷审核 Request VO */
export interface SurveyAnswerAuditReqVO {
  ids: number[] // 答卷编号数组，最多 100 份
  auditStatus: number // 审核状态：2 通过，3 不通过
  remark?: string // 审核意见
}

/** 答卷核销 Request VO；核销码与答卷编号二选一 */
export interface SurveyAnswerCheckInReqVO {
  surveyId: number // 问卷编号
  checkInCode?: string // 核销码
  answerId?: number // 答卷编号
}

/** 答卷核销 Response VO */
export interface SurveyAnswerCheckInRespVO {
  answerId: number // 答卷编号
  userName: string | null // 提交人，没有识别到提交人时为空
  checkInCode: string | null // 核销码，开启签到核销之前提交的答卷为空
  checkInTime: Date // 核销时间
  repeated: boolean // 是否重复核销
}

/** 后台补录答卷 Request VO */
export interface SurveyAnswerCreateReqVO {
  surveyId: number // 问卷编号
  answers: SurveyAnswers // 答案
  channelCode?: string // 渠道码，为空或未配置时归为默认渠道
  reviewRemark?: string // 审核备注
}

/** 答卷编辑 Request VO */
export interface SurveyAnswerUpdateReqVO {
  id: number // 答卷编号
  answers: SurveyAnswers // 完整答案，未传入的题目视为未作答
  reviewRemark?: string // 审核备注，不传时保持不变
}

/** 答卷导入 Response VO */
export interface SurveyAnswerImportRespVO {
  totalCount: number // 总行数，不含空行
  successCount: number // 成功数
  skipCount: number // 跳过数，同一文件重复上传时已导入的行
  failureCount: number // 失败数
  failures: {
    rowNum: number // 行号，与 Excel 中显示的一致
    reason: string // 失败原因
  }[] // 失败明细
  ignoredHeads: string[] // 没有导入的题目列表头
}

/** 答卷回收站分页 Request VO */
export interface SurveyAnswerRecyclePageReqVO extends PageParam {
  surveyId: number // 问卷编号
  status?: number // 状态，参见 SurveyAnswerStatusEnum 枚举
  endTime?: string[] // 提交时间
}

/** 回收站答卷 Response VO */
export interface SurveyAnswerRecycleRespVO extends SurveyAnswerRespVO {
  deleteTime: Date // 删除时间
}

/** 答卷批量审核、回收站答卷批量处理 Response VO */
export interface SurveyAnswerBatchRespVO {
  success: number // 成功数
  failures: {
    id: number // 答卷编号
    message: string // 失败原因
  }[] // 失败明细
}

/** Word 套打 Request VO */
export interface SurveyAnswerWordExportReqVO {
  surveyId: number // 问卷编号
  ids: number[] // 答卷编号，最多 100 份
}

/** 查询答卷分页 */
export const getSurveyAnswerPage = async (params: SurveyAnswerPageReqVO) => {
  return await request.get<PageResult<SurveyAnswerRespVO>>({
    url: '/survey/answer/page',
    params
  })
}

/** 查询答卷详情 */
export const getSurveyAnswer = async (id: number) => {
  return await request.get<SurveyAnswerDetailRespVO | null>({
    url: '/survey/answer/get?id=' + id,
    requestKey: '/survey/answer/get'
  })
}

/** 取消进行中的答卷详情查询 */
export const cancelSurveyAnswer = () => {
  request.cancelRequest('/survey/answer/get')
}

/** 按编号查询答卷列表，用于打印，最多 100 份 */
export const getSurveyAnswerListByIds = async (surveyId: number, ids: number[]) => {
  return await request.get<SurveyAnswerDetailRespVO[]>({
    url: '/survey/answer/list-by-ids',
    params: { surveyId, ids: ids.join(',') }
  })
}

/** 查询答卷题目列列表 */
export const getSurveyAnswerColumnList = async (surveyId: number) => {
  return await request.get<SurveyAnswerColumnRespVO[]>({
    url: '/survey/answer/column-list',
    params: { surveyId }
  })
}

/** 新增答卷 */
export const createSurveyAnswer = async (data: SurveyAnswerCreateReqVO) => {
  return await request.post<number>({ url: '/survey/answer/create', data })
}

/** 更新答卷 */
export const updateSurveyAnswer = async (data: SurveyAnswerUpdateReqVO) => {
  return await request.put<boolean>({ url: '/survey/answer/update', data })
}

/** 上传答卷附件 */
export const uploadSurveyAnswerFile = async (
  surveyId: number,
  questionKey: string,
  file: File,
  version?: number
) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  return await request.post<SurveyUploadRespVO>({
    url: '/survey/answer/upload',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 识别答卷图片，识别场景以题目配置为准 */
export const recognizeSurveyAnswerOcr = async (
  surveyId: number,
  questionKey: string,
  file: File,
  version?: number
) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  return await request.post<SurveyOcrRecognizeRespVO>({
    url: '/survey/answer/ocr-recognize',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 下载答卷导入模板 */
export const getSurveyAnswerImportTemplate = async (surveyId: number) => {
  return await request.download<Blob>({
    url: '/survey/answer/import-template',
    params: { surveyId }
  })
}

/** 导入答卷 */
export const importSurveyAnswer = async (surveyId: number, file: File) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  data.append('file', file)
  return await request.post<SurveyAnswerImportRespVO>({
    url: '/survey/answer/import',
    data,
    headersType: 'multipart/form-data',
    timeout: 600000
  })
}

/** 审核答卷 */
export const auditSurveyAnswer = async (data: SurveyAnswerAuditReqVO) => {
  return await request.put<SurveyAnswerBatchRespVO>({ url: '/survey/answer/audit', data })
}

/** 核销答卷；失败原因由页面展示 */
export const checkInSurveyAnswer = async (data: SurveyAnswerCheckInReqVO) => {
  return await request.post<SurveyAnswerCheckInRespVO>({
    url: '/survey/answer/check-in',
    data,
    silent: true
  })
}

/** 更新答卷状态 */
export const updateSurveyAnswerStatus = async (data: SurveyAnswerUpdateStatusReqVO) => {
  return await request.put<SurveyAnswerUpdateStatusRespVO>({
    url: '/survey/answer/update-status',
    data
  })
}

/** 删除答卷，移入回收站 */
export const deleteSurveyAnswer = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/answer/delete?id=' + id })
}

/** 查询答卷回收站分页 */
export const getSurveyAnswerRecyclePage = async (params: SurveyAnswerRecyclePageReqVO) => {
  return await request.get<PageResult<SurveyAnswerRecycleRespVO>>({
    url: '/survey/answer/recycle-page',
    params
  })
}

/** 恢复回收站中的答卷 */
export const restoreSurveyAnswer = async (id: number) => {
  return await request.put<boolean>({ url: '/survey/answer/restore?id=' + id })
}

/** 批量恢复回收站中的答卷，最多 100 份 */
export const restoreSurveyAnswerList = async (ids: number[]) => {
  return await request.put<SurveyAnswerBatchRespVO>({
    url: '/survey/answer/restore-list',
    params: { ids: ids.join(',') }
  })
}

/** 彻底删除回收站中的答卷 */
export const purgeSurveyAnswer = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/answer/purge?id=' + id })
}

/** 批量彻底删除回收站中的答卷，最多 100 份 */
export const purgeSurveyAnswerList = async (ids: number[]) => {
  return await request.delete<SurveyAnswerBatchRespVO>({
    url: '/survey/answer/purge-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出答卷 */
export const exportSurveyAnswerData = async (data: SurveyAnswerExportReqVO) => {
  return await request.download<Blob>({
    url: '/survey/answer/export',
    method: 'POST',
    data,
    timeout: 600000
  })
}

/** 按 Word 模板套打答卷；一份返回 .docx 文件，多份返回 .zip 压缩包 */
export const exportSurveyAnswerWord = async (data: SurveyAnswerWordExportReqVO) => {
  return await request.download<Blob>({
    url: '/survey/answer/export-word',
    method: 'POST',
    data,
    timeout: 600000
  })
}

/** 导出答卷附件 */
export const exportSurveyAnswerAttachment = async (
  surveyId: number,
  ids?: number[],
  attachmentNameTemplate?: string
) => {
  return await request.download<Blob>({
    url: '/survey/answer/export-attachment',
    params: {
      surveyId,
      ids: ids?.length ? ids.join(',') : undefined,
      attachmentNameTemplate
    },
    timeout: 600000
  })
}
