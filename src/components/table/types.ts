import type { ComponentSize } from 'element-plus'
import type { CSSProperties, VNodeChild } from 'vue'

// 注意：本文件是 Table 类型的唯一定义处，外部请通过公共入口 @/components/table 以 import type 导入

/** 列固定方式：false 表示不固定 */
export type ColumnFixed = false | 'left' | 'right'

/** 表格列：children、slots、dictType、dictClass 由 Table 自用，其余属性透传给 ElTableColumn */
export interface TableColumn {
  field: string // 字段名，作为列的 prop，支持 a.b 形式的嵌套路径
  label?: string // 列标题
  type?: string // 特殊列：index 序号、selection 多选、expand 展开；不填为普通列
  hidden?: boolean // 是否隐藏
  children?: TableColumn[] // 子列，用于多级表头
  slots?: {
    default?: (...args: any[]) => VNodeChild // 单元格内容；展开列为展开行内容
    header?: (...args: any[]) => VNodeChild // 表头内容
  } // 渲染函数，优先于 Table 上以 field、`${field}-header` 命名的插槽
  index?: number | ((index: number) => number) // 序号列的起始值或计算函数，0 也生效；不填时按 Table 的 reserveIndex 计算
  columnKey?: string // 列标识：同一 field 有多列时用于区分，也是列设置偏好的键
  width?: string | number // 列宽，数字单位 px
  minWidth?: string | number // 最小列宽，表格剩余宽度按比例分给设置了 minWidth 的列
  fixed?: boolean | 'left' | 'right' // 固定列，true 等同于 left
  renderHeader?: (...args: any[]) => VNodeChild // 表头渲染函数，优先用 slots.header
  sortMethod?: (...args: any[]) => number // 排序比较函数，sortable 为 true 时生效
  sortBy?: string | string[] | ((...args: any[]) => string | string[]) // 排序依据的字段，未设置 sortMethod 时生效
  sortOrders?: (string | null)[] // 点击表头时排序方式的轮转顺序：ascending、descending、null
  resizable?: boolean // 能否拖动改变列宽，需要表格带边框
  formatter?: (...args: any[]) => any // 单元格格式化，参数为 (row, column, cellValue, index)
  dictType?: string // 字典类型，如 DICT_TYPE.COMMON_STATUS：未配置 slots、formatter 时用 DictTag 渲染单元格
  dictClass?: 'string' | 'number' | 'boolean' // 字典值类型，保留原 CrudSchema 的配置；DictTag 按字符串比较字典值，渲染不依赖它
  showOverflowTooltip?: boolean // 内容过长时隐藏并悬浮提示；不填时用 Table 的 showOverflowTooltip
  align?: 'left' | 'center' | 'right' // 对齐方式；不填时用 Table 的 align
  headerAlign?: 'left' | 'center' | 'right' // 表头对齐方式；不填时用 Table 的 headerAlign
  className?: string // 单元格的类名
  labelClassName?: string // 表头单元格的类名
  selectable?: (...args: any[]) => boolean // 多选列：参数为 (row, index)，返回该行能否勾选
  reserveSelection?: boolean // 多选列：数据刷新后保留已选项，需要 rowKey；不填时用 Table 的 reserveSelection
  filters?: Array<{ text: string; value: string }> // 筛选选项
  filterPlacement?: string // 筛选弹出框的位置
  filterMultiple?: boolean // 筛选能否多选
  filterMethod?: (...args: any[]) => boolean // 筛选函数，返回 true 的行才显示
  filteredValue?: string[] // 已选中的筛选值
  [key: string]: any // 其它 ElTableColumn 属性，如 sortable，原样透传
}

export interface TableSlotDefault {
  row: Recordable
  column: TableColumn
  $index: number
  [key: string]: any
}

export interface Pagination {
  small?: boolean
  background?: boolean
  pageSize?: number
  defaultPageSize?: number
  total?: number
  pageCount?: number
  pagerCount?: number
  currentPage?: number
  defaultCurrentPage?: number
  layout?: string
  pageSizes?: number[]
  popperClass?: string
  prevText?: string
  nextText?: string
  disabled?: boolean
  hideOnSinglePage?: boolean
}

/** 按列设置属性：setColumn 的参数 */
export interface TableSetProps {
  field: string // 目标列的 field，含子列
  path: string // 列属性的路径，如 hidden、fixed、slots.default
  value: any // 属性值
}

/** TableSetProps 的别名，useTable 的 setColumn 使用 */
export type TableSetPropsType = TableSetProps

/** 列设置中用户确认的偏好：按数组顺序排列，只叠加在渲染列上，不写回源列 */
export interface ColumnPreference {
  key: string // 列标识，取值同 getColumnKey
  hidden: boolean // 是否隐藏
  fixed: ColumnFixed // 固定方式
}

/** Table 组件的属性，也是 useTable 的 setProps 可合并的属性 */
export type TableProps = {
  pageSize?: number
  currentPage?: number
  selection?: boolean // 是否在最前生成多选列，列配置中已有 selection 列时不重复生成
  expand?: boolean // 是否在最前生成展开列，内容用 expand 插槽；列配置中已有 expand 列时不重复生成
  showAction?: boolean // 是否显示工具栏：刷新、密度和列设置
  showOverflowTooltip?: boolean // 单元格内容过长时隐藏并悬浮提示，列上的配置优先
  columns?: TableColumn[] // 列配置
  defaultColumns?: TableColumn[] // 列设置「还原」用的默认列，不传时用 columns
  pagination?: Pagination | undefined // 分页配置，不传时不显示分页
  reserveSelection?: boolean // 多选列在数据刷新后保留已选项，需要 rowKey
  loading?: boolean
  reserveIndex?: boolean // 序号是否跨页累加
  align?: 'left' | 'center' | 'right' // 列的默认对齐方式，列上的配置优先
  headerAlign?: 'left' | 'center' | 'right' // 表头的默认对齐方式，列上的配置优先
  data?: Recordable // 表格数据
  imagePreview?: string[] // 按图片预览显示的字段
  videoPreview?: string[] // 按视频预览按钮显示的字段
  size?: ComponentSize
  rowKey?: string | ((row: Recordable) => string | number) // 行标识：字段名或返回标识的函数
  customContent?: boolean // 卡片模式：每行渲染为一张卡片，内容用 content 插槽，不显示工具栏
  cardBodyStyle?: CSSProperties // 卡片模式：卡片内容区的样式
  cardBodyClass?: string // 卡片模式：卡片内容区的类名
  cardWrapStyle?: CSSProperties // 卡片模式：卡片的样式
  cardWrapClass?: string // 卡片模式：卡片的类名
} & Recordable
