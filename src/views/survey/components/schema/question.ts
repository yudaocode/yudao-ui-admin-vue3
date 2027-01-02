import type { SurveyAxis, SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { parseNumber, roundNumber } from '@/utils'
import {
  SurveyCellTypeEnum,
  SurveyLogicOperatorEnum,
  SurveyOptionSourceEnum,
  SurveyQuestionTypeEnum,
  SurveyRandomNumberRuleEnum
} from '@/utils/constants'

/** 共享组件名，共 18 个 */
export type SurveyComponentName =
  | 'SurveyInput'
  | 'SurveyColor'
  | 'SurveyMultiBlank'
  | 'SurveyChoice'
  | 'SurveyHotspot'
  | 'SurveySelect'
  | 'SurveyRate'
  | 'SurveySort'
  | 'SurveyDateTime'
  | 'SurveyMatrix'
  | 'SurveySubform'
  | 'SurveyBooking'
  | 'SurveyFormula'
  | 'SurveyUpload'
  | 'SurveySignature'
  | 'SurveyLocation'
  | 'SurveyRandomNumber'
  | 'SurveyStatic'

/** 题型分组 */
export type SurveyQuestionGroup =
  'text' | 'choice' | 'score' | 'datetime' | 'matrix' | 'advanced' | 'layout'

/** Key 生成函数，入参为前缀 */
export type SurveyKeyFactory = (prefix: string) => string

/** 题型注册信息 */
export interface SurveyQuestionTypeMeta {
  type: string // 题型，参见 SurveyQuestionTypeEnum 枚举
  name: string // 名称
  component: SurveyComponentName // 共享组件
  group: SurveyQuestionGroup // 分组
  icon: string // 图标
  answerable: boolean // 是否可答
  quotable: boolean // 是否可设名额
  logicable: boolean // 是否可作为逻辑条件
  formulable: boolean // 是否可被公式引用（含只能引用子项的题型）
  pipeable: boolean // 是否可被 Piping 引用
  pii: boolean // 是否个人敏感信息，禁止公开统计
  factory: (createKey?: SurveyKeyFactory) => SurveyQuestion // 创建默认题目
}

export const SURVEY_MAX_DYNAMIC_ROWS = 50 // 自增矩阵、子表单的行数上限

export const SURVEY_MAX_SUBFORM_CHILDREN = 20 // 子表单的子题数上限

export const SURVEY_MAX_CASCADER_DEPTH = 4 // 级联最大层数

export const SURVEY_MAX_UPLOAD_COUNT = 9 // 单题最大文件数

export const SURVEY_MAX_OPTION_DESCRIPTION_LENGTH = 200 // 选项说明的最大字数

export const SURVEY_MAX_COLOR_PRESETS = 12 // 颜色选择题预设色板的最大数量

export const SURVEY_MAX_CAROUSEL_IMAGES = 10 // 图片轮播的最大图片数

export const SURVEY_MAX_CAROUSEL_CAPTION_LENGTH = 100 // 轮播图片说明的最大字数

export const SURVEY_PROP_QUOTA_FULL_TEXT = 'quotaFullText' // 满额提示文案的属性名

export const SURVEY_MAX_QUOTA_FULL_TEXT_LENGTH = 60 // 满额提示文案的最大字数

export const SURVEY_DEFAULT_QUOTA_FULL_TEXT = '已满' // 没有设置满额提示文案时的默认文案

export const SURVEY_CAROUSEL_INTERVAL = { min: 2, max: 30, default: 4 } // 图片轮播的切换间隔，单位秒

export const SURVEY_CAROUSEL_HEIGHT = { min: 120, max: 600, default: 260 } // 图片轮播的高度，单位像素

export const SURVEY_RANDOM_NUMBER_LENGTH = { min: 4, max: 12, default: 6 } // 随机编号中随机部分的位数

export const SURVEY_NUMBER_MAX_SCALE = 4 // 小数位数上限，对应 decimal(18,4)

const STORABLE_LIMIT = 1e14 // 绝对值须小于它，对应 decimal(18,4)

export const SURVEY_QUESTION_GROUPS: { key: SurveyQuestionGroup; name: string }[] = [
  { key: 'text', name: '文本输入' },
  { key: 'choice', name: '选择' },
  { key: 'score', name: '评分排序' },
  { key: 'datetime', name: '日期时间' },
  { key: 'matrix', name: '矩阵' },
  { key: 'advanced', name: '高级' },
  { key: 'layout', name: '版式' }
]

export const SURVEY_SINGLE_CHOICE_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.IMAGE_RADIO,
  SurveyQuestionTypeEnum.BOOLEAN,
  SurveyQuestionTypeEnum.SELECT_RADIO
]

export const SURVEY_MULTI_CHOICE_TYPES: string[] = [
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.IMAGE_CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX
]

export const SURVEY_TEXT_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  SurveyQuestionTypeEnum.INPUT_MOBILE,
  SurveyQuestionTypeEnum.INPUT_EMAIL,
  SurveyQuestionTypeEnum.INPUT_ID_CARD
] // 答案为单个文本的题型

export const SURVEY_BLANK_TYPES: string[] = [
  SurveyQuestionTypeEnum.MULTI_BLANK,
  SurveyQuestionTypeEnum.HORZ_BLANK
] // 由多个填空项组成的题型

export const SURVEY_NUMBER_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.RATE,
  SurveyQuestionTypeEnum.SCALE,
  SurveyQuestionTypeEnum.NPS,
  SurveyQuestionTypeEnum.SLIDER
] // 答案为单个数值的题型，不含公式

export const SURVEY_SCORE_CONFIG_TYPES: string[] = [
  SurveyQuestionTypeEnum.RATE,
  SurveyQuestionTypeEnum.NPS
] // 可设置分值释义与追问的题型，答案可带补充说明

export const SURVEY_DATE_TYPES: string[] = [
  SurveyQuestionTypeEnum.DATE,
  SurveyQuestionTypeEnum.DATE_RANGE,
  SurveyQuestionTypeEnum.TIME
] // 答案为日期或时间的题型

export const SURVEY_DEFAULT_VALUE_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.SLIDER,
  SurveyQuestionTypeEnum.RATE,
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX,
  SurveyQuestionTypeEnum.DATE,
  SurveyQuestionTypeEnum.TIME,
  SurveyQuestionTypeEnum.COLOR
] // 可设置默认值的题型，只用于顶层题目

export const SURVEY_MEMBER_TYPES: string[] = [
  SurveyQuestionTypeEnum.USER_SELECT,
  SurveyQuestionTypeEnum.DEPT_SELECT
] // 答案为成员或部门的题型，仅限内部员工问卷

export const SURVEY_GENERATED_TYPES: string[] = [
  SurveyQuestionTypeEnum.FORMULA,
  SurveyQuestionTypeEnum.RANDOM_NUMBER
] // 答案由系统产生的题型，不能填写，也不能设为必填

export const SURVEY_VOTE_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.IMAGE_RADIO,
  SurveyQuestionTypeEnum.IMAGE_CHECKBOX
] // 作答页可展示实时票数的题型

export const SURVEY_OPTION_DESCRIPTION_TYPES = SURVEY_VOTE_TYPES // 静态选项可设置补充说明的题型

export const SURVEY_MATRIX_CHOICE_TYPES: string[] = [
  SurveyQuestionTypeEnum.MATRIX_RADIO,
  SurveyQuestionTypeEnum.MATRIX_CHECKBOX
] // 每行从列中选择的矩阵

export const SURVEY_MATRIX_NUMBER_TYPES: string[] = [
  SurveyQuestionTypeEnum.MATRIX_SCALE,
  SurveyQuestionTypeEnum.MATRIX_RATE,
  SurveyQuestionTypeEnum.MATRIX_SLIDER
] // 每行答案为单个数值的矩阵

export const SURVEY_SUBFORM_CHILD_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.INPUT_MOBILE,
  SurveyQuestionTypeEnum.INPUT_EMAIL,
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.DATE,
  SurveyQuestionTypeEnum.TIME
] // 子表单允许的子题

export const SURVEY_CONVERTIBLE_CHOICE_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.IMAGE_RADIO,
  SurveyQuestionTypeEnum.IMAGE_CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX
] // 选项可以互相沿用的选择题；判断题的选项固定，图片热点的选项带有坐标，均不包含

export const SURVEY_CARRY_SOURCE_TYPES: string[] = [
  ...SURVEY_CONVERTIBLE_CHOICE_TYPES,
  SurveyQuestionTypeEnum.IMAGE_HOTSPOT
] // show_options 允许的源题

export const SURVEY_CARRY_OPTION_TARGET_TYPES: string[] = [
  ...SURVEY_CONVERTIBLE_CHOICE_TYPES,
  SurveyQuestionTypeEnum.SORT,
  SurveyQuestionTypeEnum.PROPORTION
] // show_options 作用于选项时允许的目标题

export const SURVEY_SHUFFLE_OPTION_TYPES = SURVEY_CARRY_OPTION_TARGET_TYPES // 允许选项随机排序的题型，不含判断、图片热点与级联

export const SURVEY_DYNAMIC_OPTION_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX
] // 选项可以来自系统字典或外部接口的题型，子表单的子题同样适用；级联另外支持外部接口

export const SURVEY_SET_VALUE_TYPES: string[] = [
  ...SURVEY_SINGLE_CHOICE_TYPES,
  ...SURVEY_MULTI_CHOICE_TYPES,
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  ...SURVEY_NUMBER_TYPES
] // set_value 允许的目标题

export const SURVEY_CROSS_QUOTA_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX
] // 可设置交叉配额的题型

export const SURVEY_FIXED_MATRIX_TYPES: string[] = [
  ...SURVEY_MATRIX_CHOICE_TYPES,
  ...SURVEY_MATRIX_NUMBER_TYPES,
  SurveyQuestionTypeEnum.MATRIX_INPUT,
  SurveyQuestionTypeEnum.MATRIX_NUMBER,
  SurveyQuestionTypeEnum.MATRIX_SELECT,
  SurveyQuestionTypeEnum.MATRIX_MIXED
] // 固定行的矩阵，不含自增矩阵

export const SURVEY_CARRY_ROW_TARGET_TYPES = SURVEY_FIXED_MATRIX_TYPES // show_options 作用于矩阵行时允许的目标题

export const SURVEY_CHOICE_CELL_TYPES: string[] = [
  SurveyCellTypeEnum.SELECT,
  SurveyCellTypeEnum.RADIO,
  SurveyCellTypeEnum.CHECKBOX
] // 从选项中选择的单元格类型

const KEY_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** 生成 Key：前缀 + 8 位小写字母数字 */
export function createSurveyKey(prefix = 'q_'): string {
  let result = prefix
  for (let i = 0; i < 8; i++) {
    result += KEY_CHARS.charAt(Math.floor(Math.random() * KEY_CHARS.length))
  }
  return result
}

/** 创建选项 */
export function createSurveyOption(
  label: string,
  createKey: SurveyKeyFactory = createSurveyKey
): SurveyOption {
  return {
    key: createKey('o_'),
    label
  }
}

/** 创建矩阵行、矩阵列或填空项 */
export function createSurveyAxis(
  label: string,
  prefix: 'r_' | 'c_' | 'b_',
  type?: string,
  createKey: SurveyKeyFactory = createSurveyKey
): SurveyAxis {
  const axis: SurveyAxis = { key: createKey(prefix), label }
  if (type) {
    axis.type = type
    if (SURVEY_CHOICE_CELL_TYPES.includes(type)) {
      axis.options = [
        createSurveyOption('选项 1', createKey),
        createSurveyOption('选项 2', createKey)
      ]
    }
  }
  return axis
}

type QuestionBuilder = (createKey: SurveyKeyFactory) => Partial<SurveyQuestion>

/** 构建选项列表 */
function options(...labels: string[]): QuestionBuilder {
  return (createKey) => ({ options: labels.map((label) => createSurveyOption(label, createKey)) })
}

/** 构建矩阵行列 */
function matrix(
  cols: (createKey: SurveyKeyFactory) => SurveyAxis[] | undefined,
  props?: Record<string, any>
): QuestionBuilder {
  return (createKey) => {
    const result: Partial<SurveyQuestion> = {
      rows: ['行 1', '行 2'].map((label) => createSurveyAxis(label, 'r_', undefined, createKey))
    }
    const colList = cols(createKey)
    if (colList) {
      result.cols = colList
    }
    if (props) {
      result.props = { ...props }
    }
    return result
  }
}

/** 构建普通矩阵列 */
function matrixCols(type?: string): (createKey: SurveyKeyFactory) => SurveyAxis[] {
  return (createKey) =>
    ['列 1', '列 2'].map((label) => createSurveyAxis(label, 'c_', type, createKey))
}

/** 构建组合矩阵列 */
function mixedCols(createKey: SurveyKeyFactory): SurveyAxis[] {
  return [
    createSurveyAxis('文本列', 'c_', SurveyCellTypeEnum.TEXT, createKey),
    createSurveyAxis('数字列', 'c_', SurveyCellTypeEnum.NUMBER, createKey),
    createSurveyAxis('下拉列', 'c_', SurveyCellTypeEnum.SELECT, createKey)
  ]
}

interface TypeFlags {
  quotable?: boolean
  logicable?: boolean
  formulable?: boolean
  pipeable?: boolean
  pii?: boolean
  answerable?: boolean
}

/** 定义题型 */
function define(
  type: string,
  name: string,
  component: SurveyComponentName,
  group: SurveyQuestionGroup,
  icon: string,
  flags: TypeFlags,
  build?: QuestionBuilder
): SurveyQuestionTypeMeta {
  const answerable = flags.answerable !== false
  return {
    type,
    name,
    component,
    group,
    icon,
    answerable,
    quotable: !!flags.quotable,
    logicable: flags.logicable ?? answerable,
    formulable: !!flags.formulable,
    pipeable: !!flags.pipeable,
    pii: !!flags.pii,
    factory: (createKey = createSurveyKey) => {
      const question: SurveyQuestion = { key: createKey('q_'), type, title: name }
      if (answerable && !SURVEY_GENERATED_TYPES.includes(type)) {
        question.required = false
      }
      return Object.assign(question, build?.(createKey))
    }
  }
}

export const SURVEY_QUESTION_TYPES: SurveyQuestionTypeMeta[] = [
  define(SurveyQuestionTypeEnum.INPUT_TEXT, '单行文本', 'SurveyInput', 'text', 'ep:edit', {
    pipeable: true
  }),
  define(SurveyQuestionTypeEnum.INPUT_TEXTAREA, '多行文本', 'SurveyInput', 'text', 'ep:document', {
    pipeable: true
  }),
  define(
    SurveyQuestionTypeEnum.INPUT_NUMBER,
    '数字',
    'SurveyInput',
    'text',
    'ep:odometer',
    { pipeable: true, formulable: true },
    () => ({ props: { precision: 0 } })
  ),
  define(SurveyQuestionTypeEnum.INPUT_MOBILE, '手机号', 'SurveyInput', 'text', 'ep:iphone', {
    pipeable: true,
    pii: true
  }),
  define(SurveyQuestionTypeEnum.INPUT_EMAIL, '邮箱', 'SurveyInput', 'text', 'ep:message', {
    pipeable: true,
    pii: true
  }),
  define(SurveyQuestionTypeEnum.INPUT_ID_CARD, '身份证', 'SurveyInput', 'text', 'ep:postcard', {
    pipeable: true,
    pii: true
  }),
  define(
    SurveyQuestionTypeEnum.COLOR,
    '颜色选择',
    'SurveyColor',
    'text',
    'ep:brush',
    { pipeable: true },
    () => ({ props: { presets: [] } })
  ),
  define(
    SurveyQuestionTypeEnum.MULTI_BLANK,
    '多项填空',
    'SurveyMultiBlank',
    'text',
    'ep:tickets',
    { formulable: true },
    (createKey) => ({
      blanks: ['填空 1', '填空 2'].map((label) =>
        createSurveyAxis(label, 'b_', SurveyCellTypeEnum.TEXT, createKey)
      )
    })
  ),
  define(
    SurveyQuestionTypeEnum.HORZ_BLANK,
    '横向填空',
    'SurveyMultiBlank',
    'text',
    'ep:edit-pen',
    { formulable: true },
    (createKey) => ({
      blanks: ['姓名', '年龄'].map((label, index) =>
        createSurveyAxis(
          label,
          'b_',
          index === 0 ? SurveyCellTypeEnum.TEXT : SurveyCellTypeEnum.NUMBER,
          createKey
        )
      ),
      props: { template: '我叫 ___ ，今年 ___ 岁' }
    })
  ),
  define(
    SurveyQuestionTypeEnum.RADIO,
    '单选',
    'SurveyChoice',
    'choice',
    'ep:circle-check',
    { quotable: true, pipeable: true },
    options('选项 1', '选项 2')
  ),
  define(
    SurveyQuestionTypeEnum.CHECKBOX,
    '多选',
    'SurveyChoice',
    'choice',
    'ep:finished',
    { quotable: true, pipeable: true },
    options('选项 1', '选项 2', '选项 3')
  ),
  define(
    SurveyQuestionTypeEnum.IMAGE_RADIO,
    '图片单选',
    'SurveyChoice',
    'choice',
    'ep:picture',
    { quotable: true, pipeable: true },
    options('图片 1', '图片 2')
  ),
  define(
    SurveyQuestionTypeEnum.IMAGE_CHECKBOX,
    '图片多选',
    'SurveyChoice',
    'choice',
    'ep:picture-filled',
    { quotable: true, pipeable: true },
    options('图片 1', '图片 2', '图片 3')
  ),
  define(
    SurveyQuestionTypeEnum.IMAGE_HOTSPOT,
    '图片热点',
    'SurveyHotspot',
    'choice',
    'ep:aim',
    { quotable: true, pipeable: true },
    () => ({ options: [], props: { image: '', multiple: false } })
  ),
  define(
    SurveyQuestionTypeEnum.BOOLEAN,
    '判断',
    'SurveyChoice',
    'choice',
    'ep:switch',
    { pipeable: true },
    options('是', '否')
  ),
  define(
    SurveyQuestionTypeEnum.SELECT_RADIO,
    '下拉单选',
    'SurveySelect',
    'choice',
    'ep:arrow-down',
    { quotable: true, pipeable: true },
    options('选项 1', '选项 2')
  ),
  define(
    SurveyQuestionTypeEnum.SELECT_CHECKBOX,
    '下拉多选',
    'SurveySelect',
    'choice',
    'ep:list',
    { quotable: true, pipeable: true },
    options('选项 1', '选项 2', '选项 3')
  ),
  define(
    SurveyQuestionTypeEnum.CASCADER,
    '级联',
    'SurveySelect',
    'choice',
    'ep:share',
    { pipeable: true },
    (createKey) => ({
      options: ['一级 1', '一级 2'].map((label) => ({
        ...createSurveyOption(label, createKey),
        children: [createSurveyOption('二级 1', createKey), createSurveyOption('二级 2', createKey)]
      }))
    })
  ),
  define(
    SurveyQuestionTypeEnum.ADDRESS,
    '省市区',
    'SurveySelect',
    'choice',
    'ep:location-information',
    { pipeable: true },
    () => ({ props: { level: 3, detail: false } })
  ),
  define(
    SurveyQuestionTypeEnum.RATE,
    '星级评分',
    'SurveyRate',
    'score',
    'ep:star',
    { formulable: true, pipeable: true },
    () => ({ props: { max: 5, allowHalf: false } })
  ),
  define(
    SurveyQuestionTypeEnum.SCALE,
    '量表',
    'SurveyRate',
    'score',
    'ep:data-line',
    { formulable: true, pipeable: true },
    () => ({ props: { min: 1, max: 5, lowText: '非常不满意', highText: '非常满意' } })
  ),
  define(
    SurveyQuestionTypeEnum.NPS,
    'NPS',
    'SurveyRate',
    'score',
    'ep:trend-charts',
    { formulable: true, pipeable: true },
    () => ({ props: { lowText: '完全不推荐', highText: '非常愿意推荐' } })
  ),
  define(
    SurveyQuestionTypeEnum.SLIDER,
    '滑块',
    'SurveyRate',
    'score',
    'ep:operation',
    { formulable: true, pipeable: true },
    () => ({ props: { min: 0, max: 100, step: 1 } })
  ),
  define(
    SurveyQuestionTypeEnum.SORT,
    '排序',
    'SurveySort',
    'score',
    'ep:sort',
    {},
    options('选项 1', '选项 2', '选项 3')
  ),
  define(
    SurveyQuestionTypeEnum.PROPORTION,
    '比重',
    'SurveySort',
    'score',
    'ep:pie-chart',
    { formulable: true },
    options('选项 1', '选项 2', '选项 3')
  ),
  define(SurveyQuestionTypeEnum.DATE, '日期', 'SurveyDateTime', 'datetime', 'ep:calendar', {
    pipeable: true
  }),
  define(SurveyQuestionTypeEnum.TIME, '时间', 'SurveyDateTime', 'datetime', 'ep:clock', {
    pipeable: true
  }),
  define(SurveyQuestionTypeEnum.DATE_RANGE, '日期区间', 'SurveyDateTime', 'datetime', 'ep:date', {
    pipeable: true
  }),
  define(
    SurveyQuestionTypeEnum.MATRIX_RADIO,
    '矩阵单选',
    'SurveyMatrix',
    'matrix',
    'ep:grid',
    { quotable: true },
    matrix(matrixCols())
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_CHECKBOX,
    '矩阵多选',
    'SurveyMatrix',
    'matrix',
    'ep:menu',
    { quotable: true },
    matrix(matrixCols())
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_SCALE,
    '矩阵量表',
    'SurveyMatrix',
    'matrix',
    'ep:histogram',
    { formulable: true },
    matrix(() => undefined, { min: 1, max: 5 })
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_RATE,
    '矩阵评分',
    'SurveyMatrix',
    'matrix',
    'ep:star-filled',
    { formulable: true },
    matrix(() => undefined, { max: 5 })
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_SLIDER,
    '矩阵滑块',
    'SurveyMatrix',
    'matrix',
    'ep:set-up',
    { formulable: true },
    matrix(() => undefined, { min: 0, max: 100, step: 1 })
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_INPUT,
    '矩阵填空',
    'SurveyMatrix',
    'matrix',
    'ep:memo',
    {},
    matrix(matrixCols())
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_NUMBER,
    '矩阵数值',
    'SurveyMatrix',
    'matrix',
    'ep:data-analysis',
    { formulable: true },
    matrix(matrixCols(), { precision: 0 })
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_SELECT,
    '矩阵下拉',
    'SurveyMatrix',
    'matrix',
    'ep:filter',
    {},
    (createKey) => ({
      ...matrix(matrixCols())(createKey),
      ...options('选项 1', '选项 2')(createKey)
    })
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_MIXED,
    '矩阵组合',
    'SurveyMatrix',
    'matrix',
    'ep:data-board',
    { formulable: true },
    matrix(mixedCols)
  ),
  define(
    SurveyQuestionTypeEnum.MATRIX_AUTO,
    '自增矩阵',
    'SurveyMatrix',
    'matrix',
    'ep:circle-plus',
    { formulable: true },
    (createKey) => ({ cols: mixedCols(createKey), props: { minRows: 1, maxRows: 10 } })
  ),
  define(
    SurveyQuestionTypeEnum.SUBFORM,
    '子表单',
    'SurveySubform',
    'advanced',
    'ep:files',
    { formulable: true },
    (createKey) => ({
      children: [
        {
          key: createKey('q_'),
          type: SurveyQuestionTypeEnum.INPUT_TEXT,
          title: '姓名',
          required: true
        },
        {
          key: createKey('q_'),
          type: SurveyQuestionTypeEnum.RADIO,
          title: '性别',
          required: false,
          ...options('男', '女')(createKey)
        }
      ],
      props: { minRows: 1, maxRows: 10 }
    })
  ),
  define(
    SurveyQuestionTypeEnum.BOOKING,
    '预约时段',
    'SurveyBooking',
    'advanced',
    'ep:timer',
    { quotable: true, pipeable: true },
    () => ({ props: { closeBeforeMinutes: 0, showRemain: true } })
  ),
  define(
    SurveyQuestionTypeEnum.FORMULA,
    '公式',
    'SurveyFormula',
    'advanced',
    'ep:cpu',
    { formulable: true, pipeable: true },
    () => ({ props: { expression: '', precision: 2 } })
  ),
  define(
    SurveyQuestionTypeEnum.UPLOAD,
    '文件上传',
    'SurveyUpload',
    'advanced',
    'ep:upload',
    {},
    () => ({
      props: { uploadKind: 'file', maxCount: 1, accept: [] }
    })
  ),
  define(
    SurveyQuestionTypeEnum.SIGNATURE,
    '手写签名',
    'SurveySignature',
    'advanced',
    'ep:edit-pen',
    {}
  ),
  define(
    SurveyQuestionTypeEnum.LOCATION,
    '地理定位',
    'SurveyLocation',
    'advanced',
    'ep:map-location',
    {}
  ),
  define(
    SurveyQuestionTypeEnum.USER_SELECT,
    '成员选择',
    'SurveySelect',
    'advanced',
    'ep:user',
    { pipeable: true },
    () => ({ props: { multiple: false } })
  ),
  define(
    SurveyQuestionTypeEnum.DEPT_SELECT,
    '部门选择',
    'SurveySelect',
    'advanced',
    'ep:office-building',
    { pipeable: true },
    () => ({ props: { multiple: false } })
  ),
  define(
    SurveyQuestionTypeEnum.RANDOM_NUMBER,
    '随机编号',
    'SurveyRandomNumber',
    'advanced',
    'ep:key',
    { logicable: false },
    () => ({
      props: {
        ruleType: SurveyRandomNumberRuleEnum.DATE_RANDOM,
        length: SURVEY_RANDOM_NUMBER_LENGTH.default,
        showOnResult: true
      }
    })
  ),
  define(
    SurveyQuestionTypeEnum.DESCRIPTION,
    '图文说明',
    'SurveyStatic',
    'layout',
    'ep:info-filled',
    { answerable: false },
    () => ({ title: '', props: { content: '请输入说明内容', divider: false } })
  ),
  define(
    SurveyQuestionTypeEnum.CAROUSEL,
    '图片轮播',
    'SurveyStatic',
    'layout',
    'ep:film',
    { answerable: false },
    () => ({
      title: '',
      props: {
        images: [],
        autoplay: true,
        interval: SURVEY_CAROUSEL_INTERVAL.default,
        height: SURVEY_CAROUSEL_HEIGHT.default
      }
    })
  ),
  define(
    SurveyQuestionTypeEnum.PAGE_BREAK,
    '分页符',
    'SurveyStatic',
    'layout',
    'ep:scissor',
    { answerable: false },
    () => ({ title: '' })
  )
]

const TYPE_META_MAP = new Map(SURVEY_QUESTION_TYPES.map((meta) => [meta.type, meta]))

/** 获取题型注册信息 */
export function getQuestionTypeMeta(type: string): SurveyQuestionTypeMeta | undefined {
  return TYPE_META_MAP.get(type)
}

/** 是否为可答题型 */
export function isAnswerable(type: string): boolean {
  return !!TYPE_META_MAP.get(type)?.answerable
}

/** 是否为选择类题型，答案形态为 { keys, texts } */
export function isChoiceType(type: string): boolean {
  return (
    SURVEY_SINGLE_CHOICE_TYPES.includes(type) ||
    SURVEY_MULTI_CHOICE_TYPES.includes(type) ||
    type === SurveyQuestionTypeEnum.IMAGE_HOTSPOT
  )
}

/** 是否为可以多选的选择题；图片热点由 multiple 属性决定 */
export function isMultiChoice(question: SurveyQuestion): boolean {
  return question.type === SurveyQuestionTypeEnum.IMAGE_HOTSPOT
    ? question.props?.multiple === true
    : SURVEY_MULTI_CHOICE_TYPES.includes(question.type)
}

/** 是否为只能单选的选择题；图片热点由 multiple 属性决定 */
export function isSingleChoice(question: SurveyQuestion): boolean {
  return isChoiceType(question.type) && !isMultiChoice(question)
}

/** 是否为数值题，含公式 */
export function isNumberType(type: string): boolean {
  return type === SurveyQuestionTypeEnum.FORMULA || SURVEY_NUMBER_TYPES.includes(type)
}

/** 选项是否来自系统字典或外部接口；此时选项 Key 是外部的原值，不能改写，也不能手工增删选项 */
export function isDynamicOption(question: SurveyQuestion): boolean {
  const { optionSource, type } = question
  if (type === SurveyQuestionTypeEnum.CASCADER) {
    return optionSource === SurveyOptionSourceEnum.HTTP
  }
  return (
    SURVEY_DYNAMIC_OPTION_TYPES.includes(type) &&
    (optionSource === SurveyOptionSourceEnum.DICT || optionSource === SurveyOptionSourceEnum.HTTP)
  )
}

/** 手机号题是否需要短信验证码校验；只支持顶层题目，子表单的子题不生效 */
export function isSmsVerified(question: SurveyQuestion): boolean {
  return question.type === SurveyQuestionTypeEnum.INPUT_MOBILE && question.props?.verifySms === true
}

/** 是否为固定行的矩阵，不含自增矩阵 */
export function isFixedMatrixType(type: string): boolean {
  return SURVEY_FIXED_MATRIX_TYPES.includes(type)
}

/** 创建题目 */
export function createQuestion(
  type: string,
  createKey: SurveyKeyFactory = createSurveyKey
): SurveyQuestion {
  const meta = TYPE_META_MAP.get(type)
  if (!meta) {
    throw new Error(`未知题型：${type}`)
  }
  return meta.factory(createKey)
}

const SET_OPERATORS: string[] = [
  SurveyLogicOperatorEnum.EQ,
  SurveyLogicOperatorEnum.NE,
  SurveyLogicOperatorEnum.IN,
  SurveyLogicOperatorEnum.NOT_IN,
  SurveyLogicOperatorEnum.CONTAINS,
  SurveyLogicOperatorEnum.NOT_CONTAINS
]
const NUMBER_OPERATORS: string[] = [
  SurveyLogicOperatorEnum.EQ,
  SurveyLogicOperatorEnum.NE,
  SurveyLogicOperatorEnum.IN,
  SurveyLogicOperatorEnum.NOT_IN,
  SurveyLogicOperatorEnum.GT,
  SurveyLogicOperatorEnum.GTE,
  SurveyLogicOperatorEnum.LT,
  SurveyLogicOperatorEnum.LTE,
  SurveyLogicOperatorEnum.BETWEEN
]
const ANSWER_OPERATORS: string[] = [
  SurveyLogicOperatorEnum.ANSWERED,
  SurveyLogicOperatorEnum.NOT_ANSWERED
]

/** 单元格、填空项支持的操作符，不存在时返回空数组 */
function getCellOperators(question: SurveyQuestion, axis?: SurveyAxis): string[] {
  if (!axis) {
    return []
  }
  const type = getCellType(question, axis)
  return type === SurveyCellTypeEnum.NUMBER || type === SurveyCellTypeEnum.DATE
    ? NUMBER_OPERATORS
    : SET_OPERATORS
}

/**
 * 获取条件可用的操作符
 *
 * @param question 条件题
 * @param rowKey 矩阵行 Key
 * @param columnKey 矩阵列、填空项、比重或排序选项 Key
 */
export function getLogicOperators(
  question: SurveyQuestion,
  rowKey?: string,
  columnKey?: string
): string[] {
  if (!TYPE_META_MAP.get(question.type)?.logicable) {
    return []
  }
  const operators = getValueOperators(question, rowKey, columnKey)
  return [...operators, ...ANSWER_OPERATORS]
}

/** 获取比较类操作符，不含是否已答 */
function getValueOperators(
  question: SurveyQuestion,
  rowKey?: string,
  columnKey?: string
): string[] {
  const type = question.type
  if (
    isChoiceType(type) ||
    type === SurveyQuestionTypeEnum.CASCADER ||
    type === SurveyQuestionTypeEnum.ADDRESS
  ) {
    return SET_OPERATORS
  }
  if (SURVEY_NUMBER_TYPES.includes(type) || type === SurveyQuestionTypeEnum.FORMULA) {
    return NUMBER_OPERATORS
  }
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_TEXT:
    case SurveyQuestionTypeEnum.INPUT_TEXTAREA:
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
    case SurveyQuestionTypeEnum.COLOR:
      return SET_OPERATORS
    case SurveyQuestionTypeEnum.DATE:
    case SurveyQuestionTypeEnum.TIME:
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return NUMBER_OPERATORS
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return getCellOperators(question, findByKey(question.blanks, columnKey || rowKey))
    case SurveyQuestionTypeEnum.SORT:
    case SurveyQuestionTypeEnum.PROPORTION:
      return columnKey || rowKey ? NUMBER_OPERATORS : []
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return rowKey ? SET_OPERATORS : []
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return rowKey ? NUMBER_OPERATORS : []
    case SurveyQuestionTypeEnum.MATRIX_INPUT:
    case SurveyQuestionTypeEnum.MATRIX_NUMBER:
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
    case SurveyQuestionTypeEnum.MATRIX_MIXED:
      return rowKey ? getCellOperators(question, findByKey(question.cols, columnKey)) : []
    default:
      return []
  }
}

// ========== 属性、选项与行列 ==========

/** 读取题型属性 */
export function getProp(question: SurveyQuestion, name: string): any {
  return question.props?.[name]
}

/** 读取数值属性 */
export function getNumberProp(question: SurveyQuestion, name: string): number | null {
  return parseNumber(getProp(question, name))
}

/** 读取整数属性，截去小数并消除负零；缺省或非数字时返回默认值 */
export function getIntProp(question: SurveyQuestion, name: string, defaultValue: number): number {
  const value = getNumberProp(question, name)
  return value === null ? defaultValue : Math.trunc(value) + 0
}

/** 获取 Key 列表 */
export function getKeys(items?: { key: string }[] | null): string[] {
  return (items ?? []).map((item) => item.key)
}

/** 获取选项及其全部下级的 Key */
export function getNestedKeys(options?: SurveyOption[]): string[] {
  return (options ?? []).flatMap((option) => [option.key, ...getNestedKeys(option.children)])
}

/** 按 Key 查找选项、行列或题目 */
export function findByKey<T extends { key: string }>(
  items: T[] | null | undefined,
  key?: string | null
): T | undefined {
  return key ? items?.find((item) => item.key === key) : undefined
}

/** 获取单元格选项；矩阵下拉的列没有自己的选项时，用题目的公共选项 */
export function getCellOptions(question: SurveyQuestion, col: SurveyAxis): SurveyOption[] {
  if (col.options?.length) {
    return col.options
  }
  return question.type === SurveyQuestionTypeEnum.MATRIX_SELECT ? (question.options ?? []) : []
}

/** 获取单元格类型 */
export function getCellType(question: SurveyQuestion, axis: SurveyAxis): string {
  switch (question.type) {
    case SurveyQuestionTypeEnum.MATRIX_NUMBER:
      return SurveyCellTypeEnum.NUMBER
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
      return SurveyCellTypeEnum.SELECT
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return axis.type === SurveyCellTypeEnum.NUMBER
        ? SurveyCellTypeEnum.NUMBER
        : SurveyCellTypeEnum.TEXT
    case SurveyQuestionTypeEnum.MATRIX_MIXED:
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
      return axis.type ?? SurveyCellTypeEnum.TEXT
    default:
      return SurveyCellTypeEnum.TEXT
  }
}

// ========== 数值规则 ==========

/** 数值取值规则，供校验与测评理论分共用 */
export interface SurveyNumberRule {
  min: number | null // 最小值，为空表示不限
  max: number | null // 最大值，为空表示不限
  scale: number // 小数位数
  step: number | null // 步长，从 stepBase 起算；为空表示不限
  stepBase: number // 步长起点
}

/** 获取题目的数值规则；不是数值题时返回不限范围的规则 */
export function getNumberRule(question: SurveyQuestion): SurveyNumberRule {
  const rule: SurveyNumberRule = {
    min: null,
    max: null,
    scale: SURVEY_NUMBER_MAX_SCALE,
    step: null,
    stepBase: 0
  }
  const read = (name: string) => getNumberProp(question, name)
  switch (question.type) {
    case SurveyQuestionTypeEnum.INPUT_NUMBER:
    case SurveyQuestionTypeEnum.MATRIX_NUMBER: {
      const precision = Math.trunc(read('precision') ?? SURVEY_NUMBER_MAX_SCALE)
      return {
        ...rule,
        min: read('min'),
        max: read('max'),
        scale: Math.max(0, Math.min(SURVEY_NUMBER_MAX_SCALE, precision))
      }
    }
    case SurveyQuestionTypeEnum.RATE:
    case SurveyQuestionTypeEnum.MATRIX_RATE: {
      const step = question.props?.allowHalf === true ? 0.5 : 1
      return {
        ...rule,
        min: step,
        max: read('max') ?? 5,
        step
      }
    }
    case SurveyQuestionTypeEnum.SCALE:
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
      return {
        ...rule,
        min: read('min') ?? 1,
        max: read('max') ?? 5,
        step: 1
      }
    case SurveyQuestionTypeEnum.NPS:
      return {
        ...rule,
        min: read('min') ?? 0,
        max: read('max') ?? 10,
        step: 1
      }
    case SurveyQuestionTypeEnum.SLIDER:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER: {
      const min = read('min') ?? 0
      const step = read('step') ?? 1
      return {
        ...rule,
        min,
        max: read('max') ?? 100,
        step: step > 0 ? step : null,
        stepBase: min
      }
    }
    default:
      return rule
  }
}

/** 保留 4 位小数后，是否在 decimal(18,4) 可存范围内 */
export function isStorableNumber(value: number): boolean {
  return Math.abs(roundNumber(value, SURVEY_NUMBER_MAX_SCALE)) < STORABLE_LIMIT
}
