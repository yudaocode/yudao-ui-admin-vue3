import type {
  SurveyAxis,
  SurveyFileAnswer,
  SurveyOption,
  SurveyQuestion
} from '@/api/survey/schema'
import type { SurveyAnswerError, SurveySlot } from '../schema'

/** 渲染模式：填写、预览、只读回看、修改已提交的答卷 */
export type SurveyRendererMode = 'fill' | 'preview' | 'readonly' | 'edit'

/** 字段权限，参见 SurveyPublicQueryFieldPermissionEnum 枚举 */
export type SurveyFieldPermission = 0 | 1 | 2

/** 名额余量 */
export interface SurveyQuota extends SurveySlot {
  remain: number | null // 余量，为空表示不展示
  full: boolean // 是否已满
  expired: boolean // 预约时段是否已截止
}

/** 地区节点；用 type 的原因同 SurveySheetOption */
export type SurveyAreaNode = {
  id: number | string // 行政码
  name: string // 名称
  children?: SurveyAreaNode[] // 下级地区
}

/** 上传填报文件 */
export type SurveyUploadFile = (questionKey: string, file: File) => Promise<SurveyFileAnswer>

/** 加载省市区 */
export type SurveyAreaLoader = () => Promise<SurveyAreaNode[]>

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
