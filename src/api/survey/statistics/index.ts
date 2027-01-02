import request from '@/config/axios'

/** 问卷统计 Request VO */
export interface SurveyStatisticsReqVO {
  surveyId: number // 问卷编号
}

/** 分题统计 Request VO */
export interface SurveyStatisticsQuestionReqVO extends SurveyStatisticsReqVO {
  channelCode?: string // 渠道码，不传时不限；匿名问卷忽略
}

/** 统计分项 */
export interface SurveyStatisticsItemVO {
  code: string // 编码
  name: string // 名称
  count: number // 数量
}

/** 问卷统计概览 Response VO */
export interface SurveyStatisticsOverviewRespVO {
  anonymous: boolean // 答卷是否按匿名处理：线上版本匿名，或收到过匿名答卷
  answerCount: number // 有效答卷数
  todayCount: number // 今日新增数
  viewCount: number // 浏览数
  recoveryRate: number | null // 回收率，名单问卷为已提交人数 ÷ 名单人数，其它为有效答卷 ÷ 浏览数，分母为 0 时为空
  respondentCount: number | null // 名单人数，非名单问卷为空
  filledCount: number | null // 名单中已提交的人数，非名单问卷为空
  avgDuration: number | null // 平均用时，单位秒
  invalidCount: number // 作废数
  screenedCount: number // 甄别淘汰数
  channels: SurveyStatisticsItemVO[] // 渠道分布，匿名问卷为空数组
  devices: SurveyStatisticsItemVO[] // 设备分布，编码参见 SurveyDeviceEnum 枚举，匿名问卷为空数组
  regions: SurveyStatisticsItemVO[] // 地域分布，按省份聚合，另含国家与内网，匿名问卷为空数组
  oses: SurveyStatisticsItemVO[] // 操作系统分布，匿名问卷为空数组
  browsers: SurveyStatisticsItemVO[] // 浏览器分布，匿名问卷为空数组
}

/** 问卷回收趋势 Request VO */
export interface SurveyStatisticsTrendReqVO extends SurveyStatisticsReqVO {
  granularity: string // 粒度：DAY、HOUR
  startTime: string // 开始时间
  endTime: string // 结束时间
}

/** 问卷回收趋势 Response VO */
export interface SurveyStatisticsTrendRespVO {
  time: Date // 时间，整点或零点
  count: number // 数量
}

/** 选项统计 */
export interface SurveyOptionStatVO {
  key: string // 选项标识
  label: string // 选项文案
  count: number // 数量
  rate: number // 占比
  removed?: boolean // 是否已移除
}

/** 高频词 */
export interface SurveyStatWordItem {
  word: string // 词语或短文本
  count: number // 出现次数
}

/** 题目统计 */
export interface SurveyQuestionStatRespVO {
  questionKey: string // 题目标识
  title: string // 题目标题
  type: string // 题型
  card: string // 图表类型：CHOICE、MATRIX、SCORE、NUMBER、SORT、LIST
  answerCount: number // 作答数
  removed: boolean // 是否已移除
  statEnabled: boolean // 是否在公开报表、公开投票结果中展示统计
  multiple?: boolean // 任一版本是否可多选，为 true 时占比之和可大于 1
  options?: SurveyOptionStatVO[] // 选项分布
  levels?: SurveyOptionStatVO[][] // 级联各层分布
  matrix?: {
    rows: {
      key: string // 行标识
      label: string // 行标题
      answerCount: number // 作答数
      avg: number | null // 平均分，没有分值的题型为空
      cells: SurveyOptionStatVO[] // 单元格分布
      removed: boolean // 是否已移除
    }[] // 矩阵行
  } // 矩阵统计
  score?: {
    avg: number | null // 平均分，没有样本时为空
    median: number | null // 中位数，没有样本时为空
    stdDev: number | null // 标准差，没有样本时为空
    nps: number | null // NPS 值，非 NPS 题或没有样本时为空
    promoters: number | null // 推荐者数，非 NPS 题为空
    passives: number | null // 中立者数，非 NPS 题为空
    detractors: number | null // 贬损者数，非 NPS 题为空
    promoterMin: number | null // 推荐者的最低分，非 NPS 题为空
    detractorMax: number | null // 贬损者的最高分，非 NPS 题为空
    distributions: {
      value: number // 分值
      count: number // 数量
      rate: number // 占比
    }[] // 分值分布
  } // 评分统计
  number?: {
    min: number | null // 最小值，没有样本时为空
    max: number | null // 最大值，没有样本时为空
    avg: number | null // 平均值，没有样本时为空
    sum: number | null // 合计，没有样本时为空
  } // 数值统计
  sorts?: {
    key: string // 选项标识
    label: string // 选项文案
    score: number // 综合得分
    avgRank: number | null // 平均名次，比重题或没有样本时为空
    ranks: number[] // 各名次数量，比重题为空数组
    removed: boolean // 是否已移除
  }[] // 排序统计
  texts?: SurveyStatisticsTextRespVO[] // 最近的文本
  words?: SurveyStatWordItem[] // 高频词，按次数倒序，最多 50 项
}

/** 文本答案 Response VO */
export interface SurveyStatisticsTextRespVO {
  answerId: number | null // 答卷编号，匿名问卷为空
  value: string // 文本
  endTime: Date // 提交时间
}

/** 交叉分析 Request VO */
export interface SurveyStatisticsCrossReqVO extends SurveyStatisticsReqVO {
  rowKey: string // 行变量，格式为 questionKey、questionKey.rowKey 或 questionKey.L 层级，另有 $channel、$dept、$level
  columnKey: string // 列变量，格式同行变量，不能与行变量是同一道题
}

/** 交叉分析 Response VO */
export interface SurveyStatisticsCrossRespVO {
  sampleCount: number // 样本数
  rowTitle: string // 行变量标题
  colTitle: string // 列变量标题
  cols: {
    key: string // 列标识
    label: string // 列标题
  }[] // 列
  rows: {
    key: string // 行标识
    label: string // 行标题
    total: number // 小计
    cells: {
      count: number // 数量
      rowRate: number | null // 行占比
      colRate: number | null // 列占比
    }[] // 单元格
  }[] // 行
}

/** 测评统计 Response VO */
export interface SurveyStatisticsEvaluationRespVO {
  count: number // 样本数
  avg: number | null // 平均分
  max: number | null // 最高分
  min: number | null // 最低分
  median: number | null // 中位数
  theoryMin: number | null // 理论最低分，未启用测评时为空
  theoryMax: number | null // 理论最高分，未启用测评时为空
  histograms: {
    from: number // 区间起点
    to: number // 区间终点
    count: number // 数量
  }[] // 分数分布
  levels: {
    key: string // 等级标识
    name: string // 等级名称
    count: number // 数量
    rate: number // 占比
  }[] // 等级分布
  dimensions: {
    key: string // 维度标识
    name: string // 维度名称
    avgScore: number | null // 平均得分，没有样本时为空
    maxScore: number | null // 满分，未启用测评时为空
    avgRate: number | null // 平均得分率，没有样本时为空
  }[] // 维度统计
}

/** 统计报告 Word 导出 Request VO */
export interface SurveyStatisticsExportWordReqVO extends SurveyStatisticsReqVO {
  hideEmpty?: boolean // 是否隐藏没有人选的选项
  showRemoved?: boolean // 是否包含已删除的题目
  chartImages?: Record<string, string> // 图表 PNG 的 Data URL，键为 $trend、$evaluation 或题目标识，最多 100 张
}

/** 查询问卷统计概览 */
export const getSurveyStatisticsOverview = async (params: SurveyStatisticsReqVO) => {
  return await request.get<SurveyStatisticsOverviewRespVO>({
    url: '/survey/statistics/overview',
    params
  })
}

/** 查询问卷回收趋势 */
export const getSurveyStatisticsTrend = async (params: SurveyStatisticsTrendReqVO) => {
  return await request.get<SurveyStatisticsTrendRespVO[]>({
    url: '/survey/statistics/trend',
    params
  })
}

/** 查询问卷分题统计 */
export const getSurveyStatisticsQuestionList = async (
  params: SurveyStatisticsQuestionReqVO,
  questionKeys: string[]
) => {
  return await request.get<SurveyQuestionStatRespVO[]>({
    url: '/survey/statistics/question-list',
    params: { ...params, questionKeys: questionKeys.join(',') }
  })
}

/** 查询文本答案列表，最多返回 20 条 */
export const getSurveyStatisticsTextList = async (
  params: SurveyStatisticsReqVO,
  questionKey: string,
  columnKey?: string
) => {
  return await request.get<SurveyStatisticsTextRespVO[]>({
    url: '/survey/statistics/text-list',
    params: { ...params, questionKey, columnKey }
  })
}

/** 查询交叉分析 */
export const getSurveyStatisticsCross = async (params: SurveyStatisticsCrossReqVO) => {
  return await request.get<SurveyStatisticsCrossRespVO>({
    url: '/survey/statistics/cross',
    params
  })
}

/** 查询测评统计 */
export const getSurveyStatisticsEvaluation = async (params: SurveyStatisticsReqVO) => {
  return await request.get<SurveyStatisticsEvaluationRespVO>({
    url: '/survey/statistics/evaluation',
    params
  })
}

/** 导出统计报告 Word */
export const exportSurveyStatisticsWord = async (data: SurveyStatisticsExportWordReqVO) => {
  return await request.download<Blob>({
    url: '/survey/statistics/export-word',
    method: 'POST',
    data,
    timeout: 600000
  })
}
