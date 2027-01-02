import type { SurveyDeptSimpleRespVO, SurveyUserSimpleRespVO } from '@/api/survey/portal/answer'
import type {
  SurveyAxis,
  SurveyFileAnswer,
  SurveyFormRespVO,
  SurveyOcrRecognizeRespVO,
  SurveyOption,
  SurveyQuestion
} from '@/api/survey/types'
import type { SurveyAnswerError, SurveySlot } from '../schema'

/** 渲染模式：填写、预览、只读回看、修改已提交的答卷、查看问卷结构 */
export type SurveyRendererMode = 'fill' | 'preview' | 'readonly' | 'edit' | 'structure'

/** 名额余量 */
export interface SurveyQuota extends SurveySlot {
  remain: number | null // 余量，为空表示不展示
  full: boolean // 是否已满
  expired: boolean // 预约时段是否已截止
  fullStrategy: number // 满额策略，参见 SurveyQuotaFullStrategyEnum 枚举
}

/** 地区节点；用 type 的原因同 SurveySheetOption */
export type SurveyAreaNode = {
  id: number | string // 行政码
  name: string // 名称
  children?: SurveyAreaNode[] // 下级地区
}

/** 上传填报文件 */
export type SurveyUploadFile = (questionKey: string, file: File) => Promise<SurveyFileAnswer>

/** 识别图片中的证照或文字，失败时抛出异常 */
export type SurveyOcrRecognizer = (
  questionKey: string,
  file: File
) => Promise<SurveyOcrRecognizeRespVO>

/** 加载省市区 */
export type SurveyAreaLoader = () => Promise<SurveyAreaNode[]>

/** 加载可选成员，需要登录 */
export type SurveyUserLoader = () => Promise<SurveyUserSimpleRespVO[]>

/** 加载可选部门，需要登录 */
export type SurveyDeptLoader = () => Promise<SurveyDeptSimpleRespVO[]>

/** 搜索题目的选项，用于外部选项较多的下拉题；搜到的新选项由页面并入问卷内容 */
export type SurveyOptionSearcher = (questionKey: string, keyword: string) => Promise<void>

/** 发送短信验证码，返回是否已发送；失败原因由页面提示 */
export type SurveySmsSender = (questionKey: string, mobile: string) => Promise<boolean>

/** 实时票数，题目 Key → 票数 */
export type SurveyVoteStats = NonNullable<SurveyFormRespVO['voteStats']>

/** 题型组件的公共属性，答案通过 v-model 传递 */
export interface SurveyWidgetProps {
  question: SurveyQuestion // 题目
  disabled?: boolean // 是否不可修改
  readonly?: boolean // 是否只读回看，直接展示答案文本
  options?: SurveyOption[] // 当前有效的选项
  rows?: SurveyAxis[] // 当前有效的矩阵行
  errors?: SurveyAnswerError[] // 本题的校验错误
  labelId?: string // 题干元素编号，用于无障碍标签
  formula?: string | null // 公式题的计算值
  child?: boolean // 是否为子表单的子题
}

/** 选择面板的选项；用 type 才能直接传给 ElCascader，interface 缺少隐式索引签名 */
export type SurveySheetOption = {
  value: string // 选项值
  label: string // 文案
  tip?: string // 补充提示，如余量
  disabled?: boolean // 是否不可选
  exclusive?: boolean // 是否与其它选项互斥
  children?: SurveySheetOption[] // 下级选项
}

/** 答题卡的题目 */
export interface SurveyAnswerSheetItem {
  key: string // 题目 Key
  number: number // 题号
  title: string // 题目标题，纯文本
  answered: boolean // 是否已作答
  missing: boolean // 是否必答未填
}
