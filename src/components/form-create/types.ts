/** 数据字典 Select 选择器组件 Props 类型 */
export interface DictSelectProps {
  dictType: string // 字典类型
  modelValue?: any // 选中值，由 form-create 默认 modelValue 绑定
  valueType?: 'str' | 'int' | 'bool' // 字典值类型
  selectType?: 'select' | 'radio' | 'checkbox' // 选择器类型，下拉框 select、多选框 checkbox、单选框 radio
  formCreateInject?: any
}

/** 左侧拖拽按钮 */
export interface MenuItem {
  label: string
  name: string
  icon: string
}

/** 左侧拖拽按钮分类 */
export interface Menu {
  title: string
  name: string
  list: MenuItem[]
}

/** 通用 API 下拉组件 Props 类型 */
export interface ApiSelectProps {
  name: string // 组件名称
  labelField?: string // 选项标签
  valueField?: string // 选项的值
  url?: string // url 接口
  isDict?: boolean // 是否字典选择器
}

/** 选择组件规则配置类型 */
export interface SelectRuleOption {
  label: string // label 名称
  name: string // 组件名称
  icon: string // 组件图标
  props?: any[] // 组件规则
  event?: any[] // 事件配置
}

/** form-create 渲染数据 */
export interface FormCreatePreview {
  option?: Record<string, any> // 表单配置，由 conf 解码
  rule?: any[] // 表单规则，由 fields 解码
  value?: Record<string, any> // 表单值
}
