/**
 * 问卷的共享领域类型：题目、选项、逻辑、测评、答案与填报表单
 *
 * 由问卷、模板、答卷、公开填写等多个 API 文件与页面共同使用，因此单独成文件；只有一个接口使用的 VO，写在对应的 API 文件
 */
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'

/** 选项 */
export interface SurveyOption {
  key: string // 全卷唯一，仅「从源题同步」时共用
  label: string // 选项文案，支持 Piping
  readonly sourceLabel?: string // 翻译前的选项文案，只在切换语言后由前端附加，不保存
  description?: string // 补充说明，纯文本，最多 200 字
  image?: string // 图片地址
  other?: boolean // 是否可填写补充文本
  exclusive?: boolean // 是否与其它选项互斥
  children?: SurveyOption[] // 级联子节点
  x?: number // 图片热点：热区左边界占底图宽度的百分比，0 到 100
  y?: number // 图片热点：热区上边界占底图高度的百分比，0 到 100
  w?: number // 图片热点：热区宽度占底图宽度的百分比
  h?: number // 图片热点：热区高度占底图高度的百分比
}

/** 矩阵行、矩阵列、填空项 */
export interface SurveyAxis {
  key: string // 题内唯一
  label: string // 名称
  required?: boolean // 是否必填
  type?: string // 单元格类型，参见 SurveyCellTypeEnum 枚举，默认 text
  options?: SurveyOption[] // 单元格选项
  placeholder?: string // 占位提示
  format?: string // 文本格式，参见 SurveyTextFormatEnum 枚举；仅文本类型的填空项生效
  minLength?: number // 最少字数，生效范围同 format
  maxLength?: number // 最多字数，生效范围同 format
}

/** 选项的外部接口配置 */
export interface SurveyOptionHttp {
  url: string // 接口地址，固定使用 GET 请求
  dataPath?: string // 选项数组在响应中的路径，以点分隔，例如 data.list；为空表示响应本身是数组
  labelField?: string // 文案字段，默认 label
  valueField?: string // 值字段，默认 value
  childrenField?: string // 下级选项字段，仅级联题使用，默认 children
  headers?: Record<string, string> // 自定义请求头
}

/** 题目 */
export interface SurveyQuestion {
  key: string // 题目 Key，^[a-zA-Z][a-zA-Z0-9_]{0,31}$
  type: string // 题型，参见 SurveyQuestionTypeEnum 枚举
  title: string // 题干，支持富文本与 Piping
  description?: string // 说明，支持富文本与 Piping
  required?: boolean // 是否必答
  statEnabled?: boolean // 是否在公开报表、公开投票结果中展示统计，缺省为展示
  options?: SurveyOption[] // 选项；来源为系统字典时是当前启用的字典项，来源为外部接口时是最近一次拉取的快照
  optionSource?: string // 选项来源，参见 SurveyOptionSourceEnum 枚举，默认 static
  optionDictType?: string // 选项绑定的系统字典类型
  optionHttp?: SurveyOptionHttp // 选项的外部接口配置，公开表单不返回
  rows?: SurveyAxis[] // 矩阵行
  cols?: SurveyAxis[] // 矩阵列
  blanks?: SurveyAxis[] // 填空项
  children?: SurveyQuestion[] // 子表单子题
  props?: Record<string, any> // 题型属性
}

/** 评分、NPS 题某个分值的设置，保存在题型属性 scoreConfigs 中，Key 为分值 */
export interface SurveyScoreConfig {
  explain?: string // 分值释义
  showInput?: boolean // 选中后是否追问
  placeholder?: string // 追问提示
  required?: boolean // 追问是否必填
}

/** OCR 字段回填映射 */
export interface SurveyOcrMapping {
  field: string // 识别字段，参见 SurveyOcrSceneOptions 中场景的 fields
  targetKey: string // 回填的题目 Key
}

/** OCR 识图填表配置，保存在题型属性 ocr 中 */
export interface SurveyOcrConfig {
  enabled: boolean // 是否启用
  scene?: string // 识别场景，参见 SurveyOcrSceneEnum 枚举
  mappings?: SurveyOcrMapping[] // 字段映射，为空时文本题将主要字段回填到本题
}

/** 逻辑条件 */
export interface SurveyLogicCondition {
  questionKey: string // 条件题 Key
  rowKey?: string // 矩阵行 Key
  colKey?: string // 矩阵列、填空项、比重或排序选项 Key
  op: string // 操作符，参见 SurveyLogicOperatorEnum 枚举
  value?: any // 比较值，between 为 [min, max]
}

/** 逻辑规则 */
export interface SurveyLogicRule {
  id: string // 规则编号
  action: string // 动作，参见 SurveyLogicActionEnum 枚举
  match?: string // 条件关系，参见 SurveyLogicMatchEnum 枚举，默认 all
  conditions?: SurveyLogicCondition[] // 条件列表，为空表示无条件成立
  targets?: string[] // show 的目标题；jump 只取第一个
  anchor?: string // jump、finish_* 的触发题，缺省取最靠后的条件题
  sourceQuestionKey?: string // show_options 源题
  targetQuestionKey?: string // show_options、set_value 的目标题
  mode?: string // show_options 取已选还是未选，参见 SurveyLogicModeEnum 枚举
  applyTo?: string // show_options 作用于选项还是矩阵行，参见 SurveyLogicApplyToEnum 枚举
  setValue?: any // set_value 写入的值：选择题为 { keys }，文本题为字符串，数值题为数值，判断题为布尔
  clearOnUnmatch?: boolean // set_value 的条件由成立变为不成立时，是否清空目标题，缺省不清空
}

/** 外观配置 */
export interface SurveyStyleConfig {
  theme: string // 主题标识
  primaryColor: string // 主色
  progressColor: string // 进度条颜色
  backgroundColor: string // 背景色
  backgroundImage?: string // 背景图
  backgroundMode?: string // 背景图铺放方式，参见 SurveyBackgroundModeEnum 枚举
  headerImage?: string // 页眉图
  headerHeight?: number // 页眉高度，80 至 400 像素
  headerVideo?: string // 页眉视频，设置后优先展示，页眉图作为视频封面
  logoUrl?: string // LOGO 地址
  logoPosition?: string // LOGO 位置，参见 SurveyLogoPositionEnum 枚举
  footerText?: string // 页脚文案
  submitButtonText?: string // 提交按钮文案，纯文本，空表示使用默认文案
  showNumber: boolean // 是否显示题号
  showProgress: boolean // 是否显示进度
  showTypeLabel: boolean // 是否显示题型
  showDescription: boolean // 是否显示说明
  paginationMode: string // 分页模式，参见 SurveyPaginationModeEnum 枚举
  answerSheetVisible?: boolean // 是否显示答题卡，缺省不显示
  shuffleQuestions?: boolean // 是否随机题目顺序
  randomDrawEnabled?: boolean // 是否开启卷内随机抽题，缺省不开启
  randomDrawCount?: number // 每份答卷从随机池中抽取的题数
  fixedQuestionKeys?: string[] // 固定必出的题目 Key，其余可作答的题目进入随机池
}

/** 计分题 */
export interface SurveyEvaluationItem {
  questionKey: string // 题目 Key
  dimensionKey?: string // 所属维度 Key
  mode: string // 计分方式，参见 SurveyEvaluationModeEnum 枚举
  scores?: Record<string, number> // 选项或矩阵列 Key → 分值
  correctKeys?: string[] // ALL_CORRECT 的正确选项
  fullScore?: number // ALL_CORRECT 的满分；NUMBER_VALUE 无上限时作为理论最高分
  factor?: number // 数值系数，默认 1
}

/** 等级，区间左闭右开 */
export interface SurveyEvaluationLevel {
  key: string // 等级 Key
  name: string // 等级名
  min: number // 下限（含）
  max?: number | null // 上限（不含），为空表示不限
  description?: string // 评语
}

/** 测评维度 */
export interface SurveyEvaluationDimension {
  key: string // 维度 Key
  name: string // 维度名
  levels: SurveyEvaluationLevel[] // 维度等级
}

/** 轻测评配置 */
export interface SurveyEvaluationConfig {
  enabled: boolean // 是否开启
  showQuestionDetail?: boolean // 交卷后是否展示逐题得分明细
  items: SurveyEvaluationItem[] // 计分题
  dimensions: SurveyEvaluationDimension[] // 维度，最多 10 个
  levels: SurveyEvaluationLevel[] // 总分等级
}

/** 题目译文，各字段为空时展示原文 */
export interface SurveyQuestionTranslation {
  title?: string // 标题，支持富文本与 Piping
  description?: string // 说明，支持富文本与 Piping
  content?: string // 正文：文字说明的内容，或横向填空的句子
  placeholder?: string // 占位提示
  options?: Record<string, string> // 选项 Key → 文案，含级联的下级选项与矩阵列、填空项内的选项
  rows?: Record<string, string> // 矩阵行 Key → 文案
  columns?: Record<string, string> // 矩阵列或填空项 Key → 文案
  minLabel?: string // 量表最低分一端的文案
  maxLabel?: string // 量表最高分一端的文案
  otherPlaceholder?: string // 选项补充内容的占位提示
}

/** 单个语言的译文，各字段为空时展示原文 */
export interface SurveyLocaleTranslation {
  title?: string // 问卷标题，纯文本
  description?: string // 问卷说明，支持富文本
  welcome?: string // 欢迎语，支持富文本
  submitButtonText?: string // 提交按钮文案，纯文本
  questions?: Record<string, SurveyQuestionTranslation> // 题目 Key → 译文，含子表单的子题
}

/** 多语言配置，只影响展示文案，不改变题目、选项的 Key 与答案 */
export interface SurveyI18nConfig {
  defaultLocale: string // 默认语言，即问卷原文的语言
  locales: string[] // 启用的语言，默认语言排在首位
  translations?: Record<string, SurveyLocaleTranslation> | null // 语言代码 → 译文，不含默认语言
}

/** 问卷内容 */
export interface SurveySchema {
  welcome?: string // 欢迎语
  questions: SurveyQuestion[] // 题目，顺序即展示与逻辑顺序
  logicRules: SurveyLogicRule[] // 逻辑规则
  style: SurveyStyleConfig // 外观
  evaluation?: SurveyEvaluationConfig // 轻测评
  i18n?: SurveyI18nConfig | null // 多语言，空表示只有原文
}

/** 选择类答案 */
export interface SurveyChoiceAnswer {
  keys: string[] // 选中的选项 Key
  texts?: Record<string, string> // 选项 Key → 补充文本
  labels?: Record<string, string> // 选项 Key → 保存答卷时的选项文案，仅动态选项题由服务端生成
}

/** 级联、省市区答案 */
export interface SurveyPathAnswer {
  paths: string[] // 各级 Key 或行政码
  labels?: Record<string, string> // 各级 Key → 保存答卷时的选项文案，仅外部接口的级联题由服务端生成
  detail?: string // 详细地址
}

/** 日期区间答案 */
export interface SurveyDateRangeAnswer {
  start: string // YYYY-MM-DD
  end: string // YYYY-MM-DD
}

/** 预约答案 */
export interface SurveyBookingAnswer {
  date: string // YYYYMMDD
  slot: string // HHmm-HHmm
}

/** 上传文件 */
export interface SurveyFileAnswer {
  name: string // 文件名
  url: string // 文件地址
  size: number // 字节数
}

/** 定位答案 */
export interface SurveyLocationAnswer {
  lng: number // 经度
  lat: number // 纬度
  addr: string // 地址
}

/** 成员、部门答案 */
export interface SurveyMemberAnswer {
  ids: number[] // 用户或部门编号
  names: string[] // 选择时的名称，与编号逐个对应
}

/** 单题答案，形态由题型决定，见契约第三节总表 */
export type SurveyAnswerValue = any

/** 答卷答案，题目 Key → 答案；未答的题不出现 */
export type SurveyAnswers = Record<string, SurveyAnswerValue>

/** 单项名额余量 Response VO */
export interface SurveyQuotaRespVO {
  questionKey: string // 题目标识，交叉配额为“题目 A|题目 B”
  type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
  itemKey: string // 名额项标识：选项为选项标识，矩阵为 rowKey:colKey，预约为 yyyyMMdd:HHmm-HHmm，交叉配额为“选项 A|选项 B”
  fullStrategy: number // 满额策略，参见 SurveyQuotaFullStrategyEnum 枚举
  remain: number | null // 余量，关闭余量显示时为空
  full: boolean // 是否已满
  expired: boolean // 预约时段是否已截止
}

/** 填报表单 Response VO */
export interface SurveyFormRespVO {
  surveyId?: number // 问卷编号，仅内部填报返回
  code: string // 公开短码
  version: number // 版本号，提交时传回
  title: string // 问卷标题
  description: string // 问卷说明
  anonymous: boolean // 是否匿名
  schema: SurveySchema // 问卷内容，不含计分规则
  drawnQuestionKeys?: string[] | null // 抽中的题目 Key，提交时传回；没有开启卷内随机抽题时为空
  quotas: SurveyQuotaRespVO[] // 名额余量
  serverTime: number // 服务端时间，毫秒时间戳
  maxUploadMb: number // 单文件上传上限，单位 MB
  answerTimeLimit?: number | null // 答题限时，单位分钟，空表示不限时
  minAnswerDuration?: number | null // 最短答题时长，单位秒，空表示不限
  switchScreenMonitorEnabled?: boolean // 是否开启切屏监测
  maxSwitchScreenCount?: number | null // 切屏上限，达到后自动交卷；空表示只记录与提醒
  submitConfirmEnabled?: boolean // 是否开启提交前二次确认
  submitConfirmMessage?: string | null // 提交前确认提示语，纯文本，空表示使用默认提示语
  wechatOnly?: boolean | null // 是否仅允许在微信内填写
  wechatAuthEnabled?: boolean | null // 是否需要微信授权后填写
  wechatShareTitle?: string | null // 微信分享标题，空表示使用问卷标题
  wechatShareDesc?: string | null // 微信分享描述，空表示使用问卷说明
  wechatShareImage?: string | null // 微信分享图标地址，空表示使用默认图标
  tempSaveEnabled?: boolean // 是否支持云端暂存
  draftAnswers?: SurveyAnswers | null // 预填答案，没有时为空
  draftSource?: string | null // 预填答案的来源，参见 SurveyDraftSourceEnum 枚举
  draftDuration?: number | null // 云端暂存时已累计的作答用时，单位秒
  draftSwitchScreenCount?: number | null // 云端暂存时已累计的切屏次数，没有草稿时为空
  elapsedDuration?: number | null // 服务端确认的已用时，从首次打开表单开始计算，单位秒；没有设置答题限时与最短答题时长，或无法识别填写人时为空
  voteStats?: Record<
    string,
    {
      total: number // 作答人数
      counts: Record<string, number> // 选项 Key → 票数，没有票的选项不出现
    }
  > // 实时票数，题目 Key → 票数；没有开启展示的题目不出现
  ocrEnabled?: boolean // 是否已配置 OCR 服务商，没有配置时不展示识图按钮
}

/** 名额余量 Response VO */
export interface SurveyFormQuotaRespVO {
  version: number // 线上版本号，与已打开的表单不同时需重新加载
  serverTime: number // 服务端时间，毫秒时间戳
  quotas: SurveyQuotaRespVO[] // 名额余量
}

/** 上传文件 Response VO */
export interface SurveyUploadRespVO {
  name: string // 文件名
  url: string // 文件地址
  size: number // 文件大小，单位字节
}

/** OCR 识别 Response VO */
export interface SurveyOcrRecognizeRespVO {
  scene: string // 识别场景，参见 SurveyOcrSceneEnum 枚举
  client: string // 服务商
  rawText?: string | null // 识别的全文
  fields: Record<string, string> // 识别字段 → 内容，没有识别到的字段不出现
}

/** 单题得分明细 */
export interface SurveyScoreQuestionVO {
  questionKey: string // 题目 Key
  number: number // 题号，只数可见的可答题
  title: string // 纯文本题干
  score: number // 得分
  min: number // 理论最低分
  max: number // 理论最高分
  answerText: string // 作答的可读文本，未作答为空串
  fullScore: boolean // 是否得满分
}

/** 测评结果 */
export interface SurveyScoreResultVO {
  total: number // 总分
  min: number // 理论最低分
  max: number // 理论最高分
  levelKey: string | null // 总分等级标识
  levelName: string | null // 总分等级
  levelDescription: string | null // 总分评语
  dimensions: {
    key: string // 维度标识
    name: string // 维度名称
    score: number // 得分
    min: number // 理论最低分
    max: number // 理论最高分
    rate: number | null // 得分率，0 至 100；理论最高分不大于 0 时为空
    levelKey: string | null // 维度等级标识
    levelName: string | null // 维度等级
    levelDescription: string | null // 维度评语
  }[] // 维度得分
  questions?: SurveyScoreQuestionVO[] // 逐题得分明细，仅开启后返回
}

/** 答卷提交 Response VO */
export interface SurveySubmitRespVO {
  outcome: number // 提交结果，参见 SurveySubmitOutcomeEnum 枚举
  resultType: number | null // 结果页类型，参见 SurveyResultTypeEnum 枚举；重复提交时为空
  message: string | null // 自定义的结果提示，可能为富文本；没有设置、甄别淘汰或重复提交时为空，展示当前语言的默认文案
  resultImageUrl?: string | null // 结果页配图地址，没有配图时为空
  redirectUrl?: string // 跳转地址
  votes?: SurveyQuestionStatRespVO[] // 投票结果
  evaluation?: SurveyScoreResultVO // 测评结果
  generatedCodes?: {
    questionKey: string // 题目 Key
    title: string // 纯文本题干
    code: string // 生成的编号
  }[] // 提交后生成的编号，没有可展示的编号时为空
  checkInCode?: string | null // 签到核销码，没有开启签到核销时为空
}
