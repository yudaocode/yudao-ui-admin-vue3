import type { SurveyQuestion } from '@/api/survey/types'

import {
  SurveyDateGranularityEnum,
  SurveyDateGranularityOptions,
  SurveyQuestionTypeEnum,
  SurveyRandomNumberRuleEnum,
  SurveyRandomNumberRuleOptions,
  SurveyTextFormatOptions
} from '@/utils/constants'

import {
  isDynamicOption,
  isMultiChoice,
  SURVEY_CAROUSEL_HEIGHT,
  SURVEY_CAROUSEL_INTERVAL,
  SURVEY_DEFAULT_QUOTA_FULL_TEXT,
  SURVEY_DENIED_EXTENSIONS,
  SURVEY_MAX_COLOR_PRESETS,
  SURVEY_MAX_DYNAMIC_ROWS,
  SURVEY_MAX_OTHER_TEXT_LENGTH,
  SURVEY_MAX_PATTERN_LENGTH,
  SURVEY_MAX_PATTERN_MESSAGE_LENGTH,
  SURVEY_MAX_QUOTA_FULL_TEXT_LENGTH,
  SURVEY_MAX_TEXT_LENGTH,
  SURVEY_MAX_UPLOAD_COUNT,
  SURVEY_NUMBER_MAX_SCALE,
  SURVEY_PROP_QUOTA_FULL_TEXT,
  SURVEY_RANDOM_NUMBER_LENGTH
} from '../../schema'

/** 题型属性的编辑控件 */
export interface PropField {
  name: string // 属性名
  label: string // 名称
  control:
    | 'colors'
    | 'date'
    | 'default'
    | 'extensions'
    | 'number'
    | 'pattern'
    | 'radio'
    | 'select'
    | 'switch'
    | 'text'
    | 'time' // 控件；default 为默认值，随题型变化
  min?: number // 数值下限
  max?: number // 数值上限
  precision?: number // 数值小数位数
  defaultValue?: boolean | number | string // 未设置时的生效值
  placeholder?: string // 占位提示
  options?: { value: number | string | undefined; label: string }[] // 单选、下拉的选项；value 为 undefined 表示移除该属性
  tip?: string // 补充说明
  topLevelOnly?: boolean // 是否仅顶层题目可用，子表单的子题不展示
  maxLength?: number // 文本长度上限，缺省 100
  excludePattern?: RegExp // 文本中不允许的字符，输入时自动移除
  nonAnonymousOnly?: boolean // 是否仅非匿名问卷可开启
  visible?: (question: SurveyQuestion) => boolean // 是否展示，缺省为始终展示
}

const placeholder: PropField = {
  name: 'placeholder',
  label: '占位提示',
  control: 'text',
  placeholder: '未作答时显示的提示'
}

const notRepeat: PropField = {
  name: 'notRepeat',
  label: '答案不可重复',
  control: 'switch',
  tip: '开启后，同一问卷的有效答卷中该题不能出现相同答案',
  topLevelOnly: true
}

const defaultAnswer: PropField = {
  name: 'defaultValue',
  label: '默认值',
  control: 'default',
  tip: '新填写时自动带出，填写者可以修改；已有答案或草稿时不生效',
  topLevelOnly: true
}

const unit: PropField = { name: 'unit', label: '单位', control: 'text', placeholder: '例如：元' }

const precision: PropField = {
  name: 'precision',
  label: '小数位数',
  control: 'number',
  min: 0,
  max: SURVEY_NUMBER_MAX_SCALE,
  precision: 0,
  defaultValue: 0
}

const numberPrecision: PropField = { ...precision, defaultValue: SURVEY_NUMBER_MAX_SCALE }

/** 最小值与最大值 */
function range(
  options: Pick<PropField, 'control' | 'max' | 'min' | 'precision'>,
  defaults: [number?, number?] = []
): PropField[] {
  return [
    { ...options, name: 'min', label: '最小值', defaultValue: defaults[0] },
    { ...options, name: 'max', label: '最大值', defaultValue: defaults[1] }
  ]
}

const numberRange = range({ control: 'number', precision: SURVEY_NUMBER_MAX_SCALE })
const scaleRange = range({ control: 'number', min: 0, max: 20, precision: 0 }, [1, 5])
const npsRange: PropField[] = [
  {
    name: 'min',
    label: '最小值',
    control: 'number',
    min: 0,
    max: 5,
    precision: 0,
    defaultValue: 0
  },
  {
    name: 'max',
    label: '最大值',
    control: 'number',
    min: 5,
    max: 10,
    precision: 0,
    defaultValue: 10,
    tip: '须大于最小值；推荐者、贬损者的分界随范围变化'
  }
]
const sliderFields: PropField[] = [
  ...range({ control: 'number', precision: SURVEY_NUMBER_MAX_SCALE }, [0, 100]),
  {
    name: 'step',
    label: '步长',
    control: 'number',
    min: 0.0001,
    precision: SURVEY_NUMBER_MAX_SCALE,
    defaultValue: 1
  }
]

const rateMax: PropField = {
  name: 'max',
  label: '星数',
  control: 'number',
  min: 1,
  max: 10,
  precision: 0,
  defaultValue: 5
}

const scaleTexts: PropField[] = [
  { name: 'lowText', label: '低分文案', control: 'text', placeholder: '显示在最低分一侧' },
  { name: 'highText', label: '高分文案', control: 'text', placeholder: '显示在最高分一侧' }
]

const textFields: PropField[] = [
  placeholder,
  {
    name: 'minLength',
    label: '最少字数',
    control: 'number',
    min: 0,
    max: SURVEY_MAX_TEXT_LENGTH,
    precision: 0
  },
  {
    name: 'maxLength',
    label: '最多字数',
    control: 'number',
    min: 1,
    max: SURVEY_MAX_TEXT_LENGTH,
    precision: 0
  },
  {
    name: 'format',
    label: '内容格式',
    control: 'radio',
    options: [
      { value: undefined, label: '不限' },
      { value: 'url', label: '网址' }
    ]
  }
]

const plainTextFields: PropField[] = [
  ...textFields,
  {
    name: 'pattern',
    label: '自定义正则',
    control: 'pattern',
    maxLength: SURVEY_MAX_PATTERN_LENGTH,
    placeholder: '例如：^[A-Z]{2}\\d{4}$',
    tip: '答案须匹配该正则才能提交；要求整段内容匹配时，用 ^ 开头、$ 结尾。可以选择预设后再修改'
  },
  {
    name: 'patternMessage',
    label: '正则不匹配时的提示',
    control: 'text',
    maxLength: SURVEY_MAX_PATTERN_MESSAGE_LENGTH,
    placeholder: '内容不符合要求的格式'
  },
  defaultAnswer
]

const quotaFullText: PropField = {
  name: SURVEY_PROP_QUOTA_FULL_TEXT,
  label: '满额提示文案',
  control: 'text',
  maxLength: SURVEY_MAX_QUOTA_FULL_TEXT_LENGTH,
  placeholder: `默认：${SURVEY_DEFAULT_QUOTA_FULL_TEXT}，可自定义如“名额已抢完”`,
  tip: '设置了名额的选项或时段满额后展示；名额在「设置 - 名额与预约」中设置',
  topLevelOnly: true,
  visible: (question) => !isDynamicOption(question)
}

const voteFields: PropField[] = [
  {
    name: 'showVoteCount',
    label: '作答页显示实时票数',
    control: 'switch',
    tip: '作答时在选项旁显示当前票数，可能影响填写者的选择',
    topLevelOnly: true,
    nonAnonymousOnly: true
  },
  {
    name: 'showVotePercent',
    label: '作答页显示占比进度条',
    control: 'switch',
    tip: '占比为选择该选项的人数除以已作答该题的人数，多选题合计可能超过 100%',
    topLevelOnly: true,
    nonAnonymousOnly: true
  }
]

const memberFields: PropField[] = [
  placeholder,
  { name: 'multiple', label: '允许多选', control: 'switch' }
]

const layoutFields: PropField[] = [
  {
    name: 'display',
    label: '排列方式',
    control: 'radio',
    defaultValue: 'vertical',
    options: [
      { value: 'vertical', label: '竖排' },
      { value: 'horizontal', label: '横排' }
    ]
  },
  {
    name: 'columns',
    label: '每行个数',
    control: 'number',
    min: 1,
    max: 6,
    precision: 0,
    tip: '手机上会自动减少每行个数'
  }
]

const selectLimitFields: PropField[] = [
  { name: 'minSelect', label: '最少选择', control: 'number', min: 0, max: 200, precision: 0 },
  { name: 'maxSelect', label: '最多选择', control: 'number', min: 1, max: 200, precision: 0 }
]

const shuffleOptions: PropField = {
  name: 'shuffleOptions',
  label: '选项随机排序',
  control: 'switch',
  tip: '仅在正式填答和预览时生效；「其他」项固定在末尾'
}

/** 是否有允许填写补充内容的选项 */
function hasOtherOption(question: SurveyQuestion): boolean {
  return !isDynamicOption(question) && !!question.options?.some((option) => option.other === true)
}

const otherFields: PropField[] = [
  {
    name: 'otherRequired',
    label: '「其他」必填',
    control: 'switch',
    tip: '开启后，选中可填写的选项时必须填写补充内容',
    visible: hasOtherOption
  },
  {
    name: 'otherFormat',
    label: '「其他」内容格式',
    control: 'select',
    options: SurveyTextFormatOptions,
    placeholder: '不限',
    visible: hasOtherOption
  },
  {
    name: 'otherMinLength',
    label: '「其他」最少字数',
    control: 'number',
    min: 0,
    max: SURVEY_MAX_OTHER_TEXT_LENGTH,
    precision: 0,
    visible: hasOtherOption
  },
  {
    name: 'otherMaxLength',
    label: '「其他」最多字数',
    control: 'number',
    min: 1,
    max: SURVEY_MAX_OTHER_TEXT_LENGTH,
    precision: 0,
    visible: hasOtherOption
  },
  {
    name: 'otherPlaceholder',
    label: '「其他」占位提示',
    control: 'text',
    placeholder: '请补充说明',
    visible: hasOtherOption
  }
]

const rowLimitFields: PropField[] = [
  {
    name: 'minRows',
    label: '最少行数',
    control: 'number',
    min: 0,
    max: SURVEY_MAX_DYNAMIC_ROWS,
    precision: 0
  },
  {
    name: 'maxRows',
    label: '最多行数',
    control: 'number',
    min: 1,
    max: SURVEY_MAX_DYNAMIC_ROWS,
    precision: 0
  }
]

const dateRange = range({ control: 'date' })

const dateFields: PropField[] = [
  {
    name: 'granularity',
    label: '填写粒度',
    control: 'select',
    defaultValue: SurveyDateGranularityEnum.DATE,
    options: SurveyDateGranularityOptions
  },
  ...dateRange,
  {
    name: 'defaultNow',
    label: '默认当前时间',
    control: 'switch',
    tip: '新填写时按填写粒度带出填写者设备的当前时间，开启后不再使用固定的默认值',
    topLevelOnly: true
  },
  { ...defaultAnswer, visible: (question) => question.props?.defaultNow !== true }
]

export const QUESTION_PROP_FIELDS: Partial<Record<string, PropField[]>> = {
  [SurveyQuestionTypeEnum.INPUT_TEXT]: [
    ...plainTextFields,
    {
      name: 'scanEnabled',
      label: '允许扫码/识图填报',
      control: 'switch',
      tip: '填写页输入框旁显示扫码按钮，支持摄像头扫码（需 HTTPS）或上传条码/二维码图片识别回填'
    },
    notRepeat
  ],
  [SurveyQuestionTypeEnum.INPUT_TEXTAREA]: plainTextFields,
  [SurveyQuestionTypeEnum.INPUT_MOBILE]: [
    placeholder,
    {
      name: 'verifySms',
      label: '短信验证码校验',
      control: 'switch',
      tip: '开启后，填写者须通过短信验证码验证手机号才能提交',
      topLevelOnly: true
    },
    notRepeat
  ],
  [SurveyQuestionTypeEnum.INPUT_EMAIL]: [placeholder, notRepeat],
  [SurveyQuestionTypeEnum.INPUT_ID_CARD]: [placeholder, notRepeat],
  [SurveyQuestionTypeEnum.INPUT_NUMBER]: [
    placeholder,
    ...numberRange,
    numberPrecision,
    unit,
    defaultAnswer,
    notRepeat
  ],
  [SurveyQuestionTypeEnum.COLOR]: [
    {
      name: 'presets',
      label: '预设色板',
      control: 'colors',
      tip: `填写者可以直接点选，也可以自行取色；最多 ${SURVEY_MAX_COLOR_PRESETS} 个`
    },
    defaultAnswer
  ],
  [SurveyQuestionTypeEnum.RADIO]: [
    ...layoutFields,
    shuffleOptions,
    ...otherFields,
    defaultAnswer,
    quotaFullText,
    ...voteFields
  ],
  [SurveyQuestionTypeEnum.CHECKBOX]: [
    ...layoutFields,
    ...selectLimitFields,
    shuffleOptions,
    ...otherFields,
    defaultAnswer,
    quotaFullText,
    ...voteFields
  ],
  [SurveyQuestionTypeEnum.IMAGE_RADIO]: [
    ...layoutFields,
    shuffleOptions,
    ...otherFields,
    quotaFullText,
    ...voteFields
  ],
  [SurveyQuestionTypeEnum.IMAGE_CHECKBOX]: [
    ...layoutFields,
    ...selectLimitFields,
    shuffleOptions,
    ...otherFields,
    quotaFullText,
    ...voteFields
  ],
  [SurveyQuestionTypeEnum.IMAGE_HOTSPOT]: [
    { name: 'multiple', label: '允许多选', control: 'switch' },
    ...selectLimitFields.map((field) => ({ ...field, visible: isMultiChoice })),
    quotaFullText
  ],
  [SurveyQuestionTypeEnum.SELECT_RADIO]: [
    shuffleOptions,
    ...otherFields,
    defaultAnswer,
    quotaFullText
  ],
  [SurveyQuestionTypeEnum.SELECT_CHECKBOX]: [
    ...selectLimitFields,
    shuffleOptions,
    ...otherFields,
    defaultAnswer,
    quotaFullText
  ],
  [SurveyQuestionTypeEnum.BOOLEAN]: layoutFields,
  [SurveyQuestionTypeEnum.USER_SELECT]: memberFields,
  [SurveyQuestionTypeEnum.DEPT_SELECT]: memberFields,
  [SurveyQuestionTypeEnum.ADDRESS]: [
    {
      name: 'level',
      label: '选择到',
      control: 'radio',
      defaultValue: 3,
      options: [
        { value: 1, label: '省' },
        { value: 2, label: '市' },
        { value: 3, label: '区县' }
      ]
    },
    { name: 'detail', label: '填写详细地址', control: 'switch' }
  ],
  [SurveyQuestionTypeEnum.RATE]: [
    {
      name: 'icon',
      label: '图标样式',
      control: 'radio',
      defaultValue: 'star',
      options: [
        { value: 'star', label: '星星' },
        { value: 'heart', label: '爱心' },
        { value: 'number', label: '数字' }
      ]
    },
    rateMax,
    {
      name: 'allowHalf',
      label: '允许半星',
      control: 'switch',
      tip: '图标样式为数字时不生效'
    },
    defaultAnswer
  ],
  [SurveyQuestionTypeEnum.SCALE]: [...scaleRange, ...scaleTexts],
  [SurveyQuestionTypeEnum.NPS]: [...npsRange, ...scaleTexts],
  [SurveyQuestionTypeEnum.SLIDER]: [...sliderFields, unit, defaultAnswer],
  [SurveyQuestionTypeEnum.SORT]: [shuffleOptions],
  [SurveyQuestionTypeEnum.PROPORTION]: [shuffleOptions],
  [SurveyQuestionTypeEnum.DATE]: dateFields,
  [SurveyQuestionTypeEnum.DATE_RANGE]: [
    ...dateRange,
    {
      name: 'maxSpanDays',
      label: '最大跨度（天）',
      control: 'number',
      min: 1,
      precision: 0,
      tip: '结束日期与开始日期最多相差的天数，不填时不限'
    }
  ],
  [SurveyQuestionTypeEnum.TIME]: [...range({ control: 'time' }), defaultAnswer],
  [SurveyQuestionTypeEnum.MATRIX_RADIO]: [quotaFullText],
  [SurveyQuestionTypeEnum.MATRIX_CHECKBOX]: [quotaFullText],
  [SurveyQuestionTypeEnum.MATRIX_SCALE]: [...scaleRange, ...scaleTexts],
  [SurveyQuestionTypeEnum.MATRIX_RATE]: [rateMax, ...scaleTexts],
  [SurveyQuestionTypeEnum.MATRIX_SLIDER]: sliderFields,
  [SurveyQuestionTypeEnum.MATRIX_NUMBER]: [...numberRange, numberPrecision],
  [SurveyQuestionTypeEnum.MATRIX_AUTO]: rowLimitFields,
  [SurveyQuestionTypeEnum.SUBFORM]: rowLimitFields,
  [SurveyQuestionTypeEnum.BOOKING]: [
    {
      name: 'closeBeforeMinutes',
      label: '提前截止',
      control: 'number',
      min: 0,
      max: 43200,
      precision: 0,
      defaultValue: 0,
      tip: '时段开始前多少分钟停止预约'
    },
    { name: 'showRemain', label: '显示剩余名额', control: 'switch', defaultValue: true },
    quotaFullText
  ],
  [SurveyQuestionTypeEnum.FORMULA]: [{ ...precision, defaultValue: 2 }, unit],
  [SurveyQuestionTypeEnum.RANDOM_NUMBER]: [
    {
      name: 'prefix',
      label: '编号前缀',
      control: 'text',
      placeholder: '例如：BM-',
      tip: '最多 16 个字符，只支持字母、数字、连接符和下划线',
      maxLength: 16,
      excludePattern: /[^\w-]/g
    },
    {
      name: 'ruleType',
      label: '生成规则',
      control: 'radio',
      defaultValue: SurveyRandomNumberRuleEnum.DATE_RANDOM,
      options: SurveyRandomNumberRuleOptions
    },
    {
      name: 'length',
      label: '随机位数',
      control: 'number',
      min: SURVEY_RANDOM_NUMBER_LENGTH.min,
      max: SURVEY_RANDOM_NUMBER_LENGTH.max,
      precision: 0,
      defaultValue: SURVEY_RANDOM_NUMBER_LENGTH.default
    },
    {
      name: 'showOnResult',
      label: '提交后展示编号',
      control: 'switch',
      defaultValue: true,
      tip: '开启后，填写者在提交结果页可以查看并复制编号'
    }
  ],
  [SurveyQuestionTypeEnum.UPLOAD]: [
    {
      name: 'uploadKind',
      label: '上传内容',
      control: 'radio',
      defaultValue: 'file',
      options: [
        { value: 'file', label: '文件' },
        { value: 'image', label: '图片' }
      ]
    },
    {
      name: 'maxCount',
      label: '最多个数',
      control: 'number',
      min: 1,
      max: SURVEY_MAX_UPLOAD_COUNT,
      precision: 0,
      defaultValue: 1
    },
    {
      name: 'maxSizeMb',
      label: '单个大小',
      control: 'number',
      min: 1,
      max: 16,
      precision: 0,
      tip: '单位 MB，不填时使用问卷设置中的上限'
    },
    {
      name: 'accept',
      label: '允许的类型',
      control: 'extensions',
      tip: '填写扩展名，不填时图片题允许常见图片，文件题不限'
    }
  ],
  [SurveyQuestionTypeEnum.DESCRIPTION]: [
    { name: 'divider', label: '显示分割线', control: 'switch' }
  ],
  [SurveyQuestionTypeEnum.CAROUSEL]: [
    { name: 'autoplay', label: '自动轮播', control: 'switch', defaultValue: true },
    {
      name: 'interval',
      label: '切换间隔（秒）',
      control: 'number',
      min: SURVEY_CAROUSEL_INTERVAL.min,
      max: SURVEY_CAROUSEL_INTERVAL.max,
      precision: 0,
      defaultValue: SURVEY_CAROUSEL_INTERVAL.default,
      visible: (question) => question.props?.autoplay !== false
    },
    {
      name: 'height',
      label: '高度（像素）',
      control: 'number',
      min: SURVEY_CAROUSEL_HEIGHT.min,
      max: SURVEY_CAROUSEL_HEIGHT.max,
      precision: 0,
      defaultValue: SURVEY_CAROUSEL_HEIGHT.default
    }
  ]
}

export const FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'zip']

/** 规范化扩展名，去掉前导点与不允许的类型 */
export function normalizeExtensions(values: string[]): string[] {
  const extensions = values.map((value) => value.trim().toLowerCase().replace(/^\./, ''))
  return [...new Set(extensions)].filter(
    (value) => /^[a-z0-9]{1,10}$/.test(value) && !SURVEY_DENIED_EXTENSIONS.includes(value)
  )
}
